import json
import boto3
import os
import csv
import io
from datetime import datetime, timezone
from botocore.exceptions import ClientError

# Initialize AWS clients
dynamodb = boto3.resource('dynamodb')
s3 = boto3.client('s3')

# Get environment variables
USERS_TABLE = os.environ['USERS_TABLE']
BIKES_TABLE = os.environ['BIKES_TABLE']
BOOKINGS_TABLE = os.environ['BOOKINGS_TABLE']
S3_BUCKET = os.environ['S3_BUCKET']
GCS_BUCKET = os.environ['GCS_BUCKET']
BIGQUERY_DATASET = os.environ['BIGQUERY_DATASET']
GCP_PROJECT_ID = os.environ['GCP_PROJECT_ID']

def scan_table_with_pagination(table_name):
    """Scan DynamoDB table with pagination to get all items"""
    table = dynamodb.Table(table_name)
    items = []
    last_evaluated_key = None
    
    while True:
        if last_evaluated_key:
            response = table.scan(ExclusiveStartKey=last_evaluated_key)
        else:
            response = table.scan()
        
        items.extend(response.get('Items', []))
        last_evaluated_key = response.get('LastEvaluatedKey')
        
        if not last_evaluated_key:
            break
    
    return items

def convert_dynamodb_item_to_dict(item):
    """Convert DynamoDB item to regular dictionary, handling different data types"""
    converted = {}
    for key, value in item.items():
        if isinstance(value, dict):
            # Handle DynamoDB types
            if 'S' in value:
                converted[key] = value['S']
            elif 'N' in value:
                # Try to convert to float, fallback to string
                try:
                    converted[key] = float(value['N'])
                except ValueError:
                    converted[key] = value['N']
            elif 'BOOL' in value:
                converted[key] = value['BOOL']
            elif 'NULL' in value:
                converted[key] = None
            else:
                # For nested objects or other types, preserve the original value
                converted[key] = value
        else:
            # Direct value (already converted by boto3)
            converted[key] = value
    return converted

def export_users_to_csv():
    """Export users table to CSV"""
    try:
        users = scan_table_with_pagination(USERS_TABLE)
        if not users:
            print("No users found in table")
            return None
        
        # Convert DynamoDB items to regular dictionaries
        converted_users = [convert_dynamodb_item_to_dict(user) for user in users]
        
        # Create CSV
        csv_buffer = io.StringIO()
        if converted_users:
            fieldnames = ['user_id', 'user_type', 'email', 'created_at', 'updated_at']
            writer = csv.DictWriter(csv_buffer, fieldnames=fieldnames)
            writer.writeheader()
            
            for user in converted_users:
                # Ensure all fields exist
                row = {
                    'user_id': user.get('user_id', ''),
                    'user_type': user.get('user_type', ''),
                    'email': user.get('email', ''),
                    'created_at': user.get('created_at', ''),
                    'updated_at': user.get('updated_at', '')
                }
                writer.writerow(row)
        
        csv_content = csv_buffer.getvalue()
        csv_buffer.close()
        
        # Upload to S3
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        s3_key = f'users/users_{timestamp}.csv'
        
        s3.put_object(
            Bucket=S3_BUCKET,
            Key=s3_key,
            Body=csv_content.encode('utf-8'),
            ContentType='text/csv'
        )
        
        print(f"Exported {len(converted_users)} users to s3://{S3_BUCKET}/{s3_key}")
        return s3_key
        
    except Exception as e:
        print(f"Error exporting users: {str(e)}")
        return None

