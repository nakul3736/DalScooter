import json
import boto3
import os
import uuid
from botocore.exceptions import ClientError
from google.cloud import dialogflowcx_v3 as dialogflow
from google.oauth2 import service_account
from google.cloud.dialogflowcx_v3.types import TextInput, QueryInput

dynamodb = boto3.resource('dynamodb')
bookings_table = dynamodb.Table(os.environ.get('BOOKINGS_TABLE', 'Bookings'))

def lambda_handler(event, context):
    """
    Frontend Chatbot API Lambda
    Authenticates users and calls DialogFlow CX using official Google Cloud client
    """
        
    # Handle CORS preflight
    if event.get('httpMethod') == 'OPTIONS':
        return create_response_with_cors({
            'text': '',
            'intent': 'cors_preflight',
            'confidence': 0,
            'suggestions': [],
            'actions': []
        })
    
    try:
        # Parse request body
        if 'body' in event:
            body = json.loads(event['body'])
        else:
            body = event
        
        # Extract request data
        message = body.get('message', '').strip()
        session_id = body.get('sessionId', f'session-{str(uuid.uuid4())}')
        user_context = body.get('userContext', {})
        
        # Extract user information
        user_type = user_context.get('userType', 'guest')
        user_id = user_context.get('userId')
        is_authenticated = user_context.get('isAuthenticated', False)
        user_name = user_context.get('userName')
        
        # Always append userId to the message for Dialogflow entity extraction
        message_with_userid = message
        if user_id:
            message_with_userid = f"{message} [USERID:{user_id}]"
        
        print(f"Processing message: '{message_with_userid}' for user type: {user_type}, session: {session_id}")
        
        if not message:
            return create_response_with_cors({
                'text': 'Please provide a message to get started. I can help you with navigation, registration, pricing, and booking information!',
                'intent': 'empty_message',
                'confidence': 0,
                'suggestions': ['Help', 'How can I register?', 'Pricing', 'Contact Support'],
                'actions': []
            })
        
        # Pre-validate user permissions
        validation_result = validate_user_request(message, user_type)
        if not validation_result['allowed']:
            return create_response_with_cors({
                'text': validation_result['message'],
                'intent': 'access_denied',
                'confidence': 1.0,
                'suggestions': validation_result.get('suggestions', ['Sign In', 'Help']),
                'actions': validation_result.get('actions', [])
            })
        
        # Call DialogFlow CX using Google Cloud client
        dialogflow_response = call_dialogflow_cx_with_client(message_with_userid, session_id, user_context)
        
        # Enhance response with frontend-specific features
        enhanced_response = enhance_response_for_frontend(dialogflow_response, user_type)
        
        return create_response_with_cors(enhanced_response)
        
    except Exception as e:
        print(f"Error processing chatbot request: {e}")
        import traceback
        traceback.print_exc()
        
        return create_response_with_cors({
            'text': '🤖 I apologize, but I encountered an issue. Please try again or contact our support team.',
            'intent': 'error',
            'confidence': 0,
            'suggestions': ['Try again', 'Contact Support'],
            'actions': []
        })

