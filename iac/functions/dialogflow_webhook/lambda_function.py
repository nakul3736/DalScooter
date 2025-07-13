import json
import boto3
import os
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table(os.environ['BOOKING_TABLE'])
sns = boto3.client('sns')

def lambda_handler(event, context):
    intent = event['queryResult']['intent']['displayName']
    parameters = event['queryResult']['parameters']

    if intent == 'GetBikeAccessCodeIntent':
        booking_ref = parameters.get('booking_ref')
        response = table.get_item(Key={'booking_ref': booking_ref})
        item = response.get('Item')
        if item:
            return {
                'fulfillmentText': f'Your bike access code is {item["access_code"]}, valid for {item["duration"]} hours.'
            }
        return {'fulfillmentText': 'Booking not found.'}

    elif intent == 'FranchiseBikeDetailsIntent':
        booking_ref = parameters.get('booking_ref')
        response = table.get_item(Key={'booking_ref': booking_ref})
        item = response.get('Item')
        if item:
            return {
                'fulfillmentText': f'Bike number {item["bike_number"]}, duration {item["duration"]} hours.'
            }
        return {'fulfillmentText': 'Booking not found.'}

    elif intent == 'CustomerSupportIntent':
        concern = parameters.get('concern')
        topic_arn = 'arn:aws:sns:us-east-1:123456789012:FranchiseSupportTopic'  # Replace with your SNS topic ARN
        message = f'Customer concern: {concern}'
        sns.publish(TopicArn=topic_arn, Message=message)
        return {
            'fulfillmentText': f'I’ve forwarded your concern about {concern} to the franchise. They’ll contact you soon.'
        }

    elif intent == 'NavigationIntent':
        return {
            'fulfillmentText': 'To register, click "Sign Up" on the homepage. For other navigation, let me know what you need!'
        }

    return {'fulfillmentText': 'Intent not handled.'}