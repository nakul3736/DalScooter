import json
import boto3
import os
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from botocore.exceptions import ClientError
import random
import string

dynamodb = boto3.resource('dynamodb')
bikes_table = dynamodb.Table(os.environ['BIKES_TABLE'])
bookings_table = dynamodb.Table(os.environ['BOOKINGS_TABLE'])

def lambda_handler(event, context):
    for record in event['Records']:
        try:
            body = json.loads(record['body'])
            user_id = body['userId']
            bike_id = body['bikeId']
            start_date = body['startDate']
            end_date = body['endDate']
            # Validate dates
            start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
            if start_dt >= end_dt:
                print('Start date must be before end date')
                continue
            current_time = datetime.now(timezone.utc)
            if start_dt < current_time:
                print('Start date cannot be in the past')
                continue
            # Check if bike exists and is available
            bike_response = bikes_table.get_item(Key={'bikeId': bike_id})
            bike = bike_response.get('Item')
            if not bike:
                print('Bike not found')
                continue
            if bike.get('status') != 'available':
                print('Bike is not available for booking')
                continue
            booking_id = body.get('bookingId')
            # Look up the booking by bookingId
            booking = bookings_table.get_item(Key={'bookingId': booking_id}).get('Item')
            if not booking:
                print(f'Booking {booking_id} not found')
                continue
            if booking.get('status') != 'pending':
                print(f'Booking {booking_id} is not pending (status: {booking.get("status")})')
                continue
            # Check for conflicting bookings (active only)
            bookings_response = bookings_table.scan(
                FilterExpression=boto3.dynamodb.conditions.Attr('bikeId').eq(bike_id) & \
                                boto3.dynamodb.conditions.Attr('status').eq('active')
            )
            active_bookings = bookings_response.get('Items', [])
            conflict = False
            for b in active_bookings:
                existing_start = datetime.fromisoformat(b['startDate'].replace('Z', '+00:00'))
                existing_end = datetime.fromisoformat(b['endDate'].replace('Z', '+00:00'))
                if (start_dt < existing_end and end_dt > existing_start):
                    conflict = True
                    break
            if conflict:
                # Update booking status to rejected
                bookings_table.update_item(
                    Key={'bookingId': booking_id},
                    UpdateExpression='SET #status = :status, updatedAt = :updatedAt',
                    ExpressionAttributeNames={'#status': 'status'},
                    ExpressionAttributeValues={
                        ':status': 'rejected',
                        ':updatedAt': datetime.utcnow().isoformat()
                    }
                )
                print(f'Booking {booking_id} rejected due to conflict')
                continue
            # No conflicts, approve booking
            duration_hours = (end_dt - start_dt).total_seconds() / 3600
            try:
                price_per_hour = Decimal(str(bike.get('pricePerHour', 0)))
            except (ValueError, TypeError):
                price_per_hour = Decimal('0')
            total_cost = Decimal(str(duration_hours)) * price_per_hour
            access_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
            
            # Update booking status to active
            bookings_table.update_item(
                Key={'bookingId': booking_id},
                UpdateExpression='SET #status = :status, accessCode = :accessCode, accessCodeExpiresAt = :expiresAt, durationHours = :durationHours, totalCost = :totalCost, updatedAt = :updatedAt',
                ExpressionAttributeNames={'#status': 'status'},
                ExpressionAttributeValues={
                    ':status': 'active',
                    ':accessCode': access_code,
                    ':expiresAt': end_date,
                    ':durationHours': str(round(duration_hours, 2)),
                    ':totalCost': str(round(float(total_cost), 2)),
                    ':updatedAt': datetime.utcnow().isoformat()
                }
            )
            
            # Update bike status to in-use
            bikes_table.update_item(
                Key={'bikeId': bike_id},
                UpdateExpression='SET #status = :status, updatedAt = :updatedAt',
                ExpressionAttributeNames={'#status': 'status'},
                ExpressionAttributeValues={
                    ':status': 'in-use',
                    ':updatedAt': datetime.utcnow().isoformat()
                }
            )
            
            print(f'Booking {booking_id} approved with access code {access_code}')
            print(f'Bike {bike_id} status updated to in-use')
        except Exception as e:
            print(f'Error processing booking request: {str(e)}') 