import boto3
import os
import hashlib
import uuid
from botocore.exceptions import ClientError

dynamodb = boto3.client('dynamodb')
sns = boto3.client('sns')

def hash_answer(answer):
    """Hash the security answer for secure storage"""
    return hashlib.sha256(answer.lower().strip().encode()).hexdigest()

def lambda_handler(event, context):
    print("PostConfirmationAuthChallenge invoked")
    print(f"Event: {event}")
    
    try:
        user_attributes = event['request']['userAttributes']
        user_id = user_attributes.get('sub')
        user_email = user_attributes.get('email')
        
        # Get table names from environment variables
        security_table_name = os.environ.get('USER_SECURITY_TABLE', 'dalscooter-user-security')
        notifications_table_name = os.environ.get('USER_NOTIFICATIONS_TABLE_NAME', 'user_notifications')
        users_table_name = os.environ.get('USERS_TABLE', 'users')
        
        # Extract table name from ARN if it's an ARN
        if 'arn:aws:dynamodb:' in security_table_name:
            security_table_name = security_table_name.split('/')[-1]
        if 'arn:aws:dynamodb:' in users_table_name:
            users_table_name = users_table_name.split('/')[-1]
        
        print(f"Using DynamoDB tables: {security_table_name}, {notifications_table_name}, {users_table_name}")
        print(f"User ID: {user_id}")
        print(f"User Email: {user_email}")
        
        # Get user type from custom attributes
        user_type = user_attributes.get('custom:user_type', 'customer')
        
        # Get security question and answer from custom attributes
        security_question = user_attributes.get('custom:security_question')
        security_answer = user_attributes.get('custom:security_answer')
        
        # Store security data if available
        if security_question and security_answer:
            # Hash the security answer
            hashed_answer = hash_answer(security_answer)
            
            print(f"Storing security question: {security_question}")
            print(f"Storing hashed answer (first 10 chars): {hashed_answer[:10]}...")
            
            # Store in DynamoDB
            dynamodb.put_item(
                TableName=security_table_name,
                Item={
                    'user_id': {'S': user_id},
                    'security_question': {'S': security_question},
                    'security_answer': {'S': hashed_answer}
                }
            )
            
            print("Successfully stored user security data in DynamoDB")
        else:
            print("No security question/answer found in user attributes")
        
        # Create SNS topic for user notifications
        if user_email:
            try:
                # Create unique topic name
                topic_name = f"dalscooter-user-{user_id}-{str(uuid.uuid4())[:8]}"
                
                print(f"Creating SNS topic: {topic_name}")
                
                # Create SNS topic
                topic_response = sns.create_topic(
                    Name=topic_name,
                    Tags=[
                        {
                            'Key': 'UserID',
                            'Value': user_id
                        },
                        {
                            'Key': 'Purpose',
                            'Value': 'UserNotifications'
                        }
                    ]
                )
                
                topic_arn = topic_response['TopicArn']
                print(f"Created SNS topic ARN: {topic_arn}")
                
                # Subscribe user's email to the topic
                subscription_response = sns.subscribe(
                    TopicArn=topic_arn,
                    Protocol='email',
                    Endpoint=user_email
                )
                
                subscription_arn = subscription_response['SubscriptionArn']
                print(f"Created email subscription ARN: {subscription_arn}")
                
                # Store topic ARN in DynamoDB
                dynamodb.put_item(
                    TableName=notifications_table_name,
                    Item={
                        'userId': {'S': user_id},
                        'topicArn': {'S': topic_arn},
                        'subscriptionArn': {'S': subscription_arn},
                        'email': {'S': user_email},
                        'createdAt': {'S': context.aws_request_id}
                    }
                )
                
                print("Successfully stored user notification data in DynamoDB")
                
            except ClientError as e:
                print(f"Error creating SNS topic/subscription: {e}")
                # Don't fail the confirmation process, just log the error
        else:
            print("No user email found, skipping SNS topic creation")
        
        # Store user data in users table for analytics
        try:
            from datetime import datetime
            
            current_time = datetime.utcnow().isoformat()
            
            dynamodb.put_item(
                TableName=users_table_name,
                Item={
                    'user_id': {'S': user_id},
                    'user_type': {'S': user_type},
                    'email': {'S': user_email or ''},
                    'created_at': {'S': current_time},
                    'updated_at': {'S': current_time}
                }
            )
            
            print(f"Successfully stored user data in {users_table_name} table")
            
        except Exception as e:
            print(f"Error storing user data in users table: {e}")
            # Don't fail the confirmation process, just log the error
            
    except Exception as e:
        print(f"Error in PostConfirmationAuthChallenge: {e}")
        # Don't fail the confirmation process, just log the error
    
    print("PostConfirmation completed")
    return event