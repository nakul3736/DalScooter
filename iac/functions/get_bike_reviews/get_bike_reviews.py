import json
import boto3
import os
from decimal import Decimal
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
feedback_table = dynamodb.Table(os.environ['FEEDBACK_TABLE'])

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

def lambda_handler(event, context):
    try:
        # Extract bikeId from path parameters
        path_params = event.get('pathParameters') or {}
        bike_id = path_params.get('bikeId')
        
        if not bike_id:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing required parameter: bikeId'
                })
            }
        
        print(f"Fetching reviews for bikeId: {bike_id}")
        
        # Query the feedback table for reviews of this bike
        response = feedback_table.query(
            KeyConditionExpression=boto3.dynamodb.conditions.Key('bikeId').eq(bike_id)
        )
        
        reviews = response.get('Items', [])
        
        # Sort reviews by creation date (newest first)
        reviews.sort(key=lambda x: x.get('createdAt', ''), reverse=True)
        
        # Convert Decimal objects to JSON-serializable types
        reviews = convert_decimals(reviews)
        
        # Format the response to include only required fields
        formatted_reviews = []
        for review in reviews:
            formatted_review = {
                'reviewId': review.get('reviewId'),
                'review': review.get('review'),
                'sentiment': review.get('sentiment'),
                'username': review.get('username'),
                'createdAt': review.get('createdAt')
            }
            formatted_reviews.append(formatted_review)
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'bikeId': bike_id,
                'reviews': formatted_reviews,
                'count': len(formatted_reviews)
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