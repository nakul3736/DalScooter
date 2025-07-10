def lambda_handler(event, context):
    print("VerifyAuthChallengeResponse invoked")
    print(f"Incoming event: {event}")

    try:
        # Retrieve metadata from request.challengeMetadata directly
        metadata = event['request'].get('challengeMetadata')
        print(f"Challenge metadata from request: {metadata}")

        if not metadata:
            # Fallback to event.challengeName mapping (since Cognito stores it here in CUSTOM_CHALLENGE)
            if event['request']['privateChallengeParameters'].get('answer'):
                metadata = 'QuestionAnswerChallenge'
            elif event['request']['privateChallengeParameters'].get('plain_text'):
                metadata = 'CaesarCipherChallenge'

        print(f"Final resolved challenge metadata: {metadata}")

        user_answer = event['request']['challengeAnswer']

        if metadata == 'QuestionAnswerChallenge':
            expected_answer = event['request']['privateChallengeParameters']['answer']
            print(f"Expected answer (security question): {expected_answer}")
            answer_correct = user_answer.strip().lower() == expected_answer.strip().lower()

        elif metadata == 'CaesarCipherChallenge':
            expected_plain_text = event['request']['privateChallengeParameters']['plain_text']
            print(f"Expected plain text (Caesar cipher): {expected_plain_text}")
            answer_correct = user_answer.strip().lower() == expected_plain_text.strip().lower()

        else:
            print("Unknown challenge type, defaulting to fail")
            answer_correct = False

        event['response']['answerCorrect'] = bool(answer_correct)
        print(f"Answer correct? {answer_correct}")

    except Exception as e:
        print(f"Error in VerifyAuthChallengeResponse: {e}")
        event['response']['answerCorrect'] = False

    print(f"Returning event: {event}")
    return event