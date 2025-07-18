import json
import boto3
import os
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
bikes_table = dynamodb.Table(os.environ['BIKES_TABLE'])

def lambda_handler(event, context):
    try:
        # Extract user information from the event (assumes middleware adds this)
        user_role = event.get('requestContext', {}).get('authorizer', {}).get('claims',{}).get('custom:user_type')
        print(user_role)
        print(event)
        # All user roles can view bikes (franchise_owner, registered_user, guest)
        if user_role not in ['franchise', 'user']:
            return {
                'statusCode': 403,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Access denied. Invalid user role.'
                })
            }
        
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
        
        # Filter sensitive information for guest users
        if user_role == 'guest':
            filtered_bikes = []
            for bike in bikes:
                filtered_bike = {
                    'bikeId': bike.get('bikeId'),
                    'name': bike.get('name'),
                    'type': bike.get('type'),
                    'description': bike.get('description'),
                    'location': bike.get('location'),
                    'pricePerHour': bike.get('pricePerHour'),
                    'status': bike.get('status'),
                    'createdAt': bike.get('createdAt')
                }
                filtered_bikes.append(filtered_bike)
            bikes = filtered_bikes
        
        # For registered users, hide access code
        elif user_role == 'registered_user':
            filtered_bikes = []
            for bike in bikes:
                filtered_bike = {
                    'bikeId': bike.get('bikeId'),
                    'name': bike.get('name'),
                    'type': bike.get('type'),
                    'description': bike.get('description'),
                    'location': bike.get('location'),
                    'pricePerHour': bike.get('pricePerHour'),
                    'status': bike.get('status'),
                    'createdAt': bike.get('createdAt'),
                    'updatedAt': bike.get('updatedAt')
                }
                filtered_bikes.append(filtered_bike)
            bikes = filtered_bikes
        
        # Franchise owners can see all information including access codes
        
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