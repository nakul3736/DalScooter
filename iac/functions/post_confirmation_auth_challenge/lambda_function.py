import boto3
import os
import hashlib

dynamodb = boto3.client('dynamodb')

def hash_answer(answer):
    """Hash the security answer for secure storage"""
    return hashlib.sha256(answer.lower().strip().encode()).hexdigest()

def lambda_handler(event, context):
    print("PostConfirmationAuthChallenge invoked")
    print(f"Event: {event}")
    
    try:
        user_attributes = event['request']['userAttributes']
        user_id = user_attributes.get('sub')
        
        # Get table name from environment variable
        table_name = os.environ.get('USER_SECURITY_TABLE', 'dalscooter-user-security')
        
        # Extract table name from ARN if it's an ARN
        if 'arn:aws:dynamodb:' in table_name:
            table_name = table_name.split('/')[-1]
        
        print(f"Using DynamoDB table: {table_name}")
        print(f"User ID: {user_id}")
        
        # Get security question and answer from custom attributes
        security_question = user_attributes.get('custom:security_question')
        security_answer = user_attributes.get('custom:security_answer')
        
        if security_question and security_answer:
            # Hash the security answer
            hashed_answer = hash_answer(security_answer)
            
            print(f"Storing security question: {security_question}")
            print(f"Storing hashed answer (first 10 chars): {hashed_answer[:10]}...")
            
            # Store in DynamoDB
            dynamodb.put_item(
                TableName=table_name,
                Item={
                    'user_id': {'S': user_id},
                    'security_question': {'S': security_question},
                    'security_answer': {'S': hashed_answer}
                }
            )
            
            print("Successfully stored user security data in DynamoDB")
        else:
            print("No security question/answer found in user attributes")
            
    except Exception as e:
        print(f"Error in PostConfirmationAuthChallenge: {e}")
        # Don't fail the confirmation process, just log the error
    
    print("PostConfirmation completed")
    return event