def call_dialogflow_cx_with_client(message, session_id, user_context):
    """Call DialogFlow CX using official Google Cloud client"""
    
    try:
        # Get GCP credentials from Secrets Manager
        secrets_client = boto3.client('secretsmanager')
        secret = secrets_client.get_secret_value(
            SecretId=os.environ.get('SECRETS_MANAGER_ARN')
        )
        credentials_info = json.loads(secret['SecretString'])
        
        print("Retrieved GCP credentials from Secrets Manager")
        
        # Initialize DialogFlow CX client with service account credentials
        credentials = service_account.Credentials.from_service_account_info(credentials_info)
        # session_client = dialogflow.SessionsClient(credentials=credentials)
        
        location = os.environ.get('DIALOGFLOW_LOCATION', 'us-central1')
        client_options = {"api_endpoint": f"{location}-dialogflow.googleapis.com"}
        session_client = dialogflow.SessionsClient(credentials=credentials, client_options=client_options)


        # Get required configuration
        project_id = credentials_info.get('project_id') or os.environ.get('GCP_PROJECT_ID')
        location = os.environ.get('DIALOGFLOW_LOCATION', 'us-central1')
        agent_id = os.environ.get('DIALOGFLOW_AGENT_ID')
        
        if not project_id:
            raise ValueError("Project ID not found in credentials or environment")
        
        if not agent_id:
            raise ValueError("DialogFlow CX Agent ID not configured")
        
        environment_id = os.environ.get('DIALOGFLOW_ENVIRONMENT', 'draft')
        flow_id = os.environ.get('DIALOGFLOW_FLOW_ID', 'chatbot')
        session_path = f"{agent_id}/environments/{environment_id}/sessions/{session_id}"
        # Create session path for DialogFlow CX

        current_page = f"{flow_id}/pages/START_PAGE"
        print(f"DialogFlow CX session path: {session_path}")
        
        # Create text input for DialogFlow CX
        text_input = TextInput(text=message)
        query_input = QueryInput(
            text=text_input,
            language_code='en'  # 👈 language_code goes here
        )
        
        # Add user context as parameters if available
        query_params = None
        if user_context:
            query_params = dialogflow.QueryParameters(
                parameters={
                    'userType': user_context.get('userType', 'guest'),
                    'userId': user_context.get('userId', ''),
                    'isAuthenticated': user_context.get('isAuthenticated', False),
                    'userName': user_context.get('userName', '')
                },
                current_page=current_page
            )
        
        print(f"Sending query to DialogFlow CX: '{message}'")
        
        # Make the DialogFlow CX detect intent request
        request = dialogflow.DetectIntentRequest(
            session=session_path,
            query_input=query_input,
            query_params=query_params
        )
        
        if query_params:
            request.query_params = query_params
        
        response = session_client.detect_intent(request=request)
        
        print(f"DialogFlow CX response received - Intent: {response.query_result.intent.display_name if response.query_result.intent else 'None'}")
        print(f"DialogFlow CX fulfillment messages: {len(response.query_result.response_messages)}")
        
        # Parse the DialogFlow CX response
        return parse_dialogflow_cx_response(response)
        
    except Exception as e:
        print(f"Error calling DialogFlow CX: {e}")
        import traceback
        traceback.print_exc()
        
        # Return intelligent fallback
        return create_fallback_response(message, user_context)

def parse_dialogflow_cx_response(response):
    """Parse DialogFlow CX detect intent response"""
    
    try:
        query_result = response.query_result
        
        # Extract intent information
        intent_name = ""
        confidence = 0.0
        
        if query_result.intent:
            intent_name = query_result.intent.display_name
            confidence = query_result.intent_detection_confidence
        
        # Extract fulfillment text from DialogFlow CX response messages
        response_text = ""
        
        if query_result.response_messages:
            for message in query_result.response_messages:
                if hasattr(message, 'text') and message.text:
                    if message.text.text:
                        response_text = message.text.text[0]
                        break
        
        print(f"Parsed CX response - Intent: {intent_name}, Confidence: {confidence}, Text: {response_text[:100]}...")
        
        return {
            'text': response_text or 'I apologize, but I didn\'t understand that. Could you please rephrase your question?',
            'intent': intent_name or 'no_match',
            'confidence': confidence,
            'suggestions': generate_suggestions_from_intent(intent_name),
            'actions': []
        }
        
    except Exception as e:
        print(f"Error parsing DialogFlow CX response: {e}")
        return {
            'text': 'I encountered an issue processing your request. Please try again.',
            'intent': 'parse_error',
            'confidence': 0,
            'suggestions': ['Try again', 'Contact Support'],
            'actions': []
        }

