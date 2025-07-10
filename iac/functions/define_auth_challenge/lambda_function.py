def lambda_handler(event, context):
    print("DefineAuthChallenge invoked")
    session = event['request'].get('session', [])
    session_length = len(session)
    print(f"Session exists with {session_length} entries.")

    if session and session[-1].get('challengeResult'):
        if session_length >= 2:
            print("Both challenges passed. Issuing tokens.")
            event['response']['issueTokens'] = True
            event['response']['failAuthentication'] = False
        else:
            print("Previous challenge passed. Issuing next CUSTOM_CHALLENGE.")
            event['response']['challengeName'] = 'CUSTOM_CHALLENGE'
            event['response']['issueTokens'] = False
            event['response']['failAuthentication'] = False

    elif session_length >= 2:
        print("Maximum allowed challenges reached with failure. Failing authentication.")
        event['response']['issueTokens'] = False
        event['response']['failAuthentication'] = True

    else:
        print("Issuing first CUSTOM_CHALLENGE.")
        event['response']['challengeName'] = 'CUSTOM_CHALLENGE'
        event['response']['issueTokens'] = False
        event['response']['failAuthentication'] = False

    print("Returning event:", event)
    return event