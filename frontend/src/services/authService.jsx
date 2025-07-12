/**
 * Authentication Service
 * Handles all authentication-related API calls and AWS Cognito integration using Amplify
 */

import { Amplify } from 'aws-amplify';
import { signUp, signIn, confirmSignUp, resendSignUpCode, signOut, getCurrentUser, fetchAuthSession, confirmSignIn } from 'aws-amplify/auth';

// Amplify configuration will be set in index.js or App.js
// This service assumes Amplify is already configured

/**
 * Register user with custom security question and user type
 * @param {object} userData - User registration data
 * @returns {Promise<object>} - Registration response
 */
export const registerUser = async (userData) => {
  try {
    const { firstName, lastName, email, password, userType, securityQuestion, securityAnswer } = userData

    const signUpResult = await signUp({
      username: email,
      password: password,
      options: {
        userAttributes: {
          email: email,
          given_name: firstName,
          family_name: lastName,
          'custom:user_type': userType,
          'custom:security_question': securityQuestion,
          'custom:security_answer': securityAnswer.toLowerCase().trim()
        }
      }
    });

    return {
      success: true,
      userId: signUpResult.userId,
      nextStep: signUpResult.nextStep,
      isSignUpComplete: signUpResult.isSignUpComplete,
      message: 'Registration successful! Please check your email for verification code.'
    };
  } catch (error) {
    console.error('Registration error:', error);
    let errorMessage = 'Registration failed. Please try again.';
    
    if (error.name === 'UsernameExistsException') {
      errorMessage = 'An account with this email already exists.';
    } else if (error.name === 'InvalidPasswordException') {
      errorMessage = 'Password does not meet requirements.';
    } else if (error.name === 'InvalidParameterException') {
      errorMessage = 'Invalid input parameters.';
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Confirm user registration with verification code
 * @param {string} email - User email
 * @param {string} confirmationCode - Verification code from email
 * @returns {Promise<object>} - Confirmation response
 */
export const confirmUserRegistration = async (email, confirmationCode) => {
  try {
    const result = await confirmSignUp({
      username: email,
      confirmationCode: confirmationCode
    });

    return {
      success: true,
      isSignUpComplete: result.isSignUpComplete,
      nextStep: result.nextStep,
      message: 'Email verified successfully! You can now sign in.'
    };
  } catch (error) {
    console.error('Email verification error:', error);
    let errorMessage = 'Verification failed. Please try again.';
    
    if (error.name === 'CodeMismatchException') {
      errorMessage = 'Invalid verification code.';
    } else if (error.name === 'ExpiredCodeException') {
      errorMessage = 'Verification code has expired.';
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Resend verification code
 * @param {string} email - User email
 * @returns {Promise<object>} - Resend response
 */
export const resendVerificationCode = async (email) => {
  try {
    const result = await resendSignUpCode({
      username: email
    });

    return {
      success: true,
      destination: result.destination,
      message: 'Verification code sent to your email.'
    };
  } catch (error) {
    console.error('Resend verification error:', error);
    throw new Error('Failed to resend verification code.');
  }
};

/**
 * Authenticate user with username and password (1st factor)
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<object>} - Authentication response
 */
export const authenticateUser = async (email, password) => {
  try {
    
    // For CUSTOM_WITHOUT_SRP flow, we initiate with username and password
    // The custom auth flow will handle the additional challenges
    const signInResult = await signIn({
      username: email,
      password,
      options: {
        authFlowType: 'CUSTOM_WITH_SRP'
      }
    });
    
    if (signInResult.isSignedIn) {
      // User is fully signed in (shouldn't happen with custom auth)
      const user = await getCurrentUser();
      return {
        success: true,
        isSignedIn: true,
        user: user,
        message: 'Sign in successful'
      };
    } else if (signInResult.nextStep) {
      // Custom auth challenge expected      
      return {
        success: true,
        isSignedIn: false,
        nextStep: signInResult.nextStep,
        challengeName: signInResult.nextStep.challengeName,
        session: signInResult.nextStep.additionalInfo?.session,
        password: password, // Store password for the challenges
        message: 'Proceed to authentication challenges'
      };
    }

    throw new Error('Unexpected sign in result');
  } catch (error) {
    console.error('Authentication error:', error);
    console.error('Error details:', error.name, error.message);
    
    let errorMessage = 'Authentication failed';
    
    if (error.name === 'UserNotConfirmedException') {
      errorMessage = 'Please verify your email before signing in.';
    } else if (error.name === 'UserNotFoundException') {
      errorMessage = 'No account found with this email.';
    } else if (error.name === 'NotAuthorizedException') {
      errorMessage = 'Incorrect email or password.';
    } else if (error.name === 'InvalidParameterException') {
      errorMessage = 'Invalid authentication parameters.';
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Handle custom auth challenge (security question)
 * @param {string} answer - Security question answer
 * @returns {Promise<object>} - Challenge response
 */
export const respondToSecurityChallenge = async (answer) => {
  try {
    const challengeResponse = await confirmSignIn({
      challengeResponse: answer.toLowerCase().trim()
    });

    if (challengeResponse.isSignedIn) {
      // Security question passed, user is signed in
      const user = await getCurrentUser();
      return {
        success: true,
        isSignedIn: true,
        user: user,
        message: 'Authentication successful'
      };
    } else if (challengeResponse.nextStep) {
      // Move to next challenge (Caesar cipher)
      return {
        success: true,
        isSignedIn: false,
        nextStep: challengeResponse.nextStep,
        challengeName: challengeResponse.nextStep.challengeName,
        challengeParameters: challengeResponse.nextStep.additionalInfo,
        message: 'Proceed to Caesar cipher challenge'
      };
    }

    throw new Error('Unexpected challenge response');
  } catch (error) {
    console.error('Security challenge error:', error);
    let errorMessage = 'Incorrect answer. Please try again.';
    
    if (error.name === 'NotAuthorizedException') {
      errorMessage = 'Incorrect security answer.';
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Handle Caesar cipher challenge (3rd factor)
 * @param {string} decodedAnswer - User's decoded answer
 * @returns {Promise<object>} - Final authentication response
 */
export const respondToCaesarChallenge = async (decodedAnswer) => {
  try {
    const challengeResponse = await confirmSignIn({
      challengeResponse: decodedAnswer.trim()
    });

    if (challengeResponse.isSignedIn) {
      // All challenges passed, user is fully authenticated
      const user = await getCurrentUser();
      const session = await fetchAuthSession();
      
      return {
        success: true,
        isSignedIn: true,
        user: user,
        tokens: session.tokens,
        message: 'Authentication successful'
      };
    }

    throw new Error('Caesar cipher challenge failed');
  } catch (error) {
    console.error('Caesar challenge error:', error);
    let errorMessage = 'Incorrect decoding. Please try again.';
    
    if (error.name === 'NotAuthorizedException') {
      errorMessage = 'Incorrect Caesar cipher solution.';
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Get current authenticated user
 * @returns {Promise<object>} - Current user
 */
export const getCurrentAuthenticatedUser = async () => {
  try {
    const user = await getCurrentUser();
    const session = await fetchAuthSession();
    
    return {
      user: user,
      isAuthenticated: true,
      tokens: session.tokens
    };
  } catch (error) {
    console.error('Get current user error:', error);
    return {
      user: null,
      isAuthenticated: false,
      tokens: null
    };
  }
};

/**
 * Log out user
 * @returns {Promise<void>}
 */
export const logoutUser = async () => {
  try {
    await signOut();
    // Clear any local storage
    localStorage.removeItem('dalscooter_user');
    return { success: true, message: 'Logged out successfully' };
  } catch (error) {
    console.error('Logout error:', error);
    // Still clear local storage even if API call fails
    localStorage.removeItem('dalscooter_user');
    throw new Error('Logout failed');
  }
};

/**
 * Check if user is authenticated
 * @returns {Promise<boolean>} - Authentication status
 */
export const isAuthenticated = async () => {
  try {
    await getCurrentUser();
    return true;
  } catch (error) {
    return false;
  }
};

/**
 * Store user data in local storage
 * @param {object} userData - User data to store
 */
export const storeUserData = (userData) => {
  try {
    localStorage.setItem('dalscooter_user', JSON.stringify(userData));
  } catch (error) {
    console.error('Error storing user data:', error);
  }
};

/**
 * Get stored user data from local storage
 * @returns {object|null} - Stored user data
 */
export const getStoredUserData = () => {
  try {
    const userData = localStorage.getItem('dalscooter_user');
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('Error getting stored user data:', error);
    return null;
  }
};

/**
 * Clear stored user data
 */
export const clearStoredUserData = () => {
  try {
    localStorage.removeItem('dalscooter_user');
  } catch (error) {
    console.error('Error clearing stored user data:', error);
  }
};

