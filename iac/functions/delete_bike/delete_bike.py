import json
import boto3
import os
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
bikes_table = dynamodb.Table(os.environ['BIKES_TABLE'])
bookings_table = dynamodb.Table(os.environ['BOOKINGS_TABLE'])

def lambda_handler(event, context):
    try:
        # Extract user information from the event (assumes middleware adds this)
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
                    'error': 'Access denied. Only franchise owners can delete bikes.'
                })
            }
        
        # Get bike ID from path parameters
        bike_id = event.get('pathParameters', {}).get('bikeId')
        if not bike_id:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing bike ID in path parameters'
                })
            }
        
        # Get existing bike to verify ownership
        response = bikes_table.get_item(Key={'bikeId': bike_id})
        existing_bike = response.get('Item')
        
        if not existing_bike:
            return {
                'statusCode': 404,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Bike not found'
                })
            }
        
        # Verify ownership
        if existing_bike.get('ownerId') != user_id:
            return {
                'statusCode': 403,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Access denied. You can only delete bikes you created.'
                })
            }
        
        # Check for active bookings
        try:
            bookings_response = bookings_table.scan(
                FilterExpression=boto3.dynamodb.conditions.Attr('bikeId').eq(bike_id) & 
                                boto3.dynamodb.conditions.Attr('status').eq('active')
            )
            active_bookings = bookings_response.get('Items', [])
            
            if active_bookings:
                return {
                    'statusCode': 409,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': 'Cannot delete bike with active bookings. Please wait for bookings to complete or cancel them first.',
                        'activeBookings': len(active_bookings)
                    })
                }
        except Exception as e:
            # If bookings table doesn't exist or other error, log but continue with deletion
            print(f"Warning: Could not check bookings: {str(e)}")
        
        # Instead of deleting, set status to 'deleted'
        bikes_table.update_item(
            Key={'bikeId': bike_id},
            UpdateExpression='SET #status = :status',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={':status': 'deleted'}
        )
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Bike marked as deleted successfully',
                'bikeId': bike_id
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