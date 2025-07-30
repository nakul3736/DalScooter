import os
import boto3
import json
from datetime import datetime
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')

def lambda_handler(event, context):
    try:
        table_name = os.environ['CONVERSATION_TABLE_NAME']
        table = dynamodb.Table(table_name)
        body = json.loads(event['body']) if 'body' in event else event
        
        # Validate required fields
        required_fields = ['conversationId', 'closer']
        for field in required_fields:
            if field not in body:
                return {
                    'statusCode': 400,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': f'Missing required field: {field}'
                    })
                }
        
        conversation_id = body['conversationId']
        closer = body['closer']
        
        # Validate closer
        if closer not in ['customer', 'franchise']:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Invalid closer. Must be either "customer" or "franchise"'
                })
            }
        
        # Check if conversation exists and is not already closed
        try:
            existing_conversation = table.get_item(Key={'conversationId': conversation_id})
            if 'Item' not in existing_conversation:
                return {
                    'statusCode': 404,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': 'Conversation not found'
                    })
                }
            
            if existing_conversation['Item'].get('status') == 'closed':
                return {
                    'statusCode': 400,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': 'Conversation is already closed'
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
                    'error': f'Database error checking conversation: {str(e)}'
                })
            }
        
        resp = table.update_item(
            Key={'conversationId': conversation_id},
            UpdateExpression="set #s = :s, closedAt = :t, closedBy = :c",
            ExpressionAttributeNames={'#s': 'status'},
            ExpressionAttributeValues={':s': 'closed', ':t': datetime.utcnow().isoformat(), ':c': closer},
            ReturnValues="UPDATED_NEW"
        )
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Conversation closed successfully',
                'conversation': resp['Attributes']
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