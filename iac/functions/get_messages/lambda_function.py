import os
import boto3
import json

dynamodb = boto3.resource('dynamodb')

def lambda_handler(event, context):
    table_name = os.environ['CHAT_LOG_TABLE_NAME']
    table = dynamodb.Table(table_name)
    conversation_id = event.get('queryStringParameters', {}).get('conversationId')
    if not conversation_id:
        return {'statusCode': 400, 'body': 'Missing conversationId'}
    resp = table.scan(FilterExpression=boto3.dynamodb.conditions.Attr('conversationId').eq(conversation_id))
    return {'statusCode': 200, 'body': json.dumps(resp['Items'])} 