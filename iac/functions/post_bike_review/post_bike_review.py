import json
import boto3
import os
import uuid
from datetime import datetime
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
comprehend = boto3.client('comprehend')
feedback_table = dynamodb.Table(os.environ['FEEDBACK_TABLE'])

def lambda_handler(event, context):
    try:
        # Parse the event body
        body = json.loads(event['body']) if isinstance(event.get('body'), str) else event.get('body', {})
        print(f"Request body: {body}")
        
        # Extract user information from JWT token (added by Cognito authorizer)
        user_claims = event.get('requestContext', {}).get('authorizer', {}).get('claims', {})
        user_id = user_claims.get('sub')
        user_email = user_claims.get('email')
        
        print(f"User ID: {user_id}")
        print(f"User Email: {user_email}")
        
        if not user_id:
            return {
                'statusCode': 401,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Unauthorized. Valid JWT token required.'
                })
            }
        
        # Validate required fields
        required_fields = ['bikeId', 'username', 'review']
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
        username = body['username']
        review_text = body['review']
        
        # Validate review text length
        if len(review_text.strip()) < 10:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Review text must be at least 10 characters long'
                })
            }
        
        if len(review_text) > 5000:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Review text cannot exceed 5000 characters'
                })
            }
        
        print(f"Analyzing sentiment for review: {review_text[:100]}...")
        
        # Use AWS Comprehend to analyze sentiment
        try:
            sentiment_response = comprehend.detect_sentiment(
                Text=review_text,
                LanguageCode='en'
            )
            sentiment = sentiment_response['Sentiment']
            sentiment_score = sentiment_response['SentimentScore']
            print(f"Detected sentiment: {sentiment} with scores: {sentiment_score}")
        except Exception as comprehend_error:
            print(f"Comprehend error: {str(comprehend_error)}")
            # If Comprehend fails, default to neutral sentiment
            sentiment = 'NEUTRAL'
            sentiment_score = {}
        
        # Generate unique review ID
        review_id = str(uuid.uuid4())
        
        # Create review record
        review_data = {
            'bikeId': bike_id,
            'reviewId': review_id,
            'userId': user_id,
            'username': username,
            'review': review_text,
            'sentiment': sentiment,
            'sentimentScore': sentiment_score,
            'createdAt': datetime.utcnow().isoformat()
        }
        
        print(f"Saving review to DynamoDB: {review_data}")
        
        # Save to DynamoDB
        feedback_table.put_item(Item=review_data)
        
        return {
            'statusCode': 201,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Review posted successfully',
                'reviewId': review_id,
                'bikeId': bike_id,
                'sentiment': sentiment,
                'review': {
                    'reviewId': review_id,
                    'bikeId': bike_id,
                    'username': username,
                    'review': review_text,
                    'sentiment': sentiment,
                    'createdAt': review_data['createdAt']
                }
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