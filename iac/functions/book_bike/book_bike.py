import json
import boto3
import os
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
bikes_table = dynamodb.Table(os.environ['BIKES_TABLE'])
bookings_table = dynamodb.Table(os.environ['BOOKINGS_TABLE'])

def lambda_handler(event, context):
    try:
        # Parse the event body
        body = json.loads(event['body']) if isinstance(event.get('body'), str) else event.get('body', {})
        print(body)
        print(event)
        # Extract user information from the event (assumes middleware adds this)
        user_id = event.get('requestContext', {}).get('authorizer', {}).get('claims', {}).get('sub')
        user_role = event.get('requestContext', {}).get('authorizer', {}).get('claims',{}).get('custom:user_type')
        
        # Role-based access control
        if user_role != 'customer':
            return {
                'statusCode': 403,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Access denied. Only registered users can book bikes.'
                })
            }
        
        # Validate required fields
        required_fields = ['bikeId', 'startDate', 'endDate']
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
        
        bike_id = body['bikeId']
        start_date = body['startDate']
        end_date = body['endDate']
        
        # Validate date format and logic
        try:
            start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
            
            if start_dt >= end_dt:
                return {
                    'statusCode': 400,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': 'Start date must be before end date'
                    })
                }
            
            # Fix: Use timezone-aware datetime for comparison
            current_time = datetime.now(timezone.utc)
            if start_dt < current_time:
                return {
                    'statusCode': 400,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': 'Start date cannot be in the past'
                    })
                }
        except ValueError:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Invalid date format. Use ISO 8601 format.'
                })
            }
        
        # Check if bike exists and is available
        bike_response = bikes_table.get_item(Key={'bikeId': bike_id})
        bike = bike_response.get('Item')
        
        if not bike:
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
        
        if bike.get('status') != 'available':
            return {
                'statusCode': 409,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Bike is not available for booking'
                })
            }
        
        # Check for conflicting bookings
        try:
            bookings_response = bookings_table.scan(
                FilterExpression=boto3.dynamodb.conditions.Attr('bikeId').eq(bike_id) & 
                                boto3.dynamodb.conditions.Attr('status').eq('active')
            )
            active_bookings = bookings_response.get('Items', [])
            
            for booking in active_bookings:
                existing_start = datetime.fromisoformat(booking['startDate'].replace('Z', '+00:00'))
                existing_end = datetime.fromisoformat(booking['endDate'].replace('Z', '+00:00'))
                
                # Check for overlap
                if (start_dt < existing_end and end_dt > existing_start):
                    return {
                        'statusCode': 409,
                        'headers': {
                            'Content-Type': 'application/json',
                            'Access-Control-Allow-Origin': '*'
                        },
                        'body': json.dumps({
                            'error': 'Bike is already booked for the requested time period'
                        })
                    }
        except Exception as e:
            print(f"Warning: Could not check existing bookings: {str(e)}")
        
        # Generate booking ID
        booking_id = str(uuid.uuid4())
        
        # Calculate duration and total cost
        duration_hours = (end_dt - start_dt).total_seconds() / 3600
        # Fix: Get price from bike data and convert to Decimal for DynamoDB
        try:
            price_per_hour = Decimal(str(bike.get('pricePerHour', 0)))
        except (ValueError, TypeError):
            price_per_hour = Decimal('0')
        
        total_cost = Decimal(str(duration_hours)) * price_per_hour
        
        # Create booking record
        booking_data = {
            'bookingId': booking_id,
            'userId': user_id,
            'bikeId': bike_id,
            'startDate': start_date,
            'endDate': end_date,
            'status': 'active',
            'durationHours': str(round(duration_hours, 2)),
            'totalCost': str(round(float(total_cost), 2)),
            'createdAt': datetime.utcnow().isoformat(),
            'updatedAt': datetime.utcnow().isoformat()
        }
        
        # Save booking to DynamoDB
        bookings_table.put_item(Item=booking_data)
        
        # Update bike status to booked (optional, depending on business logic)
        # bikes_table.update_item(
        #     Key={'bikeId': bike_id},
        #     UpdateExpression='SET #status = :status, updatedAt = :updatedAt',
        #     ExpressionAttributeNames={'#status': 'status'},
        #     ExpressionAttributeValues={
        #         ':status': 'booked',
        #         ':updatedAt': datetime.utcnow().isoformat()
        #     }
        # )
        
        return {
            'statusCode': 201,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Bike booked successfully',
                'bookingId': booking_id,
                'booking': booking_data,
                'bike': {
                    'bikeId': bike['bikeId'],
                    'name': bike['name'],
                    'type': bike['type']
                }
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