import boto3
import random
import string

dynamodb = boto3.client('dynamodb')

def lambda_handler(event, context):
    print("CreateAuthChallenge invoked")

    user_id = event['request']['userAttributes'].get('sub', event['userName'])
    table_name = 'dalscooter-user-security'

    # Determine current challenge stage
    session = event['request'].get('session', [])
    current_stage = len(session)
    print(f"Current authentication stage: {current_stage + 1}")

    if current_stage == 0:
        # First CUSTOM_CHALLENGE (Security Question)
        response = dynamodb.get_item(
            TableName=table_name,
            Key={'user_id': {'S': user_id}}
        )

        if 'Item' in response:
            question = response['Item']['security_question']['S']
            answer = response['Item']['security_answer']['S']
        else:
            question = "Default Question?"
            answer = "default"

        event['response']['publicChallengeParameters'] = {'question': question}
        event['response']['privateChallengeParameters'] = {'answer': answer}
        event['response']['challengeMetadata'] = 'QuestionAnswerChallenge'

    elif current_stage == 1:
        # Second CUSTOM_CHALLENGE (Caesar Cipher)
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
            'cipher_text': cipher_text,
            'shift': shift
        }
        event['response']['privateChallengeParameters'] = {
            'plain_text': plain_text
        }
        event['response']['challengeMetadata'] = 'CaesarCipherChallenge'

    else:
        # Unknown stage – fallback
        print("Invalid authentication stage reached. Failing authentication.")
        event['response']['publicChallengeParameters'] = {'message': 'Invalid stage'}
        event['response']['privateChallengeParameters'] = {}
        event['response']['challengeMetadata'] = 'InvalidChallenge'

    print("Returning event:", event)
    return event