def export_bikes_to_csv():
    """Export bikes table to CSV"""
    try:
        bikes = scan_table_with_pagination(BIKES_TABLE)
        if not bikes:
            print("No bikes found in table")
            return None
        
        # Debug: Print first bike to see structure
        if bikes:
            print(f"Sample bike data: {json.dumps(bikes[0], indent=2)}")
        
        # Convert DynamoDB items to regular dictionaries
        converted_bikes = [convert_dynamodb_item_to_dict(bike) for bike in bikes]
        
        # Debug: Print converted bike to see status
        if converted_bikes:
            print(f"Sample converted bike status: {converted_bikes[0].get('status', 'NOT_FOUND')}")
            print(f"Sample converted bike data: {json.dumps(converted_bikes[0], indent=2)}")
        
        # Create CSV
        csv_buffer = io.StringIO()
        if converted_bikes:
            fieldnames = ['bikeId', 'createdAt', 'description', 'location', 'name', 'ownerId', 'pricePerHour', 'status', 'type', 'updatedAt']
            writer = csv.DictWriter(csv_buffer, fieldnames=fieldnames)
            writer.writeheader()
            
            for bike in converted_bikes:
                # Clean and validate data for CSV export
                bike_id = str(bike.get('bikeId', '')).strip()
                if not bike_id:  # Skip bikes without ID
                    print(f"Skipping bike without ID: {bike}")
                    continue
                
                # Handle timestamp fields
                created_at = bike.get('createdAt', '')
                if created_at and isinstance(created_at, str):
                    # Ensure timestamp format is compatible with BigQuery
                    try:
                        # If it's already a timestamp string, keep it
                        if 'T' in created_at and ('Z' in created_at or '+' in created_at):
                            pass  # Already in ISO format
                        else:
                            # Convert to ISO format if needed
                            created_at = str(created_at)
                    except:
                        created_at = ''
                
                updated_at = bike.get('updatedAt', '')
                if updated_at and isinstance(updated_at, str):
                    try:
                        if 'T' in updated_at and ('Z' in updated_at or '+' in updated_at):
                            pass
                        else:
                            updated_at = str(updated_at)
                    except:
                        updated_at = ''
                
                # Handle numeric fields
                price_per_hour = bike.get('pricePerHour', '')
                if price_per_hour is not None:
                    try:
                        price_per_hour = float(price_per_hour)
                    except (ValueError, TypeError):
                        price_per_hour = 0.0
                else:
                    price_per_hour = 0.0
                
                # Handle string fields - ensure they're clean strings
                description = str(bike.get('description', '')).strip()
                location = str(bike.get('location', '')).strip()
                name = str(bike.get('name', '')).strip()
                owner_id = str(bike.get('ownerId', '')).strip()
                status_value = str(bike.get('status', '')).strip()
                bike_type = str(bike.get('type', '')).strip()
                
                # Debug: Log status value for each bike
                print(f"Bike {bike_id} status: {status_value} (type: {type(status_value)})")
                
                row = {
                    'bikeId': bike_id,
                    'createdAt': created_at,
                    'description': description,
                    'location': location,
                    'name': name,
                    'ownerId': owner_id,
                    'pricePerHour': price_per_hour,
                    'status': status_value,
                    'type': bike_type,
                    'updatedAt': updated_at
                }
                writer.writerow(row)
        
        csv_content = csv_buffer.getvalue()
        csv_buffer.close()
        
        # Upload to S3
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        s3_key = f'bikes/bikes_{timestamp}.csv'
        
        s3.put_object(
            Bucket=S3_BUCKET,
            Key=s3_key,
            Body=csv_content.encode('utf-8'),
            ContentType='text/csv'
        )
        
        print(f"Exported {len(converted_bikes)} bikes to s3://{S3_BUCKET}/{s3_key}")
        return s3_key
        
    except Exception as e:
        print(f"Error exporting bikes: {str(e)}")
        return None

