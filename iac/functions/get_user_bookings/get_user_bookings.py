import json
import boto3
import os
from decimal import Decimal
from botocore.exceptions import ClientError
import boto3.dynamodb.conditions
from datetime import datetime, timezone

dynamodb = boto3.resource('dynamodb')
bikes_table = dynamodb.Table(os.environ['BIKES_TABLE'])
bookings_table = dynamodb.Table(os.environ['BOOKINGS_TABLE'])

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

def update_expired_bookings(bookings):
    """Check and update expired bookings to completed status"""
    current_time = datetime.now(timezone.utc)
    updated_bookings = []
    
    for booking in bookings:
        # Check if booking has ended
        end_date_str = booking.get('endDate')
        if end_date_str and booking.get('status') in ['active', 'pending']:
            try:
                # Parse end date - handle different formats
                if end_date_str.endswith('Z'):
                    end_date = datetime.fromisoformat(end_date_str.replace('Z', '+00:00'))
                elif '+' in end_date_str or end_date_str.endswith('+00:00'):
                    end_date = datetime.fromisoformat(end_date_str)
                else:
                    # Assume UTC if no timezone info
                    end_date = datetime.fromisoformat(end_date_str).replace(tzinfo=timezone.utc)
                
                # If current time is past end date, update to completed
                if current_time > end_date:
                    print(f"Updating expired booking {booking.get('bookingId')} from {booking.get('status')} to completed")
                    print(f"Current time: {current_time}, End time: {end_date}")
                    
                    # Update booking status in database
                    bookings_table.update_item(
                        Key={'bookingId': booking['bookingId']},
                        UpdateExpression='SET #status = :status, updatedAt = :updatedAt',
                        ExpressionAttributeNames={'#status': 'status'},
                        ExpressionAttributeValues={
                            ':status': 'completed',
                            ':updatedAt': current_time.isoformat()
                        }
                    )
                    
                    # Update bike status back to available
                    bikes_table.update_item(
                        Key={'bikeId': booking['bikeId']},
                        UpdateExpression='SET #status = :status',
                        ExpressionAttributeNames={'#status': 'status'},
                        ExpressionAttributeValues={':status': 'available'}
                    )
                    
                    # Update local booking object
                    booking['status'] = 'completed'
                    booking['updatedAt'] = current_time.isoformat()
                    print(f"Successfully updated booking {booking.get('bookingId')} to completed")
                    
            except Exception as e:
                print(f"Error updating expired booking {booking.get('bookingId')}: {str(e)}")
                print(f"End date string: {end_date_str}")
        
        updated_bookings.append(booking)
    
    return updated_bookings

def lambda_handler(event, context):
    try:
        # Extract user information from the event (assumes middleware adds this)
        user_id = event.get('requestContext', {}).get('authorizer', {}).get('claims', {}).get('sub')
        user_role = event.get('requestContext', {}).get('authorizer', {}).get('claims',{}).get('custom:user_type')
        
        print(f"User ID: {user_id}, User Role: {user_role}")
        
        # Role-based access control
        if user_role != 'customer':
            return {
                'statusCode': 403,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Access denied. Only customers can view their bookings.'
                })
            }
        
        if not user_id:
            return {
                'statusCode': 401,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'User not authenticated'
                })
            }
        
        # Get query parameters for filtering
        query_params = event.get('queryStringParameters', {}) or {}
        status_filter = query_params.get('status')  # optional: filter by booking status
        
        # Get user's bookings
        if status_filter:
            # Filter by user ID and status
            bookings_response = bookings_table.scan(
                FilterExpression=boto3.dynamodb.conditions.Attr('userId').eq(user_id) & 
                                boto3.dynamodb.conditions.Attr('status').eq(status_filter)
            )
        else:
            # Get all bookings for the user
            bookings_response = bookings_table.scan(
                FilterExpression=boto3.dynamodb.conditions.Attr('userId').eq(user_id)
            )
        
        bookings = bookings_response.get('Items', [])
        
        # Update expired bookings to completed status
        bookings = update_expired_bookings(bookings)
        
        # Enrich bookings with bike information
        enriched_bookings = []
        for booking in bookings:
            try:
                # Get bike details
                bike_response = bikes_table.get_item(Key={'bikeId': booking['bikeId']})
                bike = bike_response.get('Item', {})
                
                # Combine booking and bike information
                enriched_booking = {
                    'bookingId': booking.get('bookingId'),
                    'bikeId': booking.get('bikeId'),
                    'startDate': booking.get('startDate'),
                    'endDate': booking.get('endDate'),
                    'status': booking.get('status'),
                    'durationHours': booking.get('durationHours'),
                    'totalCost': booking.get('totalCost'),
                    'accessCode': booking.get('accessCode'),
                    'accessCodeExpiresAt': booking.get('accessCodeExpiresAt'),
                    'createdAt': booking.get('createdAt'),
                    'updatedAt': booking.get('updatedAt'),
                    'bike': {
                        'name': bike.get('name'),
                        'model': bike.get('model'),
                        'type': bike.get('type'),
                        'pricePerHour': bike.get('pricePerHour'),
                        'location': bike.get('location'),
                        'batteryLevel': bike.get('batteryLevel'),
                        'status': bike.get('status')
                    }
                }
                enriched_bookings.append(enriched_booking)
            except Exception as e:
                print(f"Error enriching booking {booking.get('bookingId')}: {str(e)}")
                # Add booking without bike details if bike fetch fails
                enriched_bookings.append(booking)
        
        # Sort bookings by created date (newest first)
        enriched_bookings.sort(key=lambda x: x.get('createdAt', ''), reverse=True)
        
        # Convert Decimal objects for JSON serialization
        enriched_bookings = convert_decimals(enriched_bookings)
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'bookings': enriched_bookings,
                'count': len(enriched_bookings)
            })
        }
        
    except ClientError as e:
        print(f"DynamoDB error: {str(e)}")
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
        print(f"Unexpected error: {str(e)}")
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
