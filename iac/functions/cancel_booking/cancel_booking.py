import json
import boto3
import os
from datetime import datetime, timedelta, timezone
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
bikes_table = dynamodb.Table(os.environ['BIKES_TABLE'])
bookings_table = dynamodb.Table(os.environ['BOOKINGS_TABLE'])

def lambda_handler(event, context):
    try:
        # Extract user information from the event (assumes middleware adds this)
        user_id = event.get('requestContext', {}).get('authorizer', {}).get('claims', {}).get('sub')
        user_role = event.get('requestContext', {}).get('authorizer', {}).get('claims',{}).get('custom:user_type')
        
        if user_role != 'customer':
            return {
                'statusCode': 403,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Access denied. Only registered users can cancel bookings.'})
            }

        booking_id = event.get('pathParameters', {}).get('bookingId')
        if not booking_id:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Missing booking ID in path parameters'})
            }

        response = bookings_table.get_item(Key={'bookingId': booking_id})
        existing_booking = response.get('Item')
        if not existing_booking:
            return {
                'statusCode': 404,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Booking not found'})
            }

        if existing_booking.get('userId') != user_id:
            return {
                'statusCode': 403,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Access denied. You can only cancel your own bookings.'})
            }

        if existing_booking.get('status') in ['cancelled', 'completed']:
            return {
                'statusCode': 409,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({
                    'error': f"Cannot cancel booking that is already {existing_booking.get('status')}"
                })
            }

        try:
            start_dt = datetime.fromisoformat(existing_booking['startDate'].replace('Z', '+00:00'))
            current_time = datetime.now(timezone.utc)
            if start_dt <= current_time + timedelta(hours=1):
                return {
                    'statusCode': 409,
                    'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                    'body': json.dumps({
                        'error': 'Cannot cancel booking less than 1 hour before start time'
                    })
                }
        except ValueError:
            pass

        bookings_table.update_item(
            Key={'bookingId': booking_id},
            UpdateExpression='SET #status = :status, updatedAt = :updatedAt, cancelledAt = :cancelledAt, accessCode = :accessCode, accessCodeExpiresAt = :accessCodeExpiresAt',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={
                ':status': 'cancelled',
                ':updatedAt': datetime.utcnow().isoformat(),
                ':cancelledAt': datetime.utcnow().isoformat(),
                ':accessCode': None,
                ':accessCodeExpiresAt': None
            },
            ReturnValues='ALL_NEW'
        )

        try:
            bike_id = existing_booking.get('bikeId')
            if bike_id:
                other_bookings_response = bookings_table.scan(
                    FilterExpression=boto3.dynamodb.conditions.Attr('bikeId').eq(bike_id) & 
                                    boto3.dynamodb.conditions.Attr('status').eq('active') &
                                    boto3.dynamodb.conditions.Attr('bookingId').ne(booking_id)
                )
                other_active_bookings = other_bookings_response.get('Items', [])
                if not other_active_bookings:
                    bikes_table.update_item(
                        Key={'bikeId': bike_id},
                        UpdateExpression='SET #status = :status, updatedAt = :updatedAt',
                        ExpressionAttributeNames={'#status': 'status'},
                        ExpressionAttributeValues={
                            ':status': 'available',
                            ':updatedAt': datetime.utcnow().isoformat()
                        }
                    )
        except Exception as e:
            print(f"Warning: Could not update bike status: {str(e)}")

        response = bookings_table.get_item(Key={'bookingId': booking_id})
        updated_booking = response.get('Item')

        return {
            'statusCode': 200,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({
                'message': 'Booking cancelled successfully',
                'booking': updated_booking
            })
        }

    except ClientError as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Database error: {str(e)}'})
        }

    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': f'Internal server error: {str(e)}'})
        }
