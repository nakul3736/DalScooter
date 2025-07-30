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

# Add SQS client and queue URL from environment
sqs = boto3.client('sqs')
SQS_QUEUE_URL = os.environ['BOOKING_REQUEST_QUEUE_URL']

# Add SNS client for notifications
sns = boto3.client('sns')

def send_booking_notification(user_id, notification_type, booking_data=None, error_message=None):
    """Send booking notification email to user"""
    try:
        # Get table name from environment
        table_name = os.environ.get('USER_NOTIFICATIONS_TABLE_NAME', 'user_notifications')
        table = dynamodb.Table(table_name)
        
        # Get user's SNS topic ARN
        response = table.get_item(Key={'userId': user_id})
        if 'Item' not in response:
            print(f"No notification topic found for user {user_id}")
            return
        
        topic_arn = response['Item'].get('topicArn')
        if not topic_arn:
            print(f"No SNS topic ARN found for user {user_id}")
            return
        
        # Prepare notification message based on type
        if notification_type == 'booking_success':
            subject = "DALScooter - Booking Confirmed!"
            message = f"""
Hello!

Your bike booking has been confirmed successfully!

Booking Details:
- Booking ID: {booking_data.get('bookingId')}
- Bike ID: {booking_data.get('bikeId')}
- Start Date: {booking_data.get('startDate')}
- End Date: {booking_data.get('endDate')}
- Duration: {booking_data.get('durationHours')} hours
- Total Cost: ${booking_data.get('totalCost')}
- Status: {booking_data.get('status')}

Your booking is now active. Enjoy your ride!

Best regards,
The DALScooter Team
            """.strip()
        elif notification_type == 'booking_failure':
            subject = "DALScooter - Booking Failed"
            message = f"""
Hello!

We're sorry, but your bike booking request could not be completed.

Reason: {error_message}

Please try booking a different bike or time slot.

Best regards,
The DALScooter Team
            """.strip()
        else:
            return
        
        # Send notification
        sns_response = sns.publish(
            TopicArn=topic_arn,
            Subject=subject,
            Message=message,
            MessageAttributes={
                'notification_type': {
                    'DataType': 'String',
                    'StringValue': notification_type
                }
            }
        )
        
        print(f"{notification_type} notification sent successfully. Message ID: {sns_response['MessageId']}")
        
    except Exception as e:
        print(f"Error sending {notification_type} notification: {e}")
        # Don't fail the booking process, just log the error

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
                    error_message = 'Bike is already booked for the requested time period'
                    # Send booking failure notification
                    send_booking_notification(user_id, 'booking_failure', error_message=error_message)
                    
                    return {
                        'statusCode': 409,
                        'headers': {
                            'Content-Type': 'application/json',
                            'Access-Control-Allow-Origin': '*'
                        },
                        'body': json.dumps({
                            'error': error_message
                        })
                    }
        except Exception as e:
            print(f"Warning: Could not check existing bookings: {str(e)}")
        
        # Generate booking ID
        booking_id = str(uuid.uuid4())
        
        # Calculate duration and total cost
        duration_hours = (end_dt - start_dt).total_seconds() / 3600
        try:
            price_per_hour = Decimal(str(bike.get('pricePerHour', 0)))
        except (ValueError, TypeError):
            price_per_hour = Decimal('0')
        total_cost = Decimal(str(duration_hours)) * price_per_hour
        
        # Create booking record with status 'pending'
        booking_data = {
            'bookingId': booking_id,
            'userId': user_id,
            'bikeId': bike_id,
            'startDate': start_date,
            'endDate': end_date,
            'status': 'pending',
            'durationHours': str(round(duration_hours, 2)),
            'totalCost': str(round(float(total_cost), 2)),
            'createdAt': datetime.utcnow().isoformat(),
            'updatedAt': datetime.utcnow().isoformat()
        }
        bookings_table.put_item(Item=booking_data)
        
        # Enqueue booking request to SQS (include bookingId)
        booking_request = {
            'bookingId': booking_id,
            'userId': user_id,
            'bikeId': bike_id,
            'startDate': start_date,
            'endDate': end_date,
            'requestTime': datetime.utcnow().isoformat()
        }
        sqs.send_message(
            QueueUrl=SQS_QUEUE_URL,
            MessageBody=json.dumps(booking_request)
        )
        return {
            'statusCode': 202,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Booking request received and is pending approval.',
                'bookingId': booking_id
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