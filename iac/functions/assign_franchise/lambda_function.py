import os
import json
import boto3
import random
import uuid
from datetime import datetime
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
cognito = boto3.client('cognito-idp')

def lambda_handler(event, context):
    try:
        table_name = os.environ['CONVERSATION_TABLE_NAME']
        user_pool_id = os.environ['USER_POOL_ID']
        table = dynamodb.Table(table_name)

        # Fetch all Cognito users
        franchise_users = []
        pagination_token = None

        try:
            while True:
                if pagination_token:
                    response = cognito.list_users(
                        UserPoolId=user_pool_id,
                        PaginationToken=pagination_token
                    )
                else:
                    response = cognito.list_users(
                        UserPoolId=user_pool_id
                    )

                users = response['Users']
                for user in users:
                    attributes = {attr['Name']: attr['Value'] for attr in user.get('Attributes', [])}
                    if attributes.get('custom:user_type') == 'franchise':
                        franchise_users.append(user)

                pagination_token = response.get('PaginationToken')
                if not pagination_token:
                    break
        except ClientError as e:
            print(f"Error fetching Cognito users: {str(e)}")
            raise Exception(f'Failed to fetch franchise operators: {str(e)}')

        if not franchise_users:
            raise Exception('No franchise operators found')

        assigned_conversations = []
        
        for record in event['Records']:
            try:
                body = json.loads(record['body'])
                
                # Validate required fields
                required_fields = ['userId', 'bookingRef', 'message']
                for field in required_fields:
                    if field not in body:
                        print(f"Missing required field: {field}")
                        continue
                
                user_id = body['userId']
                booking_ref = body['bookingRef']
                message = body['message']

                # Pick a random franchise operator
                franchise = random.choice(franchise_users)
                franchise_id = next((attr['Value'] for attr in franchise['Attributes'] if attr['Name'] == 'sub'), None)
                
                if not franchise_id:
                    print(f"Could not find sub attribute for franchise user")
                    continue

                # Generate unique conversation ID
                conversation_id = f"conv-{str(uuid.uuid4())}"

                # Store conversation
                table.put_item(Item={
                    'conversationId': conversation_id,
                    'userId': user_id,
                    'franchiseId': franchise_id,
                    'bookingRef': booking_ref,
                    'status': 'open',
                    'createdAt': datetime.utcnow().isoformat()
                })
                
                assigned_conversations.append({
                    'conversationId': conversation_id,
                    'userId': user_id,
                    'franchiseId': franchise_id,
                    'bookingRef': booking_ref
                })
                
                print(f"Assigned conversation {conversation_id} to franchise {franchise_id}")
                
            except json.JSONDecodeError as e:
                print(f"Error parsing SQS message: {str(e)}")
                continue
            except Exception as e:
                print(f"Error processing record: {str(e)}")
                continue

        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': f'Successfully assigned {len(assigned_conversations)} conversations',
                'assigned_conversations': assigned_conversations
            })
        }
        
    except ClientError as e:
        print(f"Database error: {str(e)}")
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
        print(f"Internal server error: {str(e)}")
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
