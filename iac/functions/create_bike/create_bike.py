import json
import boto3
import os
import uuid
from datetime import datetime
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
bikes_table = dynamodb.Table(os.environ['BIKES_TABLE'])

def lambda_handler(event, context):
    try:
        # Parse the event body
        body = json.loads(event['body']) if isinstance(event.get('body'), str) else event.get('body', {})
        print(body)
        # Extract user information from the event (assumes middleware adds this)
        print(event)
        user_id = event.get('requestContext', {}).get('authorizer', {}).get('claims', {}).get('sub')
        print(user_id)
        user_role = event.get('requestContext', {}).get('authorizer', {}).get('claims',{}).get('custom:user_type')
        print(user_role)
        # Role-based access control
        if user_role != 'franchise':
            return {
                'statusCode': 403,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Access denied. Only franchise owners can create bikes.'
                })
            }
        
        # Validate required fields
        required_fields = ['name', 'type', 'accessCode']
        for field in required_fields:
            if not body.get(field):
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
        
        # Generate unique bike ID
        bike_id = str(uuid.uuid4())
        
        # Create bike record
        bike_data = {
            'bikeId': bike_id,
            'name': body['name'],
            'type': body['type'],
            'ownerId': user_id,
            'accessCode': body['accessCode'],
            'description': body.get('description', ''),
            'location': body.get('location', ''),
            'pricePerHour': str(body.get('pricePerHour', 0)),
            'status': 'available',
            'createdAt': datetime.utcnow().isoformat(),
            'updatedAt': datetime.utcnow().isoformat()
        }
        
        # Save to DynamoDB
        bikes_table.put_item(Item=bike_data)
        
        return {
            'statusCode': 201,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Bike created successfully',
                'bikeId': bike_id,
                'bike': bike_data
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