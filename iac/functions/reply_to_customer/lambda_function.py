import os
import json
import boto3
import uuid
from datetime import datetime

dynamodb = boto3.resource('dynamodb')

def lambda_handler(event, context):
    table_name = os.environ['CHAT_LOG_TABLE_NAME']
    table = dynamodb.Table(table_name)
    body = json.loads(event['body']) if 'body' in event else event
    conversation_id = body['conversationId']
    message = body['message']
    sender = body['sender']
    message_id = str(uuid.uuid4())
    timestamp = datetime.utcnow().isoformat()
    table.put_item(Item={
        'conversationId': conversation_id,
        'messageId': message_id,
        'sender': sender,
        'message': message,
        'timestamp': timestamp
    })
    return {'statusCode': 200, 'body': 'Reply stored'} 