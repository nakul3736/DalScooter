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

def clean_string_value(value):
    """Clean and validate string values for CSV export"""
    if value is None:
        return ''
    # Convert to string and remove any problematic characters
    cleaned = str(value).strip()
    # Remove any newlines or carriage returns that could break CSV
    cleaned = cleaned.replace('\n', ' ').replace('\r', ' ')
    # Remove any quotes that could break CSV parsing
    cleaned = cleaned.replace('"', "'")
    return cleaned

def clean_numeric_value(value):
    """Clean and validate numeric values for CSV export"""
    if value is None:
        return 0.0
    try:
        return float(value)
    except (ValueError, TypeError):
        return 0.0

def clean_timestamp_value(value):
    """Clean and validate timestamp values for CSV export"""
    if value is None:
        return ''
    try:
        # If it's already a timestamp string, keep it
        if isinstance(value, str):
            if 'T' in value and ('Z' in value or '+' in value):
                return value
            else:
                return str(value)
        else:
            return str(value)
    except:
        return ''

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
                # Clean and validate data
                user_id = clean_string_value(user.get('user_id'))
                if not user_id:  # Skip users without ID
                    print(f"Skipping user without ID: {user}")
                    continue
                
                row = {
                    'user_id': user_id,
                    'user_type': clean_string_value(user.get('user_type')),
                    'email': clean_string_value(user.get('email')),
                    'created_at': clean_timestamp_value(user.get('created_at')),
                    'updated_at': clean_timestamp_value(user.get('updated_at'))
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
            
            valid_bikes = 0
            for bike in converted_bikes:
                # Clean and validate data for CSV export
                bike_id = clean_string_value(bike.get('bikeId'))
                if not bike_id:  # Skip bikes without ID
                    print(f"Skipping bike without ID: {bike}")
                    continue
                
                # Clean all fields
                created_at = clean_timestamp_value(bike.get('createdAt'))
                updated_at = clean_timestamp_value(bike.get('updatedAt'))
                description = clean_string_value(bike.get('description'))
                location = clean_string_value(bike.get('location'))
                name = clean_string_value(bike.get('name'))
                owner_id = clean_string_value(bike.get('ownerId'))
                price_per_hour = clean_string_value(bike.get('pricePerHour'))  # Keep as string for BigQuery
                status_value = clean_string_value(bike.get('status'))
                bike_type = clean_string_value(bike.get('type'))
                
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
                valid_bikes += 1
            
            print(f"Successfully processed {valid_bikes} valid bikes out of {len(converted_bikes)} total")
        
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
        
        print(f"Exported {valid_bikes} bikes to s3://{S3_BUCKET}/{s3_key}")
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
            
            valid_bookings = 0
            for booking in converted_bookings:
                # Clean and validate data for CSV export
                booking_id = clean_string_value(booking.get('bookingId'))
                if not booking_id:  # Skip bookings without ID
                    print(f"Skipping booking without ID: {booking}")
                    continue
                
                # Clean all fields
                access_code = clean_string_value(booking.get('accessCode'))
                access_code_expires_at = clean_timestamp_value(booking.get('accessCodeExpiresAt'))
                bike_id = clean_string_value(booking.get('bikeId'))
                created_at = clean_timestamp_value(booking.get('createdAt'))
                duration_hours = clean_string_value(booking.get('durationHours'))  # Keep as string for BigQuery
                end_date = clean_timestamp_value(booking.get('endDate'))
                start_date = clean_timestamp_value(booking.get('startDate'))
                status_value = clean_string_value(booking.get('status'))
                total_cost = clean_string_value(booking.get('totalCost'))  # Keep as string for BigQuery
                updated_at = clean_timestamp_value(booking.get('updatedAt'))
                user_id = clean_string_value(booking.get('userId'))
                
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
                valid_bookings += 1
            
            print(f"Successfully processed {valid_bookings} valid bookings out of {len(converted_bookings)} total")
        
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
        
        print(f"Exported {valid_bookings} bookings to s3://{S3_BUCKET}/{s3_key}")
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