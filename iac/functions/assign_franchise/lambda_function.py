import os
import json
import boto3
import random
from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource('dynamodb')
cognito = boto3.client('cognito-idp')

def lambda_handler(event, context):
    table_name = os.environ['CONVERSATION_TABLE_NAME']
    user_pool_id = os.environ['USER_POOL_ID']
    table = dynamodb.Table(table_name)

    # Fetch all Cognito users
    franchise_users = []
    pagination_token = None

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

    if not franchise_users:
        raise Exception('No franchise operators found')

    for record in event['Records']:
        body = json.loads(record['body'])
        user_id = body['userId']
        booking_ref = body['bookingRef']
        message = body['message']

        # Pick a random franchise operator
        franchise = random.choice(franchise_users)
        franchise_id = next(attr['Value'] for attr in franchise['Attributes'] if attr['Name'] == 'sub')

        conversation_id = f"conv-{user_id[:8]}-{booking_ref}"

        table.put_item(Item={
            'conversationId': conversation_id,
            'userId': user_id,
            'franchiseId': franchise_id,
            'bookingRef': booking_ref,
            'status': 'open',
            'createdAt': context.aws_request_id
        })

    return {'statusCode': 200, 'body': 'Conversation assigned'}
