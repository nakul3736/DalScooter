import os
import boto3
import json
from datetime import datetime

dynamodb = boto3.resource('dynamodb')

def lambda_handler(event, context):
    table_name = os.environ['CONVERSATION_TABLE_NAME']
    table = dynamodb.Table(table_name)
    body = json.loads(event['body']) if 'body' in event else event
    conversation_id = body['conversationId']
    closer = body['closer']
    resp = table.update_item(
        Key={'conversationId': conversation_id},
        UpdateExpression="set #s = :s, closedAt = :t, closedBy = :c",
        ExpressionAttributeNames={'#s': 'status'},
        ExpressionAttributeValues={':s': 'closed', ':t': datetime.utcnow().isoformat(), ':c': closer},
        ReturnValues="UPDATED_NEW"
    )
    return {'statusCode': 200, 'body': json.dumps(resp['Attributes'])} 