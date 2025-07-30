import json
import boto3
import os
from decimal import Decimal
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
bikes_table = dynamodb.Table(os.environ['BIKES_TABLE'])

def decimal_default(obj):
    """JSON serializer function that handles Decimal objects"""
    if isinstance(obj, Decimal):
        # Convert to float if it has decimal places, otherwise to int
        if obj % 1 == 0:
            return int(obj)
        else:
            return float(obj)
    raise TypeError(f"Object of type {type(obj)} is not JSON serializable")

def convert_decimals(obj):
    """Recursively convert Decimal objects in nested data structures"""
    if isinstance(obj, list):
        return [convert_decimals(item) for item in obj]
    elif isinstance(obj, dict):
        return {key: convert_decimals(value) for key, value in obj.items()}
    elif isinstance(obj, Decimal):
        if obj % 1 == 0:
            return int(obj)
        else:
            return float(obj)
    else:
        return obj

def lambda_handler(event, context):
    try:
        # Extract user information from the event (assumes middleware adds this)
        user_role = event.get('requestContext', {}).get('authorizer', {}).get('claims',{}).get('custom:user_type')
        print(f"User role: {user_role}")
        print(event)
        
        # Get query parameters for filtering (optional)
        query_params = event.get('queryStringParameters') or {}
        
        # Scan the bikes table
        scan_kwargs = {}
        
        # Apply filters if provided
        if query_params.get('type'):
            scan_kwargs['FilterExpression'] = boto3.dynamodb.conditions.Attr('type').eq(query_params['type'])
        
        if query_params.get('status'):
            if 'FilterExpression' in scan_kwargs:
                scan_kwargs['FilterExpression'] = scan_kwargs['FilterExpression'] & boto3.dynamodb.conditions.Attr('status').eq(query_params['status'])
            else:
                scan_kwargs['FilterExpression'] = boto3.dynamodb.conditions.Attr('status').eq(query_params['status'])
        
        if query_params.get('location'):
            if 'FilterExpression' in scan_kwargs:
                scan_kwargs['FilterExpression'] = scan_kwargs['FilterExpression'] & boto3.dynamodb.conditions.Attr('location').contains(query_params['location'])
            else:
                scan_kwargs['FilterExpression'] = boto3.dynamodb.conditions.Attr('location').contains(query_params['location'])
        
        response = bikes_table.scan(**scan_kwargs)
        bikes = response.get('Items', [])
        
        # Sort bikes by creation date (newest first)
        bikes.sort(key=lambda x: x.get('createdAt', ''), reverse=True)
        
        # Convert Decimal objects to JSON-serializable types
        bikes = convert_decimals(bikes)
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'bikes': bikes,
                'count': len(bikes),
                'userRole': user_role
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