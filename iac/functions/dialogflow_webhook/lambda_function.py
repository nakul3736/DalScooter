import json
import boto3
import os
from botocore.exceptions import ClientError

dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table(os.environ['BOOKING_TABLE'])
sns = boto3.client('sns')

def lambda_handler(event, context):
    """
    DialogFlow CX Webhook Lambda
    Handles ONLY DialogFlow CX webhook requests
    """
    
    print("DialogFlow CX webhook request:", json.dumps(event, indent=2))
    
    # Handle both API Gateway and direct invocation formats
    if 'body' in event:
        # API Gateway format
        body = json.loads(event.get('body', '{}'))
        print("API Gateway format detected")
    else:
        # Direct invocation format
        body = event
        print("Direct invocation format detected")
    
    # Store current text globally for parameter extraction
    global current_text
    current_text = body.get('text', '')

    # Centralized userId extraction
    def extract_user_id(parameters, text):
        import re
        # Try to get from parameters (entity extraction)
        user_id = parameters.get('user_id') or parameters.get('userId')
        if user_id:
            return user_id
        # Fallback: extract from text using regex
        match = re.search(r'([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})', text)
        if match:
            return match.group(1)
        return None

    # Handle DialogFlow CX format only
    if body.get('intentInfo'):
        # DialogFlow CX format
        intent_name = body['intentInfo']['displayName']
        
        # Extract parameters from DialogFlow CX request
        parameters = {}
        
        # Try sessionInfo.parameters first
        if 'sessionInfo' in body and 'parameters' in body['sessionInfo']:
            parameters.update(body['sessionInfo']['parameters'])
        
        # Try intentInfo.parameters if available
        if 'parameters' in body.get('sessionInfo', {}):
            parameters.update(body['sessionInfo']['parameters'])
        
        # Try pageInfo.formInfo.parameterInfo if available
        if 'pageInfo' in body and 'formInfo' in body['pageInfo']:
            form_info = body['pageInfo']['formInfo']
            if 'parameterInfo' in form_info:
                for param_info in form_info['parameterInfo']:
                    if 'displayName' in param_info and 'value' in param_info:
                        parameters[param_info['displayName']] = param_info['value']
        
        tag = body.get('fulfillmentInfo', {}).get('tag', '')
        
        print(f"DialogFlow CX - Intent: {intent_name}, Parameters: {parameters}, Tag: {tag}, Text: {current_text}")
        
        # Extract parameters with fallback
        booking_ref = parameters.get('booking_ref', parameters.get('booking-ref', ''))
        concern = parameters.get('concern', '')
        page = parameters.get('page', '')
        
        # Always extract userId using the new logic
        user_id = extract_user_id(parameters, current_text)
        
        # Create response for CX
        response = handle_intent(intent_name, booking_ref, concern, page, user_id)
        
        # DialogFlow CX response format with session info
        cx_response = {
            'fulfillmentResponse': {
                'messages': [
                    {
                        'text': {
                            'text': [response['fulfillmentText']]
                        }
                    }
                ]
            },
            'sessionInfo': {
                'parameters': parameters
            }
        }
        
        print("Returning CX response:", json.dumps(cx_response, indent=2))
        
        # Return proper API Gateway format if needed
        if 'body' in event:
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent',
                    'Access-Control-Allow-Methods': 'POST,OPTIONS'
                },
                'body': json.dumps(cx_response)
            }
        else:
            return cx_response
        
    else:
        # DialogFlow ES format (backward compatibility)
        intent_name = body['queryResult']['intent']['displayName']
        parameters = body['queryResult']['parameters']
        
        print(f"DialogFlow ES - Intent: {intent_name}, Parameters: {parameters}")
        
        booking_ref = parameters.get('booking_ref', '')
        concern = parameters.get('concern', '')
        page = parameters.get('page', '')
        
        # Always extract userId using the new logic
        user_id = extract_user_id(parameters, current_text)
        
        # Create response for ES
        response = handle_intent(intent_name, booking_ref, concern, page, user_id)
        
        print("Returning ES response:", json.dumps(response, indent=2))
        
        # Return proper API Gateway format if needed
        if 'body' in event:
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent',
                    'Access-Control-Allow-Methods': 'POST,OPTIONS'
                },
                'body': json.dumps(response)
            }
        else:
            return response

