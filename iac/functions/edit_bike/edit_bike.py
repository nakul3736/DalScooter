import json
import boto3
import os
from datetime import datetime
from decimal import Decimal
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
bikes_table = dynamodb.Table(os.environ['BIKES_TABLE'])

def convert_floats_to_decimal(obj):
    """
    Recursively convert float values to Decimal for DynamoDB compatibility
    """
    if isinstance(obj, float):
        return Decimal(str(obj))
    elif isinstance(obj, dict):
        return {key: convert_floats_to_decimal(value) for key, value in obj.items()}
    elif isinstance(obj, list):
        return [convert_floats_to_decimal(item) for item in obj]
    else:
        return obj

def lambda_handler(event, context):
    try:
        # Parse the event body
        body = json.loads(event['body']) if isinstance(event.get('body'), str) else event.get('body', {})
        
        # Convert any float values to Decimal
        body = convert_floats_to_decimal(body)
        
        # Extract user information from the event (assumes middleware adds this)
        user_id = event.get('requestContext', {}).get('authorizer', {}).get('claims', {}).get('sub')
        user_role = event.get('requestContext', {}).get('authorizer', {}).get('claims',{}).get('custom:user_type')
        
        # Role-based access control
        if user_role != 'franchise':
            return {
                'statusCode': 403,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Access denied. Only franchise owners can edit bikes.'
                })
            }
        
        # Get bike ID from path parameters
        bike_id = event.get('pathParameters', {}).get('bikeId')
        # Note: console.log is JavaScript, use print for Python
        print(f"Bike Id is: {bike_id}")
        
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
                    'error': 'Access denied. You can only edit bikes you created.'
                })
            }
        
        # Check for currently active bookings before allowing edit
        bookings_table = dynamodb.Table(os.environ['BOOKINGS_TABLE'])
        try:
            now = datetime.utcnow()
            bookings_response = bookings_table.scan(
                FilterExpression=boto3.dynamodb.conditions.Attr('bikeId').eq(bike_id) & \
                                 boto3.dynamodb.conditions.Attr('status').eq('active')
            )
            active_bookings = bookings_response.get('Items', [])
            in_use = False
            for booking in active_bookings:
                start = datetime.fromisoformat(booking['startDate'].replace('Z', '+00:00'))
                end = datetime.fromisoformat(booking['endDate'].replace('Z', '+00:00'))
                if start <= now <= end:
                    in_use = True
                    break
            if in_use:
                return {
                    'statusCode': 409,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': 'Cannot edit bike while it is currently in use.',
                        'message': 'Cannot modify this bike as it is currently in use. Please try again later.'
                    })
                }
        except Exception as e:
            print(f"Warning: Could not check bookings: {str(e)}")
        
        # Build update expression for fields that can be updated
        update_expression = "SET updatedAt = :updatedAt"
        expression_attribute_values = {':updatedAt': datetime.utcnow().isoformat()}
        expression_attribute_names = {}
        
        # Update allowed fields
        updatable_fields = ['name', 'type', 'accessCode', 'description', 'location', 'pricePerHour', 'status']
        
        # Reserved keywords in DynamoDB that need to be escaped
        reserved_keywords = {'name', 'type', 'status', 'location', 'description'}
        
        for field in updatable_fields:
            if field in body:
                if field in reserved_keywords:
                    # Use ExpressionAttributeNames for reserved keywords
                    attr_name = f"#{field}"
                    expression_attribute_names[attr_name] = field
                    update_expression += f", {attr_name} = :{field}"
                else:
                    # Use field name directly for non-reserved keywords
                    update_expression += f", {field} = :{field}"
                expression_attribute_values[f':{field}'] = body[field]
        
        # Perform the update
        update_params = {
            'Key': {'bikeId': bike_id},
            'UpdateExpression': update_expression,
            'ExpressionAttributeValues': expression_attribute_values,
            'ReturnValues': 'ALL_NEW'
        }
        
        # Only add ExpressionAttributeNames if we have reserved keywords
        if expression_attribute_names:
            update_params['ExpressionAttributeNames'] = expression_attribute_names
        
        response = bikes_table.update_item(**update_params)
        updated_bike = response.get('Attributes')
        
        # Convert Decimal back to float for JSON serialization
        def decimal_to_float(obj):
            if isinstance(obj, Decimal):
                return float(obj)
            elif isinstance(obj, dict):
                return {key: decimal_to_float(value) for key, value in obj.items()}
            elif isinstance(obj, list):
                return [decimal_to_float(item) for item in obj]
            else:
                return obj
        
        updated_bike = decimal_to_float(updated_bike)
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Bike updated successfully',
                'bike': updated_bike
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