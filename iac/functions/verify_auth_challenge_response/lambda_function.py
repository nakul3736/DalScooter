import boto3
import json
import os
import hashlib

def hash_answer(answer):
    """Hash the security answer for comparison"""
    return hashlib.sha256(answer.lower().strip().encode()).hexdigest()

def lambda_handler(event, context):
    print("VerifyAuthChallengeResponse invoked")
    print(f"Incoming event: {event}")

    try:
        # Get the user's answer and private challenge parameters
        user_answer = event['request']['challengeAnswer']
        private_params = event['request']['privateChallengeParameters']
        
        print(f"User answer: {user_answer}")
        print(f"Private challenge parameters: {private_params}")

        # Determine challenge type based on what's in privateChallengeParameters
        if 'hashed_answer' in private_params:
            # This is a security question challenge
            print("Detected QuestionAnswerChallenge based on hashed_answer parameter")
            
            expected_hashed_answer = private_params['hashed_answer']
            user_hashed_answer = hash_answer(user_answer)
            
            print(f"Expected hashed answer: {expected_hashed_answer}")
            print(f"User hashed answer: {user_hashed_answer}")
            
            answer_correct = user_hashed_answer == expected_hashed_answer

        elif 'plain_text' in private_params:
            # This is a Caesar cipher challenge
            print("Detected CaesarCipherChallenge based on plain_text parameter")
            
            expected_plain_text = private_params['plain_text']
            print(f"Expected plain text (Caesar cipher): {expected_plain_text}")
            
            answer_correct = user_answer.strip().lower() == expected_plain_text.strip().lower()

        else:
            # Unknown challenge type
            print("Unknown challenge type - no recognized parameters in privateChallengeParameters")
            print(f"Available parameters: {list(private_params.keys())}")
            answer_correct = False

        event['response']['answerCorrect'] = bool(answer_correct)
        print(f"Answer correct? {answer_correct}")

    except Exception as e:
        print(f"Error in VerifyAuthChallengeResponse: {e}")
        event['response']['answerCorrect'] = False

    print(f"Returning event: {event}")
    return event