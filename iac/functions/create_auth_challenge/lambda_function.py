import boto3
import random
import string
import os
import hashlib

dynamodb = boto3.client('dynamodb')

def hash_answer(answer):
    """Hash the security answer for secure storage and comparison"""
    return hashlib.sha256(answer.lower().strip().encode()).hexdigest()

def lambda_handler(event, context):
    print("CreateAuthChallenge invoked")
    print(f"Event: {event}")

    user_id = event['request']['userAttributes'].get('sub', event['userName'])
    table_name = os.environ.get('USER_SECURITY_TABLE', 'dalscooter-user-security')
    
    # Extract table name from ARN if it's an ARN
    if 'arn:aws:dynamodb:' in table_name:
        table_name = table_name.split('/')[-1]
    
    print(f"Using DynamoDB table: {table_name}")

    # Determine current challenge stage based on session length
    session = event['request'].get('session', [])
    session_length = len(session)
    challenge_name = event['request'].get('challengeName')
    
    print(f"Session length: {session_length}")
    print(f"Challenge name: {challenge_name}")

    # Only handle CUSTOM_CHALLENGE
    if challenge_name != 'CUSTOM_CHALLENGE':
        print(f"Not a custom challenge ({challenge_name}), skipping creation")
        return event

    # Determine which custom challenge to create based on session length
    # Session length 2: First CUSTOM_CHALLENGE (Security Question)
    # Session length 3: Second CUSTOM_CHALLENGE (Caesar Cipher)
    
    if session_length == 2:
        # First CUSTOM_CHALLENGE (Security Question)
        print("Creating security question challenge (session length 2)")
        
        # Try to get from DynamoDB first
        try:
            response = dynamodb.get_item(
                TableName=table_name,
                Key={'user_id': {'S': user_id}}
            )

            if 'Item' in response:
                question = response['Item']['security_question']['S']
                hashed_answer = response['Item']['security_answer']['S']
                print(f"Retrieved from DynamoDB - Question: {question}")
            else:
                # Fallback to user attributes if DynamoDB doesn't have the data
                question = event['request']['userAttributes'].get('custom:security_question', 'What is your favorite color?')
                raw_answer = event['request']['userAttributes'].get('custom:security_answer', 'blue')
                hashed_answer = hash_answer(raw_answer)
                print(f"Using user attributes - Question: {question}")
                
                # Store in DynamoDB for future use
                try:
                    dynamodb.put_item(
                        TableName=table_name,
                        Item={
                            'user_id': {'S': user_id},
                            'security_question': {'S': question},
                            'security_answer': {'S': hashed_answer}
                        }
                    )
                    print("Stored security data in DynamoDB")
                except Exception as store_error:
                    print(f"Error storing in DynamoDB: {store_error}")
                    
        except Exception as e:
            print(f"Error accessing DynamoDB: {e}")
            # Fallback to user attributes
            question = event['request']['userAttributes'].get('custom:security_question', 'What is your favorite color?')
            raw_answer = event['request']['userAttributes'].get('custom:security_answer', 'blue')
            hashed_answer = hash_answer(raw_answer)
            print(f"Using fallback - Question: {question}")

        event['response']['publicChallengeParameters'] = {'question': question}
        event['response']['privateChallengeParameters'] = {'hashed_answer': hashed_answer}
        event['response']['challengeMetadata'] = 'QuestionAnswerChallenge'

    elif session_length == 3:
        # Second CUSTOM_CHALLENGE (Caesar Cipher)
        print("Creating Caesar cipher challenge (session length 3)")
        # Generate random text to encode (3-5 letters)
        plain_text = ''.join(random.choices(string.ascii_lowercase, k=4))
        shift = random.randint(1, 5)

        # Caesar cipher encoding
        def caesar_encrypt(text, shift):
            result = ''
            for char in text:
                if char.isalpha():
                    shifted = ord(char) + shift
                    if char.islower():
                        if shifted > ord('z'):
                            shifted -= 26
                        result += chr(shifted)
                    elif char.isupper():
                        if shifted > ord('Z'):
                            shifted -= 26
                        result += chr(shifted)
                else:
                    result += char
            return result

        cipher_text = caesar_encrypt(plain_text, shift)

        print(f"Generated Caesar cipher challenge. Plain text: {plain_text}, Shift: {shift}, Cipher text: {cipher_text}")

        # Set challenge parameters
        event['response']['publicChallengeParameters'] = {
            'cipher_text': plain_text,
            'shift': shift
        }
        event['response']['privateChallengeParameters'] = {
            'plain_text': cipher_text
        }
        event['response']['challengeMetadata'] = 'CaesarCipherChallenge'

    else:
        # Unknown session length for CUSTOM_CHALLENGE
        print(f"Invalid session length {session_length} for CUSTOM_CHALLENGE. Failing authentication.")
        event['response']['publicChallengeParameters'] = {'message': 'Invalid challenge stage'}
        event['response']['privateChallengeParameters'] = {}
        event['response']['challengeMetadata'] = 'InvalidChallenge'

    print("Returning event:", event)
    return event