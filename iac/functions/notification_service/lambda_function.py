import os
import json
import boto3
from botocore.exceptions import ClientError

sns = boto3.client('sns')
dynamodb = boto3.resource('dynamodb')

def lambda_handler(event, context):
    try:
        # Get table name from environment
        table_name = os.environ['USER_NOTIFICATIONS_TABLE_NAME']
        table = dynamodb.Table(table_name)
        
        # Parse the event
        body = json.loads(event['body']) if 'body' in event else event
        
        # Extract required fields
        user_id = body.get('userId')
        notification_type = body.get('type')  # 'login', 'booking_success', 'booking_failure'
        subject = body.get('subject')
        message = body.get('message')
        
        # Validate required fields
        if not all([user_id, notification_type, subject, message]):
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing required fields: userId, type, subject, message'
                })
            }
        
        # Get user's SNS topic ARN from DynamoDB
        try:
            response = table.get_item(Key={'userId': user_id})
            if 'Item' not in response:
                return {
                    'statusCode': 404,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': 'User notification topic not found'
                    })
                }
            
            topic_arn = response['Item'].get('topicArn')
            if not topic_arn:
                return {
                    'statusCode': 404,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': 'User SNS topic not configured'
                    })
                }
                
        except ClientError as e:
            return {
                'statusCode': 500,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': f'Database error: {str(e)}'
                })
            }
        
        # Send email via SNS
        try:
            sns_response = sns.publish(
                TopicArn=topic_arn,
                Subject=subject,
                Message=message,
                MessageAttributes={
                    'notification_type': {
                        'DataType': 'String',
                        'StringValue': notification_type
                    }
                }
            )
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'message': 'Notification sent successfully',
                    'messageId': sns_response['MessageId'],
                    'type': notification_type
                })
            }
            
        except ClientError as e:
            return {
                'statusCode': 500,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': f'SNS error: {str(e)}'
                })
            }
            
    except json.JSONDecodeError as e:
        return {
            'statusCode': 400,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': f'Invalid JSON in request body: {str(e)}'
            })
        }
    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': f'Internal server error: {str(e)}'
            })
        } 