def create_fallback_response(message, user_context):
    """Create intelligent fallback response when DialogFlow CX is unavailable"""
    
    lower_message = message.lower()
    user_type = user_context.get('userType', 'guest')
    
    # Provide contextual responses based on message content
    if any(word in lower_message for word in ['register', 'sign up', 'account', 'create']):
        return {
            'text': f'I can help you with registration! To create a DALScooter account:\n\n1. Visit our registration page\n2. Fill in your personal information\n3. Verify your email address\n4. Start exploring our bike options!\n\nWould you like me to direct you to the registration page?',
            'intent': 'fallback_registration',
            'confidence': 0.8,
            'suggestions': ['Take me to register', 'Learn more', 'Browse bikes'],
            'actions': [{'type': 'ask_redirect', 'target': '/register', 'message': 'Go to registration'}]
        }
    
    elif any(word in lower_message for word in ['price', 'cost', 'pricing', 'how much', 'fee']):
        return {
            'text': f'Here\'s our current pricing:\n\n🚴 E-Bike: $15/hour\n🛴 Gyroscooter: $12/hour\n🚲 Regular Bike: $8/hour\n\n💰 Special Deals:\n• 4+ hours: 15% discount\n• Full day (8h): 25% discount\n• Weekly rental: 30% discount\n\nAll rentals include helmet and basic insurance. Would you like to see our available bikes?',
            'intent': 'fallback_pricing',
            'confidence': 0.9,
            'suggestions': ['Browse bikes', 'Book now', 'More info'],
            'actions': [{'type': 'ask_redirect', 'target': '/catalog', 'message': 'Show available bikes'}]
        }
    
    elif 'access code' in lower_message and user_type == 'customer':
        return {
            'text': f'I can help you get your bike access code! Please provide your booking reference number (format: ABC123), and I\'ll retrieve your access code and rental details.\n\nYou can also check all your bookings in your account dashboard.',
            'intent': 'fallback_access_code',
            'confidence': 0.9,
            'suggestions': ['Enter booking ref', 'Contact support'],
            'actions': [{'type': 'ask_redirect', 'target': '/profile', 'message': 'View my bookings'}]
        }
    
    elif any(word in lower_message for word in ['hello', 'hi', 'hey', 'help']):
        return {
            'text': f'Hello! Welcome to DALScooter! 🛴\n\nI\'m here to help you with:\n• Account registration and login\n• Bike rental information and pricing\n• Access codes for your bookings (registered users)\n• General questions about our services\n\nWhat would you like to know?',
            'intent': 'fallback_greeting',
            'confidence': 0.8,
            'suggestions': ['Registration help', 'Pricing info', 'Browse bikes', 'Contact support'],
            'actions': []
        }
    
    else:
        return {
            'text': f'I received your message: "{message}"\n\nI can help you with:\n• Account registration and login\n• Bike rental pricing and information\n• Access codes for your bookings (registered users)\n• General questions about DALScooter services\n\nWhat would you like to know more about?',
            'intent': 'fallback_general',
            'confidence': 0.6,
            'suggestions': ['Registration help', 'Pricing info', 'Contact support', 'Browse bikes'],
            'actions': []
        }