def handle_intent(intent_name, booking_ref, concern, page, user_id):
    """Handle intent logic for DialogFlow CX webhook"""
    
    print(f"Handling intent: {intent_name} with booking_ref={booking_ref}, concern={concern}, page={page}, user_id={user_id}")
    
    if intent_name == 'GetBikeAccessCodeIntent':
        # Extract booking reference from the text if not in parameters
        if not booking_ref:
            # Try to extract from text using UUID regex
            import re
            text = globals().get('current_text', '')
            match = re.search(r'([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})', text)
            if match:
                booking_ref = match.group(1)

        if not booking_ref:
            return {'fulfillmentText': 'Please provide your booking reference code (UUID format) to get your bike access code. You can find this in your booking confirmation email.'}

        # Extract userId from sessionInfo if available
        # user_id = None # This line is removed as userId is now passed as an argument

        try:
            response = table.get_item(Key={'bookingId': booking_ref})
            if response and 'Item' in response:
                item = response['Item']
                # Check user ownership
                if user_id and item.get('userId') != user_id:
                    return {'fulfillmentText': '❌ You are not authorized to access this booking. Please check your booking reference or log in with the correct account.'}
                # Check booking status
                if item.get('status') != 'active':
                    return {'fulfillmentText': f'❌ Your booking is not active (current status: {item.get("status")}). You can only get access codes for active bookings.'}
                # Check access code and expiry
                access_code = item.get('accessCode')
                expires_at = item.get('accessCodeExpiresAt')
                from datetime import datetime, timezone
                if not access_code or not expires_at:
                    return {'fulfillmentText': '❌ No access code is available for this booking yet. Please wait for approval or contact support.'}
                now = datetime.now(timezone.utc)
                expires_dt = datetime.fromisoformat(expires_at.replace('Z', '+00:00'))
                if now > expires_dt:
                    return {'fulfillmentText': '❌ Your access code has expired. Please make a new booking or contact support.'}
                return {
                    'fulfillmentText': f'🔐 Your bike access code for booking {booking_ref} is: **{access_code}**\n\n⏰ Valid until: {expires_at}\n\nTo unlock your bike, enter this code on the bike\'s keypad. Have a great ride! 🚲'
                }
            else:
                return {'fulfillmentText': f'❌ Sorry, I couldn\'t find a booking with reference {booking_ref}. Please double-check your booking reference or contact support if you need assistance.'}
        except Exception as e:
            print(f"Error retrieving booking: {e}")
            return {'fulfillmentText': '⚠️ I\'m having trouble accessing your booking information right now. Please try again in a moment or contact our support team for immediate assistance.'}

    elif intent_name == 'FranchiseBikeDetailsIntent':
        # Extract booking reference from the text if not in parameters
        if not booking_ref:
            import re
            text = globals().get('current_text', '')
            match = re.search(r'([A-Z]{3}[0-9]{3})', text)
            if match:
                booking_ref = match.group(1)
        
        if not booking_ref:
            return {'fulfillmentText': 'Please provide the booking reference code (format: ABC123) to get bike operational details.'}
        
        try:
            # Try different table key formats
            response = None
            
            # Try with booking_ref as key
            try:
                response = table.get_item(Key={'booking_ref': booking_ref})
            except:
                # Try with bookingId as key
                try:
                    response = table.get_item(Key={'bookingId': booking_ref})
                except:
                    pass
            
            if response and 'Item' in response:
                item = response['Item']
                bike_number = item.get('bike_number', item.get('bikeId', 'N/A'))
                duration = item.get('duration', item.get('bookingDuration', 'N/A'))
                start_time = item.get('start_time', item.get('startTime', 'N/A'))
                customer_id = item.get('user_id', item.get('userId', 'N/A'))
                
                return {
                    'fulfillmentText': f'🏢 **Booking Details for {booking_ref}:**\n\n🚲 Bike Number: {bike_number}\n⏰ Duration: {duration} hours\n📅 Start Time: {start_time}\n👤 Customer ID: {customer_id}\n\nAll operational details retrieved successfully.'
                }
            else:
                return {'fulfillmentText': f'❌ No booking found with reference {booking_ref}. Please verify the booking reference or check if the booking has been cancelled.'}
        except Exception as e:
            print(f"Error retrieving booking: {e}")
            return {'fulfillmentText': '⚠️ I\'m having trouble accessing the booking information right now. Please try again in a moment or contact the system administrator.'}

    elif intent_name == 'CustomerSupportIntent':
        # Extract concern from text if not in parameters
        if not concern:
            text = globals().get('current_text', '').lower()
            if 'bike' in text:
                concern = 'bike_issue'
            elif 'payment' in text:
                concern = 'payment_issue'
            elif 'booking' in text:
                concern = 'booking_issue'
            else:
                concern = 'general_help'
        if not concern:
            return {'fulfillmentText': 'Please let me know what you need help with, and I\'ll connect you with our support team right away.'}
        # Require booking reference
        if not booking_ref:
            return {'fulfillmentText': 'Please provide your booking reference code (UUID format) so we can assist you with your concern. You can find this in your booking confirmation email.'}
        # Check booking exists, is owned by user, and is active
        try:
            response = table.get_item(Key={'bookingId': booking_ref})
            if not response or 'Item' not in response:
                return {'fulfillmentText': f'❌ No booking found with reference {booking_ref}. Please double-check your booking reference or contact support if you need assistance.'}
            item = response['Item']
            if user_id and item.get('userId') != user_id:
                return {'fulfillmentText': '❌ You are not authorized to submit a concern for this booking. Please check your booking reference or log in with the correct account.'}
            if item.get('status') != 'active':
                return {'fulfillmentText': f'❌ Your booking is not active (current status: {item.get("status")}). You can only submit concerns for active bookings.'}
            # Send message to SQS queue for franchise assignment
            sqs_url = os.environ.get('INCOMING_MESSAGES_QUEUE_URL')
            if not sqs_url:
                raise Exception('SQS queue URL not configured')
            sqs = boto3.client('sqs')
            sqs.send_message(
                QueueUrl=sqs_url,
                MessageBody=json.dumps({
                    'userId': user_id,
                    'bookingRef': booking_ref,
                    'message': current_text,
                    'concern': concern
                })
            )
            response_text = '✅ Your concern has been submitted to our support team. A franchise operator will be assigned to assist you shortly.'
            return {
                'fulfillmentText': f'{response_text}\n\n📞 For immediate assistance, you can also call us at +1 (555) 123-4567 or email support@dalscooter.com'
            }
        except Exception as e:
            print(f"Error processing support request: {e}")
            return {'fulfillmentText': '📝 I\'ve noted your concern and our support team will be in touch. You can also contact us directly at support@dalscooter.com or call +1 (555) 123-4567 for immediate assistance.'}

    elif intent_name == 'NavigationIntent':
        # Extract navigation request from text
        text = globals().get('current_text', '').lower()
        
        if 'register' in text or 'sign up' in text:
            return {
                'fulfillmentText': '👤 **Getting Started with DALScooter:**\n\n1. Click the "Sign Up" button on our homepage\n2. Fill in your personal information\n3. Complete our secure multi-factor authentication\n4. Verify your email address\n\nOnce registered, you can book bikes, access your account, and enjoy all our features! 🚀'
            }
        elif 'login' in text or 'log in' in text:
            return {
                'fulfillmentText': '🔐 **Signing In:**\n\n1. Click the "Login" button on our homepage\n2. Enter your email and password\n3. Complete the security verification\n\nNeed help with your account? Contact our support team!'
            }
        elif 'bike' in text or 'catalog' in text:
            return {
                'fulfillmentText': '🚲 **Browse Our Bikes:**\n\nYou can view all available bikes in our catalog section. We offer:\n\n• Gyroscooters - $15/hour\n• eBikes - $12/hour\n• Segways - $20/hour\n\nAll bikes are GPS-tracked and regularly maintained for your safety!'
            }
        elif 'profile' in text:
            return {
                'fulfillmentText': '👤 **Accessing Your Profile:**\n\n1. Log in to your account\n2. Click on your name in the top navigation\n3. Select "Profile" from the dropdown\n\nIn your profile, you can update personal information, view booking history, and manage preferences.'
            }
        elif 'contact' in text:
            return {
                'fulfillmentText': '📞 **Get In Touch:**\n\n• Email: support@dalscooter.com\n• Phone: +1 (555) 123-4567\n• Live Chat: Available 24/7\n• Address: 123 Innovation Drive, Halifax, NS\n\nWe\'re here to help anytime!'
            }
        else:
            return {
                'fulfillmentText': '🗺️ **Navigation Help:**\n\nI can help you find your way around DALScooter! Ask me about:\n\n• How to register or login\n• Browsing our bike catalog\n• Accessing your profile\n• Contact information\n\nWhat would you like to know more about?'
            }

    elif intent_name == 'Default Welcome Intent' or intent_name == 'sys.default_welcome_intent':
        return {
            'fulfillmentText': '👋 Welcome to DALScooter! I\'m your AI assistant.\n\nI can help you with:\n• Site navigation and information\n• Bike access codes\n• Booking assistance\n• Customer support\n\nWhat would you like help with today?'
        }

    else:
        return {
            'fulfillmentText': f'🤖 I received your request about "{intent_name}" but I\'m not sure how to help with that yet. \n\nI can assist you with:\n• Site navigation\n• Bike access codes\n• Booking information\n• Customer support\n\nWhat would you like help with?'
        }