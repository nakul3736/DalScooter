import boto3

dynamodb = boto3.client('dynamodb')

def lambda_handler(event, context):
    print("Post Confirmation triggered")
    print(f"Incoming event: {event}")

    user_attributes = event['request']['userAttributes']
    user_id = user_attributes.get('sub', 'unknown')  # ✅ get Cognito user ID (sub)
    email = user_attributes.get('email', 'unknown')
    security_question = user_attributes.get('custom:security_question', 'default question')
    security_answer = user_attributes.get('custom:security_answer', 'default answer')

    print(f"Retrieved: user_id={user_id}, email={email}, question={security_question}, answer={security_answer}")

    try:
        response = dynamodb.put_item(
            TableName='dalscooter-user-security',
            Item={
                'user_id': {'S': user_id},
                'email': {'S': email},
                'security_question': {'S': security_question},
                'security_answer': {'S': security_answer}
            }
        )
        print("Successfully stored in DynamoDB:", response)

    except Exception as e:
        print("Error storing to DynamoDB:", e)

    return event