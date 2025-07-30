import os
import boto3
import json
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')

def lambda_handler(event, context):
    try:
        table_name = os.environ['CHAT_LOG_TABLE_NAME']
        table = dynamodb.Table(table_name)
        conversation_id = event.get('queryStringParameters', {}).get('conversationId')
        
        if not conversation_id:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing conversationId parameter'
                })
            }
            
        resp = table.scan(FilterExpression=boto3.dynamodb.conditions.Attr('conversationId').eq(conversation_id))
        messages = resp['Items']
        
        # Sort messages by timestamp in ascending order (oldest first)
        messages.sort(key=lambda x: x.get('timestamp', ''))
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps(messages)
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