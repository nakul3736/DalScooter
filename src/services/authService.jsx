/**
 * Authentication Service
 * Handles all authentication-related API calls and AWS Cognito integration
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Mock AWS Cognito configuration
const COGNITO_CONFIG = {
  region: 'us-east-1',
  userPoolId: 'us-east-1_XXXXXXXX',
  userPoolWebClientId: 'xxxxxxxxxxxxxxxxxxxxxxxxxx'
};

/**
 * Simulate AWS Cognito user registration
 * @param {object} userData - User registration data
 * @returns {Promise<object>} - Registration response
 */
export const registerUser = async (userData) => {
  try {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock registration logic
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
        phone: userData.phone,
        password: userData.password,
        userType: userData.userType,
        securityQuestion: userData.securityQuestion,
        securityAnswer: userData.securityAnswer
      })
    });

    if (!response.ok) {
      throw new Error('Registration failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Registration error:', error);
    throw new Error('Registration failed. Please try again.');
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
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      throw new Error('Invalid credentials');
    }

    const data = await response.json();
    
    return {
      userId: data.userId,
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      userType: data.userType,
      requiresMFA: true,
      tempToken: data.tempToken,
      securityQuestion: data.securityQuestion
    };
  } catch (error) {
    console.error('Authentication error:', error);
    throw new Error('Invalid email or password');
  }
};

/**
 * Validate security question answer (2nd factor)
 * @param {string} tempToken - Temporary authentication token
 * @param {string} answer - Security question answer
 * @returns {Promise<object>} - Validation response
 */
export const validateSecurityAnswer = async (tempToken, answer) => {
  try {
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const response = await fetch(`${API_BASE_URL}/auth/validate-security`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tempToken}`
      },
      body: JSON.stringify({ answer })
    });

    if (!response.ok) {
      throw new Error('Incorrect security answer');
    }

    return await response.json();
  } catch (error) {
    console.error('Security validation error:', error);
    throw new Error('Incorrect answer. Please try again.');
  }
};

/**
 * Validate Caesar cipher challenge (3rd factor)
 * @param {string} tempToken - Temporary authentication token
 * @param {string} decodedAnswer - User's decoded answer
 * @param {string} challengeId - Challenge identifier
 * @returns {Promise<object>} - Final authentication response
 */
export const validateCaesarChallenge = async (tempToken, decodedAnswer, challengeId) => {
  try {
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const response = await fetch(`${API_BASE_URL}/auth/validate-caesar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tempToken}`
      },
      body: JSON.stringify({ 
        decodedAnswer, 
        challengeId 
      })
    });

    if (!response.ok) {
      throw new Error('Incorrect Caesar cipher solution');
    }

    const data = await response.json();
    
    return {
      userId: data.userId,
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      userType: data.userType,
      token: data.token, // Final JWT token
      refreshToken: data.refreshToken,
      isAuthenticated: true,
      mfaCompleted: true
    };
  } catch (error) {
    console.error('Caesar validation error:', error);
    throw new Error('Incorrect decoding. Please try again.');
  }
};

/**
 * Refresh authentication token
 * @param {string} refreshToken - Refresh token
 * @returns {Promise<object>} - New token response
 */
export const refreshAuthToken = async (refreshToken) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken })
    });

    if (!response.ok) {
      throw new Error('Token refresh failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Token refresh error:', error);
    throw new Error('Session expired. Please log in again.');
  }
};

/**
 * Log out user and invalidate tokens
 * @param {string} token - User's JWT token
 * @returns {Promise<void>}
 */
export const logoutUser = async (token) => {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    // Clear local storage
    localStorage.removeItem('dalscooter_token');
    localStorage.removeItem('dalscooter_user');
    localStorage.removeItem('dalscooter_refresh_token');
  } catch (error) {
    console.error('Logout error:', error);
    // Still clear local storage even if API call fails
    localStorage.removeItem('dalscooter_token');
    localStorage.removeItem('dalscooter_user');
    localStorage.removeItem('dalscooter_refresh_token');
  }
};

/**
 * Validate JWT token
 * @param {string} token - JWT token to validate
 * @returns {Promise<boolean>} - Token validity
 */
export const validateToken = async (token) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/validate-token`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    return response.ok;
  } catch (error) {
    console.error('Token validation error:', error);
    return false;
  }
};

/**
 * Request password reset
 * @param {string} email - User email
 * @returns {Promise<object>} - Reset request response
 */
export const requestPasswordReset = async (email) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email })
    });

    if (!response.ok) {
      throw new Error('Password reset request failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Password reset error:', error);
    throw new Error('Failed to send password reset email');
  }
};

/**
 * Reset password with token
 * @param {string} token - Reset token
 * @param {string} newPassword - New password
 * @returns {Promise<object>} - Reset confirmation
 */
export const resetPassword = async (token, newPassword) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token, newPassword })
    });

    if (!response.ok) {
      throw new Error('Password reset failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Password reset error:', error);
    throw new Error('Failed to reset password');
  }
};

/**
 * Change password for authenticated user
 * @param {string} currentPassword - Current password
 * @param {string} newPassword - New password
 * @param {string} token - User's JWT token
 * @returns {Promise<object>} - Change confirmation
 */
export const changePassword = async (currentPassword, newPassword, token) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ currentPassword, newPassword })
    });

    if (!response.ok) {
      throw new Error('Password change failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Password change error:', error);
    throw new Error('Failed to change password');
  }
};

