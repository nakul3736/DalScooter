import json
import boto3
import os
import uuid
from datetime import datetime
from decimal import Decimal
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
comprehend = boto3.client('comprehend')
cognito = boto3.client('cognito-idp')
feedback_table = dynamodb.Table(os.environ['FEEDBACK_TABLE'])

# Helper to convert float → Decimal recursively for DynamoDB
def convert_floats_to_decimal(obj):
    if isinstance(obj, float):
        return Decimal(str(obj))
    elif isinstance(obj, dict):
        return {k: convert_floats_to_decimal(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [convert_floats_to_decimal(elem) for elem in obj]
    else:
        return obj

# Custom JSON encoder to handle Decimal in responses
class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        return super(DecimalEncoder, self).default(obj)

def get_user_name_from_cognito(user_id, user_email, username_claim, user_pool_id):
    """
    Get user's first and last name from Cognito using different identifiers
    """
    # Try different approaches to find the user
    identifiers_to_try = []
    
    # Add cognito:username claim first (most reliable)
    if username_claim:
        identifiers_to_try.append(username_claim)
    
    # Add user_id (sub) if it exists
    if user_id:
        identifiers_to_try.append(user_id)
    
    # Add email if it exists
    if user_email:
        identifiers_to_try.append(user_email)
    
    # Add username if it's different from email
    if user_email and '@' in user_email:
        # Extract username part from email
        username_part = user_email.split('@')[0]
        identifiers_to_try.append(username_part)
    
    print(f"Trying identifiers: {identifiers_to_try}")
    
    for identifier in identifiers_to_try:
        try:
            print(f"Trying to get user with identifier: {identifier}")
            response = cognito.admin_get_user(
                UserPoolId=user_pool_id,
                Username=identifier
            )
            
            first_name = None
            last_name = None
            
            for attr in response['UserAttributes']:
                if attr['Name'] == 'given_name':
                    first_name = attr['Value']
                elif attr['Name'] == 'family_name':
                    last_name = attr['Value']
            
            if first_name and last_name:
                username = f"{first_name} {last_name}"
            elif first_name:
                username = first_name
            elif last_name:
                username = last_name
            else:
                # If no name attributes, use email username part
                if user_email and '@' in user_email:
                    username = user_email.split('@')[0].title()
                else:
                    username = "Anonymous User"
            
            print(f"Successfully found user with identifier: {identifier}")
            return username
            
        except Exception as e:
            print(f"Failed to get user with identifier '{identifier}': {str(e)}")
            continue
    
    # If all attempts failed, return a fallback
    print("All attempts to get user from Cognito failed")
    if user_email and '@' in user_email:
        return user_email.split('@')[0].title()
    else:
        return "Anonymous User"

def lambda_handler(event, context):
    try:
        body = json.loads(event['body']) if isinstance(event.get('body'), str) else event.get('body', {})
        print(f"Request body: {body}")
        
        user_claims = event.get('requestContext', {}).get('authorizer', {}).get('claims', {})
        user_id = user_claims.get('sub')
        user_email = user_claims.get('email')
        username_claim = user_claims.get('cognito:username')
        
        print(f"User ID (sub): {user_id}")
        print(f"User Email: {user_email}")
        print(f"Username claim: {username_claim}")
        print(f"All claims: {user_claims}")
        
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
        
        user_pool_id = os.environ.get('USER_POOL_ID')
        if not user_pool_id:
            # Fallback: extract from JWT issuer claim
            iss = user_claims.get('iss', '')
            if iss:
                # Extract user pool ID from issuer (e.g., "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_RxrYX0DYu")
                user_pool_id = iss.split('/')[-1]
            else:
                return {
                    'statusCode': 500,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'error': 'Unable to determine user pool ID'
                    })
                }
        
        print(f"Using user pool ID: {user_pool_id}")
        
        username = get_user_name_from_cognito(user_id, user_email, username_claim, user_pool_id)
        print(f"Generated username: {username}")
        
        required_fields = ['bikeId', 'review']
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
        review_text = body['review']
        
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
        
        try:
            sentiment_response = comprehend.detect_sentiment(
                Text=review_text,
                LanguageCode='en'
            )
            sentiment = sentiment_response['Sentiment']
            sentiment_score = convert_floats_to_decimal(sentiment_response['SentimentScore'])
            print(f"Detected sentiment: {sentiment} with scores: {sentiment_score}")
        except Exception as comprehend_error:
            print(f"Comprehend error: {str(comprehend_error)}")
            sentiment = 'NEUTRAL'
            sentiment_score = {}
        
        review_id = str(uuid.uuid4())
        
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
            }, cls=DecimalEncoder)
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
