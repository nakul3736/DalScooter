import os
import boto3
import json
from boto3.dynamodb.conditions import Attr
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')

def lambda_handler(event, context):
    try:
        table_name = os.environ['CONVERSATION_TABLE_NAME']
        table = dynamodb.Table(table_name)
        params = event.get('queryStringParameters', {}) or {}
        user_id = params.get('userId')
        franchise_id = params.get('franchiseId')
        status = params.get('status')

        filter_expr = None
        if user_id:
            filter_expr = Attr('userId').eq(user_id)
        if franchise_id:
            cond = Attr('franchiseId').eq(franchise_id)
            filter_expr = cond if filter_expr is None else filter_expr & cond
        if status:
            cond = Attr('status').eq(status)
            filter_expr = cond if filter_expr is None else filter_expr & cond

        if filter_expr is not None:
            resp = table.scan(FilterExpression=filter_expr)
        else:
            resp = table.scan()

        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps(resp['Items'])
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