/**
 * Update user profile
 * @param {string} token - User's JWT token
 * @param {object} profileData - Updated profile data
 * @returns {Promise<object>} - Updated user data
 */
export const updateProfile = async (token, profileData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(profileData)
    });

    if (!response.ok) {
      throw new Error('Profile update failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Profile update error:', error);
    throw new Error('Failed to update profile');
  }
};

/**
 * Get user profile
 * @param {string} token - User's JWT token
 * @returns {Promise<object>} - User profile data
 */
export const getUserProfile = async (token) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/profile`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch profile');
    }

    return await response.json();
  } catch (error) {
    console.error('Get profile error:', error);
    throw new Error('Failed to load profile');
  }
};

/**
 * Verify email address
 * @param {string} token - Verification token
 * @returns {Promise<object>} - Verification response
 */
export const verifyEmail = async (token) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token })
    });

    if (!response.ok) {
      throw new Error('Email verification failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Email verification error:', error);
    throw new Error('Failed to verify email');
  }
};

/**
 * Resend verification email
 * @param {string} email - User email
 * @returns {Promise<object>} - Resend confirmation
 */
export const resendVerificationEmail = async (email) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email })
    });

    if (!response.ok) {
      throw new Error('Failed to resend verification email');
    }

    return await response.json();
  } catch (error) {
    console.error('Resend verification error:', error);
    throw new Error('Failed to resend verification email');
  }
};

/**
 * Delete user account
 * @param {string} token - User's JWT token
 * @param {string} password - User's password for confirmation
 * @returns {Promise<object>} - Deletion confirmation
 */
export const deleteAccount = async (token, password) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/delete-account`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ password })
    });

    if (!response.ok) {
      throw new Error('Account deletion failed');
    }

    // Clear local storage
    localStorage.removeItem('dalscooter_token');
    localStorage.removeItem('dalscooter_user');
    localStorage.removeItem('dalscooter_refresh_token');

    return await response.json();
  } catch (error) {
    console.error('Account deletion error:', error);
    throw new Error('Failed to delete account');
  }
};

/**
 * Check if user is authenticated
 * @returns {boolean} - Authentication status
 */
export const isAuthenticated = () => {
  const token = localStorage.getItem('dalscooter_token');
  const user = localStorage.getItem('dalscooter_user');
  return !!(token && user);
};

/**
 * Get current user from localStorage
 * @returns {object|null} - Current user data
 */
export const getCurrentUser = () => {
  try {
    const userData = localStorage.getItem('dalscooter_user');
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('Error parsing user data:', error);
    return null;
  }
};

/**
 * Store authentication data in localStorage
 * @param {object} authData - Authentication data to store
 */
export const storeAuthData = (authData) => {
  try {
    localStorage.setItem('dalscooter_token', authData.token);
    localStorage.setItem('dalscooter_user', JSON.stringify({
      userId: authData.userId,
      email: authData.email,
      firstName: authData.firstName,
      lastName: authData.lastName,
      userType: authData.userType,
      isAuthenticated: true
    }));
    
    if (authData.refreshToken) {
      localStorage.setItem('dalscooter_refresh_token', authData.refreshToken);
    }
  } catch (error) {
    console.error('Error storing auth data:', error);
  }
};

/**
 * Clear authentication data from localStorage
 */
export const clearAuthData = () => {
  try {
    localStorage.removeItem('dalscooter_token');
    localStorage.removeItem('dalscooter_user');
    localStorage.removeItem('dalscooter_refresh_token');
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
};

/**
 * Get stored token
 * @returns {string|null} - JWT token
 */
export const getStoredToken = () => {
  try {
    return localStorage.getItem('dalscooter_token');
  } catch (error) {
    console.error('Error getting stored token:', error);
    return null;
  }
};

/**
 * Check if token is expired
 * @param {string} token - JWT token
 * @returns {boolean} - Whether token is expired
 */
export const isTokenExpired = (token) => {
  try {
    if (!token) return true;
    
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Date.now() / 1000;
    
    return payload.exp < currentTime;
  } catch (error) {
    console.error('Error checking token expiration:', error);
    return true;
  }
};

/**
 * Auto-refresh token if needed
 * @returns {Promise<string|null>} - New token or null
 */
export const autoRefreshToken = async () => {
  try {
    const token = getStoredToken();
    const refreshToken = localStorage.getItem('dalscooter_refresh_token');
    
    if (!token || !refreshToken) return null;
    
    if (isTokenExpired(token)) {
      const newAuthData = await refreshAuthToken(refreshToken);
      storeAuthData(newAuthData);
      return newAuthData.token;
    }
    
    return token;
  } catch (error) {
    console.error('Auto refresh failed:', error);
    clearAuthData();
    return null;
  }
};

// Export Cognito config for direct usage if needed
export { COGNITO_CONFIG };

export default {
  registerUser,
  authenticateUser,
  validateSecurityAnswer,
  validateCaesarChallenge,
  refreshAuthToken,
  logoutUser,
  validateToken,
  requestPasswordReset,
  resetPassword,
  changePassword,
  updateProfile,
  getUserProfile,
  verifyEmail,
  resendVerificationEmail,
  deleteAccount,
  isAuthenticated,
  getCurrentUser,
  storeAuthData,
  clearAuthData,
  getStoredToken,
  isTokenExpired,
  autoRefreshToken,
  COGNITO_CONFIG
};