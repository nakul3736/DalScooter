import os
import json
import boto3
from datetime import datetime
from botocore.exceptions import ClientError

sns = boto3.client('sns')
dynamodb = boto3.resource('dynamodb')

def send_login_notification(user_id, user_email):
    """Send login notification email to user"""
    try:
        # Get table name from environment
        table_name = os.environ.get('USER_NOTIFICATIONS_TABLE_NAME', 'user_notifications')
        table = dynamodb.Table(table_name)
        
        # Get user's SNS topic ARN
        response = table.get_item(Key={'userId': user_id})
        if 'Item' not in response:
            print(f"No notification topic found for user {user_id}")
            return
        
        topic_arn = response['Item'].get('topicArn')
        if not topic_arn:
            print(f"No SNS topic ARN found for user {user_id}")
            return
        
        # Prepare notification message
        current_time = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
        subject = "DALScooter - Successful Login"
        message = f"""
Hello!

You have successfully logged into your DALScooter account.

Login Details:
- Time: {current_time}
- Email: {user_email}

If this wasn't you, please contact our support team immediately.

Best regards,
The DALScooter Team
        """.strip()
        
        # Send notification
        sns_response = sns.publish(
            TopicArn=topic_arn,
            Subject=subject,
            Message=message,
            MessageAttributes={
                'notification_type': {
                    'DataType': 'String',
                    'StringValue': 'login'
                }
            }
        )
        
        print(f"Login notification sent successfully. Message ID: {sns_response['MessageId']}")
        
    except Exception as e:
        print(f"Error sending login notification: {e}")
        # Don't fail the authentication process, just log the error

def lambda_handler(event, context):
    print("DefineAuthChallenge invoked")
    print(f"Event: {event}")
    
    session = event['request'].get('session', [])
    session_length = len(session)
    
    print(f"Session length: {session_length}")
    print(f"Session array: {session}")
    
    # Session progression:
    # Length 0: Initial call - start with SRP_A (handled by Cognito automatically)
    # Length 1: SRP_A completed - respond with PASSWORD_VERIFIER
    # Length 2: PASSWORD_VERIFIER completed - respond with CUSTOM_CHALLENGE (security question)
    # Length 3: First CUSTOM_CHALLENGE completed - respond with CUSTOM_CHALLENGE (Caesar cipher)
    # Length 4+: Second CUSTOM_CHALLENGE completed - issue tokens
    
    if session_length == 1 and session[0]['challengeName']=='SRP_A':
        # SRP_A challenge completed, move to PASSWORD_VERIFIER
        print("SRP_A completed - responding with PASSWORD_VERIFIER")
        event['response']['challengeName'] = 'PASSWORD_VERIFIER'
        event['response']['issueTokens'] = False
        event['response']['failAuthentication'] = False
        
    elif session_length == 2 and session[1]['challengeName']=='PASSWORD_VERIFIER':
        # PASSWORD_VERIFIER completed, start custom challenges
        print("PASSWORD_VERIFIER completed - starting CUSTOM_CHALLENGE (security question)")
        event['response']['challengeName'] = 'CUSTOM_CHALLENGE'
        event['response']['issueTokens'] = False
        event['response']['failAuthentication'] = False
        
    elif session_length == 3 and session[2]['challengeName']=='CUSTOM_CHALLENGE':
        # First CUSTOM_CHALLENGE (security question) completed
        # Check if it was successful before proceeding
        if session[-1].get('challengeResult'):
            print("Security question passed - starting CUSTOM_CHALLENGE (Caesar cipher)")
            event['response']['challengeName'] = 'CUSTOM_CHALLENGE'
            event['response']['issueTokens'] = False
            event['response']['failAuthentication'] = False
        else:
            print("Security question failed - failing authentication")
            event['response']['issueTokens'] = False
            event['response']['failAuthentication'] = True
            
    elif session_length >= 4:
        # Second CUSTOM_CHALLENGE (Caesar cipher) completed
        # Check if it was successful
        if session[-1].get('challengeResult'):
            print("Caesar cipher passed - issuing tokens")
            event['response']['issueTokens'] = True
            event['response']['failAuthentication'] = False
            
            # Send login notification
            try:
                user_attributes = event['request'].get('userAttributes', {})
                user_id = user_attributes.get('sub')
                user_email = user_attributes.get('email')
                
                if user_id and user_email:
                    print(f"Sending login notification to user {user_id} ({user_email})")
                    send_login_notification(user_id, user_email)
                else:
                    print("No user ID or email found for login notification")
            except Exception as e:
                print(f"Error in login notification process: {e}")
                # Don't fail the authentication process
        else:
            print("Caesar cipher failed - failing authentication")
            event['response']['issueTokens'] = False
            event['response']['failAuthentication'] = True
    
    else:
        # Should not reach here, but handle gracefully
        print("Unexpected session state - failing authentication")
        event['response']['issueTokens'] = False
        event['response']['failAuthentication'] = True
    
    print("Returning event:", event)
    return event