def export_bookings_to_csv():
    """Export bookings table to CSV"""
    try:
        bookings = scan_table_with_pagination(BOOKINGS_TABLE)
        if not bookings:
            print("No bookings found in table")
            return None
        
        # Debug: Print first booking to see structure
        if bookings:
            print(f"Sample booking data: {json.dumps(bookings[0], indent=2)}")
        
        # Convert DynamoDB items to regular dictionaries
        converted_bookings = [convert_dynamodb_item_to_dict(booking) for booking in bookings]
        
        # Debug: Print converted booking to see status
        if converted_bookings:
            print(f"Sample converted booking status: {converted_bookings[0].get('status', 'NOT_FOUND')}")
            print(f"Sample converted booking data: {json.dumps(converted_bookings[0], indent=2)}")
        
        # Create CSV
        csv_buffer = io.StringIO()
        if converted_bookings:
            fieldnames = ['bookingId', 'accessCode', 'accessCodeExpiresAt', 'bikeId', 'createdAt', 'durationHours', 'endDate', 'startDate', 'status', 'totalCost', 'updatedAt', 'userId']
            writer = csv.DictWriter(csv_buffer, fieldnames=fieldnames)
            writer.writeheader()
            
            for booking in converted_bookings:
                # Clean and validate data for CSV export
                booking_id = str(booking.get('bookingId', '')).strip()
                if not booking_id:  # Skip bookings without ID
                    print(f"Skipping booking without ID: {booking}")
                    continue
                
                # Handle timestamp fields
                created_at = booking.get('createdAt', '')
                if created_at and isinstance(created_at, str):
                    try:
                        if 'T' in created_at and ('Z' in created_at or '+' in created_at):
                            pass
                        else:
                            created_at = str(created_at)
                    except:
                        created_at = ''
                
                updated_at = booking.get('updatedAt', '')
                if updated_at and isinstance(updated_at, str):
                    try:
                        if 'T' in updated_at and ('Z' in updated_at or '+' in updated_at):
                            pass
                        else:
                            updated_at = str(updated_at)
                    except:
                        updated_at = ''
                
                access_code_expires_at = booking.get('accessCodeExpiresAt', '')
                if access_code_expires_at and isinstance(access_code_expires_at, str):
                    try:
                        if 'T' in access_code_expires_at and ('Z' in access_code_expires_at or '+' in access_code_expires_at):
                            pass
                        else:
                            access_code_expires_at = str(access_code_expires_at)
                    except:
                        access_code_expires_at = ''
                
                end_date = booking.get('endDate', '')
                if end_date and isinstance(end_date, str):
                    try:
                        if 'T' in end_date and ('Z' in end_date or '+' in end_date):
                            pass
                        else:
                            end_date = str(end_date)
                    except:
                        end_date = ''
                
                start_date = booking.get('startDate', '')
                if start_date and isinstance(start_date, str):
                    try:
                        if 'T' in start_date and ('Z' in start_date or '+' in start_date):
                            pass
                        else:
                            start_date = str(start_date)
                    except:
                        start_date = ''
                
                # Handle numeric fields
                duration_hours = booking.get('durationHours', '')
                if duration_hours is not None:
                    try:
                        duration_hours = float(duration_hours)
                    except (ValueError, TypeError):
                        duration_hours = 0.0
                else:
                    duration_hours = 0.0
                
                total_cost = booking.get('totalCost', '')
                if total_cost is not None:
                    try:
                        total_cost = float(total_cost)
                    except (ValueError, TypeError):
                        total_cost = 0.0
                else:
                    total_cost = 0.0
                
                # Handle string fields - ensure they're clean strings
                access_code = str(booking.get('accessCode', '')).strip()
                bike_id = str(booking.get('bikeId', '')).strip()
                status_value = str(booking.get('status', '')).strip()
                user_id = str(booking.get('userId', '')).strip()
                
                # Debug: Log status value for each booking
                print(f"Booking {booking_id} status: {status_value} (type: {type(status_value)})")
                
                row = {
                    'bookingId': booking_id,
                    'accessCode': access_code,
                    'accessCodeExpiresAt': access_code_expires_at,
                    'bikeId': bike_id,
                    'createdAt': created_at,
                    'durationHours': duration_hours,
                    'endDate': end_date,
                    'startDate': start_date,
                    'status': status_value,
                    'totalCost': total_cost,
                    'updatedAt': updated_at,
                    'userId': user_id
                }
                writer.writerow(row)
        
        csv_content = csv_buffer.getvalue()
        csv_buffer.close()
        
        # Upload to S3
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        s3_key = f'bookings/bookings_{timestamp}.csv'
        
        s3.put_object(
            Bucket=S3_BUCKET,
            Key=s3_key,
            Body=csv_content.encode('utf-8'),
            ContentType='text/csv'
        )
        
        print(f"Exported {len(converted_bookings)} bookings to s3://{S3_BUCKET}/{s3_key}")
        return s3_key
        
    except Exception as e:
        print(f"Error exporting bookings: {str(e)}")
        return None

def lambda_handler(event, context):
    """Main Lambda handler function"""
    print("Starting analytics data export...")
    
    try:
        # Export all tables to CSV
        users_s3_key = export_users_to_csv()
        bikes_s3_key = export_bikes_to_csv()
        bookings_s3_key = export_bookings_to_csv()
        
        # Create summary
        summary = {
            'timestamp': datetime.now(timezone.utc).isoformat(),
            'exports': {
                'users': users_s3_key,
                'bikes': bikes_s3_key,
                'bookings': bookings_s3_key
            },
            'status': 'completed'
        }
        
        # Store summary in S3
        summary_key = f'summary/export_summary_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json'
        s3.put_object(
            Bucket=S3_BUCKET,
            Key=summary_key,
            Body=json.dumps(summary, indent=2),
            ContentType='application/json'
        )
        
        print("Analytics export completed successfully")
        return {
            'statusCode': 200,
            'body': json.dumps(summary)
        }
        
    except Exception as e:
        print(f"Error in analytics export: {str(e)}")
        return {
            'statusCode': 500,
            'body': json.dumps({'error': str(e)})
        } 