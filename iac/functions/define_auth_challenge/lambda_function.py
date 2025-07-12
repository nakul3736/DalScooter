import os

def lambda_handler(event, context):
    print("DefineAuthChallenge invoked")
    print(f"Event: {event}")
    
    session = event['request'].get('session', [])
    session_length = len(session)
    
    print(f"Session length: {session_length}")
    print(f"Session array: {session}")
    
    # Session progression:
    # Length 0: Initial call - start with SRP_A (handled by Cognito automatically)
    # Length 1: SRP_A completed - respond with PASSWORD_VERIFIER
    # Length 2: PASSWORD_VERIFIER completed - respond with CUSTOM_CHALLENGE (security question)
    # Length 3: First CUSTOM_CHALLENGE completed - respond with CUSTOM_CHALLENGE (Caesar cipher)
    # Length 4+: Second CUSTOM_CHALLENGE completed - issue tokens
    
    if session_length == 1 and session[0]['challengeName']=='SRP_A':
        # SRP_A challenge completed, move to PASSWORD_VERIFIER
        print("SRP_A completed - responding with PASSWORD_VERIFIER")
        event['response']['challengeName'] = 'PASSWORD_VERIFIER'
        event['response']['issueTokens'] = False
        event['response']['failAuthentication'] = False
        
    elif session_length == 2 and session[1]['challengeName']=='PASSWORD_VERIFIER':
        # PASSWORD_VERIFIER completed, start custom challenges
        print("PASSWORD_VERIFIER completed - starting CUSTOM_CHALLENGE (security question)")
        event['response']['challengeName'] = 'CUSTOM_CHALLENGE'
        event['response']['issueTokens'] = False
        event['response']['failAuthentication'] = False
        
    elif session_length == 3 and session[2]['challengeName']=='CUSTOM_CHALLENGE':
        # First CUSTOM_CHALLENGE (security question) completed
        # Check if it was successful before proceeding
        if session[-1].get('challengeResult'):
            print("Security question passed - starting CUSTOM_CHALLENGE (Caesar cipher)")
            event['response']['challengeName'] = 'CUSTOM_CHALLENGE'
            event['response']['issueTokens'] = False
            event['response']['failAuthentication'] = False
        else:
            print("Security question failed - failing authentication")
            event['response']['issueTokens'] = False
            event['response']['failAuthentication'] = True
            
    elif session_length >= 4:
        # Second CUSTOM_CHALLENGE (Caesar cipher) completed
        # Check if it was successful
        if session[-1].get('challengeResult'):
            print("Caesar cipher passed - issuing tokens")
            event['response']['issueTokens'] = True
            event['response']['failAuthentication'] = False
        else:
            print("Caesar cipher failed - failing authentication")
            event['response']['issueTokens'] = False
            event['response']['failAuthentication'] = True
    
    else:
        # Should not reach here, but handle gracefully
        print("Unexpected session state - failing authentication")
        event['response']['issueTokens'] = False
        event['response']['failAuthentication'] = True
    
    print("Returning event:", event)
    return event