def validate_user_request(message, user_type):
    """Pre-validate user request based on user type"""
    
    lower_message = message.lower()
    
    # Guest user restrictions
    if user_type == 'guest':
        if ('access code' in lower_message or 'booking reference' in lower_message or
            'my booking' in lower_message or any(ref in lower_message for ref in ['abc123', 'def456', 'xyz789'])):
            return {
                'allowed': False,
                'message': '🔐 Access codes and booking information are only available to registered customers.\n\n🔑 To access your bookings and bike access codes, please sign in to your account.\n\nDon\'t have an account yet? I can help you get started!',
                'suggestions': ['Help me sign in', 'Create account', 'Browse bikes'],
                'actions': [
                    {'type': 'ask_redirect', 'target': '/login', 'message': 'Sign in to account'},
                    {'type': 'ask_redirect', 'target': '/register', 'message': 'Create new account'}
                ]
            }
        
        if ('bike details' in lower_message or 'operational' in lower_message or 'franchise' in lower_message):
            return {
                'allowed': False,
                'message': '📋 Bike operational details are only available to franchise operators.\n\n🏢 If you\'re a franchise operator, please sign in with your franchise credentials.\n\nFor general information about our bikes and services, I\'m happy to help!',
                'suggestions': ['Franchise sign in', 'General info', 'Pricing', 'Contact support'],
                'actions': [{'type': 'ask_redirect', 'target': '/login', 'message': 'Franchise login'}]
            }
    
    # Customer restrictions  
    elif user_type == 'customer':
        if ('operational' in lower_message or 'bike number' in lower_message or
            ('bike details' in lower_message and 'booking' not in lower_message)):
            return {
                'allowed': False,
                'message': '🏢 Bike operational details are only available to franchise operators.\n\n👤 As a customer, I can help you with:\n• Getting access codes for your bookings\n• Checking your booking status\n• Pricing and service information\n• Customer support\n\nWhat would you like help with?',
                'suggestions': ['My access code', 'Pricing', 'Support'],
                'actions': []
            }
    
    return {'allowed': True}

def enhance_response_for_frontend(dialogflow_response, user_type):
    """Enhance DialogFlow CX response with frontend-specific features"""
    
    response_text = dialogflow_response.get('text', '')
    
    # Add redirect actions based on response content
    if 'register' in response_text.lower():
        if not dialogflow_response.get('actions'):
            dialogflow_response['actions'] = [
                {'type': 'ask_redirect', 'target': '/register', 'message': 'Take me to registration'}
            ]
    
    elif 'sign in' in response_text.lower() or 'login' in response_text.lower():
        if not dialogflow_response.get('actions'):
            dialogflow_response['actions'] = [
                {'type': 'ask_redirect', 'target': '/login', 'message': 'Take me to sign in'}
            ]
    
    elif 'catalog' in response_text.lower() or 'browse' in response_text.lower():
        if not dialogflow_response.get('actions'):
            dialogflow_response['actions'] = [
                {'type': 'ask_redirect', 'target': '/catalog', 'message': 'Show available bikes'}
            ]
    
    # Add user-type specific suggestions if not present
    if not dialogflow_response.get('suggestions'):
        if user_type == 'guest':
            dialogflow_response['suggestions'] = ['Register', 'Browse Bikes', 'Pricing', 'Help']
        elif user_type == 'customer':
            dialogflow_response['suggestions'] = ['Get Access Code', 'Help', 'Support']
        elif user_type == 'franchise':
            dialogflow_response['suggestions'] = ['Bike Details', 'All Bookings', 'Reports', 'Support']
    
    return dialogflow_response

def generate_suggestions_from_intent(intent_name):
    """Generate suggestions based on detected intent"""
    
    intent_suggestions = {
        'NavigationIntent': ['Register Now', 'Browse Bikes', 'Contact Support'],
        'GetBikeAccessCodeIntent': ['Contact Support', 'Help'],
        'CustomerSupportIntent': ['Live Chat', 'Call Support'],
        'FranchiseBikeDetailsIntent': ['All Bookings', 'Support'],
        'Default Welcome Intent': ['Get Started', 'Browse Bikes', 'Help']
    }
    
    return intent_suggestions.get(intent_name, ['Help', 'Contact Support', 'Browse Bikes'])

def create_response_with_cors(response_data):
    """Create standardized API response with CORS headers"""
    
    return {
        'statusCode': 200,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Amz-User-Agent',
            'Access-Control-Allow-Methods': 'POST,OPTIONS'
        },
        'body': json.dumps({
            'text': response_data.get('text', 'I apologize, but I encountered an issue.'),
            'intent': response_data.get('intent', 'unknown'),
            'confidence': response_data.get('confidence', 0),
            'suggestions': response_data.get('suggestions', []),
            'actions': response_data.get('actions', []),
            'sessionId': response_data.get('sessionId', 'session-unknown')
        })
    } 