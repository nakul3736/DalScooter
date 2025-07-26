/**
 * API Service
 * Central service for handling all API calls to the backend
 */

import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'YOUR_API_GATEWAY_URL_HERE';

// Development mode flag
const isDevelopment = process.env.NODE_ENV === 'development';

/**
 * Debug user authentication and token structure
 * @returns {Promise<object>} - Debug information about current user and token
 */
export const debugUserAuth = async () => {
  try {
    console.log('🔍 Starting authentication debug...');
    
    try {
      const { Amplify } = require('aws-amplify');
      const config = Amplify.getConfig();
      console.log('Amplify configuration:', config);
      
      if (!config.Auth?.Cognito?.userPoolId) {
        throw new Error('Amplify Auth not properly configured - missing User Pool ID');
      }
    } catch (configError) {
      console.error('Amplify configuration error:', configError);
      return {
        error: 'Amplify not configured properly',
        isAuthenticated: false,
        hasValidToken: false,
        needsAmplifyConfig: true
      };
    }
    
    let user = null;
    try {
      user = await getCurrentUser();
      console.log('👤 Current user:', user);
    } catch (userError) {
      console.log('No current user:', userError.message);
    }
    
    let session = null;
    try {
      session = await fetchAuthSession();
      console.log(' Session:', session);
    } catch (sessionError) {
      console.log(' No session:', sessionError.message);
      return {
        error: 'No authenticated session found',
        isAuthenticated: false,
        hasValidToken: false,
        user: null
      };
    }
    
    const idToken = session.tokens?.idToken;
    const accessToken = session.tokens?.accessToken;
    
    if (idToken) {
      console.log('ID Token payload:', idToken.payload);
      console.log('User type from token:', idToken.payload['custom:user_type']);
      console.log('Email from token:', idToken.payload.email);
      console.log('Sub (user ID):', idToken.payload.sub);
    }
    
    if (accessToken) {
      console.log('Access Token payload:', accessToken.payload);
    }
    
    return {
      user,
      session,
      idTokenPayload: idToken?.payload,
      accessTokenPayload: accessToken?.payload,
      userType: idToken?.payload['custom:user_type'],
      isAuthenticated: !!user,
      hasValidToken: !!idToken
    };
  } catch (error) {
    console.error('Authentication debug failed:', error);
    return {
      error: error.message,
      isAuthenticated: false,
      hasValidToken: false
    };
  }
};

/**
 * Debug current Amplify configuration
 * @returns {object} - Current configuration values
 */
export const debugAmplifyConfig = () => {
  console.log('🔧 Current Amplify Configuration Debug:');
  console.log('Environment Variables:', {
    REACT_APP_AWS_REGION: process.env.REACT_APP_AWS_REGION,
    REACT_APP_USER_POOL_ID: process.env.REACT_APP_USER_POOL_ID,
    REACT_APP_USER_POOL_WEB_CLIENT_ID: process.env.REACT_APP_USER_POOL_WEB_CLIENT_ID
  });
  
  try {
    const { Amplify } = require('aws-amplify');
    const config = Amplify.getConfig();
    console.log('Current Amplify Config:', config);
    
    return {
      environmentVars: {
        region: process.env.REACT_APP_AWS_REGION,
        userPoolId: process.env.REACT_APP_USER_POOL_ID,
        clientId: process.env.REACT_APP_USER_POOL_WEB_CLIENT_ID
      },
      amplifyConfig: config,
      isConfigured: !!config.Auth?.Cognito?.userPoolId
    };
  } catch (error) {
    console.error('Error getting Amplify config:', error);
    return {
      error: error.message,
      isConfigured: false
    };
  }
};

/**
 * Test API connectivity and authentication
 * @returns {Promise<object>} - Test results
 */
export const testApiConnection = async () => {
  try {
    console.log('Testing API connection...');
    console.log('API Base URL:', API_BASE_URL);
    
    // Test 0: Simple connectivity test
    console.log('Test 0: Testing basic connectivity');
    try {
      const basicResponse = await fetch(`${API_BASE_URL}/bikes`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        mode: 'cors',
      });
      
      console.log('Basic fetch response:', {
        status: basicResponse.status,
        statusText: basicResponse.statusText,
        ok: basicResponse.ok,
        headers: Object.fromEntries([...basicResponse.headers.entries()])
      });
      
      if (basicResponse.ok) {
        const data = await basicResponse.json();
        console.log('Basic connectivity successful:', data);
        return { 
          success: true, 
          message: 'API connection working! No authentication issues detected.',
          data: data 
        };
      } else if (basicResponse.status === 403) {
        console.log('403 Forbidden - This suggests CORS or API Gateway config issue');
        
        // Check if it's a CORS issue by looking at headers
        const corsHeaders = basicResponse.headers.get('access-control-allow-origin');
        console.log('CORS headers:', corsHeaders);
        
        if (!corsHeaders || corsHeaders === 'null') {
          return { 
            success: false, 
            message: 'CORS not configured: API Gateway needs to allow localhost:3000 origin.',
            needsDemo: true 
          };
        }
        
        // If CORS headers exist but still 403, it's likely an auth issue
        return { 
          success: false, 
          message: 'API Gateway configuration issue: Check endpoint permissions and authentication settings.',
          needsDemo: true 
        };
      } else if (basicResponse.status === 200) {
        const data = await basicResponse.json();
        console.log('Basic connectivity successful:', data);
        return { 
          success: true, 
          message: 'API connection working perfectly!',
          data: data 
        };
      } else {
        console.log('Basic connectivity failed:', basicResponse.status, basicResponse.statusText);
        return { 
          success: false, 
          message: `API returned ${basicResponse.status}: ${basicResponse.statusText}`,
          needsDemo: true 
        };
      }
    } catch (error) {
      console.log('Basic connectivity error:', error.message);
      if (error.message.includes('CORS')) {
        return { 
          success: false, 
          message: 'CORS issue detected. API Gateway CORS not configured properly.',
          needsDemo: true 
        };
      }
      if (error.message.includes('Failed to fetch')) {
        return { 
          success: false, 
          message: 'Network error. Check if API Gateway is deployed and accessible.',
          needsDemo: true 
        };
      }
    }
    
    // Test 1: Check authentication status
    console.log('Test 1: Checking authentication status');
    const { getCurrentUser, fetchAuthSession } = require('aws-amplify/auth');
    
    try {
      const user = await getCurrentUser();
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      
      console.log('User authenticated:', {
        username: user.username,
        hasToken: !!token,
        tokenLength: token?.length,
        userAttributes: user.attributes
      });
      
      if (token) {
        console.log('Token details:', {
          tokenStart: token.substring(0, 20) + '...',
          tokenType: 'ID Token'
        });
      }
      
      return { 
        success: false, 
        message: 'User authenticated but API Gateway not accepting tokens. Check User Pool configuration.',
        needsDemo: true 
      };
      
    } catch (authError) {
      console.log('Authentication failed:', authError.message);
      return { 
        success: false, 
        message: 'AWS Amplify not configured properly. Using demo mode.',
        needsDemo: true 
      };
    }
    
  } catch (error) {
    console.error('API test failed:', error);
    return { 
      success: false, 
      message: `API test failed: ${error.message}`,
      needsDemo: true 
    };
  }
};

/**
 * Check authentication status and get valid token
 * @returns {Promise<{token: string|null, user: object|null, isAuthenticated: boolean}>}
 */
const getAuthToken = async () => {
  try {
    
    const user = await getCurrentUser();
    
    const session = await fetchAuthSession({ forceRefresh: false });
    
    if (!session.tokens?.idToken) {
      console.warn('Session exists but no ID token found, trying force refresh...');
      const refreshedSession = await fetchAuthSession({ forceRefresh: true });
      
      if (!refreshedSession.tokens?.idToken) {
        throw new Error('No valid tokens found even after refresh');
      }
      
      return {
        token: refreshedSession.tokens.idToken.toString(),
        user,
        isAuthenticated: true
      };
    }
    
    return {
      token: session.tokens.idToken.toString(),
      user,
      isAuthenticated: true
    };
    
  } catch (error) {
    console.log('Authentication check failed:', error.message);
    return {
      token: null,
      user: null,
      isAuthenticated: false
    };
  }
};

/**
 * HTTP request wrapper with error handling
 * @param {string} url - Request URL
 * @param {object} options - Request options
 * @returns {Promise<object>} - Response data
 */
const apiRequest = async (url, options = {}) => {
  try {
    // Debug API URL configuration
    // if (isDevelopment) {
      console.log('🌐 API URL Debug:', {
        envVar: process.env.REACT_APP_API_URL,
        finalUrl: API_BASE_URL,
        isConfigured: API_BASE_URL !== 'YOUR_API_GATEWAY_URL_HERE' && !!API_BASE_URL
      });
    // }
    
    // Check if API URL is configured properly
    if (API_BASE_URL === 'YOUR_API_GATEWAY_URL_HERE' || !API_BASE_URL) {
      throw new Error('API_NOT_CONFIGURED');
    }
    console.log('Cognito User Pool ID:', process.env.REACT_APP_USER_POOL_ID);
    console.log('Cognito User Pool Client ID:', process.env.REACT_APP_USER_POOL_WEB_CLIENT_ID);
    console.log('API Base URL:', API_BASE_URL);
    
    // Get authentication token using helper function
    const { token, user, isAuthenticated } = await getAuthToken();
    
    if (isAuthenticated && token) {
      console.log('Authentication successful:', {
        username: user?.username,
        tokenLength: token.length,
        tokenPreview: token.substring(0, 50) + '...'
      });
    } else {
      console.warn('Authentication failed or no token available');
    }
    
    const defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    // Always try to include the Authorization header if we have a token
    if (token && !options.skipAuth) {
      defaultHeaders.Authorization = `Bearer ${token}`;
      if (isDevelopment) {
        console.log('Sending request with Authorization header:', `Bearer ${token.substring(0, 20)}...`);
      }
    } else if (!options.skipAuth) {
      console.warn('⚠️ No authentication token available for API request');
      // if (isDevelopment) {
        console.log('🔍 Debugging token issue:', {
          tokenExists: !!token,
          skipAuth: options.skipAuth,
          userExists: !!user
        });
      // }
    }

    // if (isDevelopment) {
      console.log(`🚀 API Request: ${options.method || 'GET'} ${API_BASE_URL}${url}`);
      console.log('📋 Request headers:', defaultHeaders);
    // }

    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    // if (isDevelopment) {
      console.log(`📨 API Response: ${response.status} ${response.statusText}`);
      console.log('📋 Response headers:', Object.fromEntries([...response.headers.entries()]));
    // }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.message || errorData.error || `HTTP ${response.status}: ${response.statusText}`;
      
      if (response.status === 403) {
        console.error('❌ 403 Authorization failed. Detailed diagnosis:');
        console.error('🔍 Possible issues:');
        console.error('1. JWT token is invalid or expired');
        console.error('2. User does not have required permissions (needs "franchise" role for bike creation)');
        console.error('3. API Gateway authorizer configuration issue');
        console.error('4. CORS preflight not allowing Authorization header');
        
        if (token) {
          console.error('🎫 Token present but rejected by API');
          console.error('Token info:', {
            length: token.length,
            starts: token.substring(0, 20),
            authHeader: defaultHeaders.Authorization ? 'Present' : 'Missing'
          });
        } else {
          console.error('🚫 No token available for authorization');
        }
        
        // if (isDevelopment) {
          console.error('🔧 Development mode - additional debugging:', {
            apiUrl: `${API_BASE_URL}${url}`,
            method: options.method || 'GET',
            headers: defaultHeaders,
            skipAuth: options.skipAuth,
            errorData
          });
        // }
      }
      
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    console.error(`API request failed for ${url}:`, error);
    throw error;
  }
};

// =============================================================================
// VEHICLE/SCOOTER SERVICES
// =============================================================================

/**
 * Get all available vehicles
 * @param {object} filters - Filter parameters
 * @returns {Promise<Array>} - List of vehicles
 */
export const getVehicles = async (filters = {}) => {
  const queryParams = new URLSearchParams(filters).toString();
  const url = `/vehicles${queryParams ? `?${queryParams}` : ''}`;
  return await apiRequest(url);
};

/**
 * Get vehicle by ID
 * @param {string} vehicleId - Vehicle ID
 * @returns {Promise<object>} - Vehicle details
 */
export const getVehicleById = async (vehicleId) => {
  return await apiRequest(`/vehicles/${vehicleId}`);
};

/**
 * Check vehicle availability
 * @param {string} vehicleId - Vehicle ID
 * @param {string} startTime - Start time
 * @param {string} endTime - End time
 * @returns {Promise<object>} - Availability status
 */
export const checkVehicleAvailability = async (vehicleId, startTime, endTime) => {
  return await apiRequest('/vehicles/check-availability', {
    method: 'POST',
    body: JSON.stringify({ vehicleId, startTime, endTime })
  });
};

// =============================================================================
// FRANCHISE BIKE MANAGEMENT SERVICES
// =============================================================================

/**
 * Get bikes owned by franchise owner
 * @param {object} filters - Filter parameters
 * @returns {Promise<Array>} - List of franchise bikes
 */
export const getFranchiseBikes = async (filters = {}) => {
  try {
    const queryParams = new URLSearchParams(filters).toString();
    const url = `/bikes${queryParams ? `?${queryParams}` : ''}`;
    
    // In development mode, if API fails, return mock data immediately
    if (isDevelopment) {
      try {
        // Try with auth first, then without auth if it fails
        try {
          return await apiRequest(url);
        } catch (authError) {
          console.log('Auth request failed, trying without auth:', authError.message);
          if (authError.message.includes('403') || authError.message.includes('Authorization')) {
            // Try without auth as fallback
            return await apiRequest(url, { skipAuth: true });
          }
          throw authError;
        }
      } catch (apiError) {
        console.log('🔄 API failed in development, using mock data:', apiError.message);
        
        // Return mock data that matches expected API response format
        return {
          bikes: [],
          message: 'Development mode: Mock data',
          total: 0
        };
      }
    } else {
      // Production mode - try both auth methods but don't fall back to mock
      try {
        return await apiRequest(url);
      } catch (authError) {
        console.log('Auth request failed, trying without auth:', authError.message);
        if (authError.message.includes('403') || authError.message.includes('Authorization')) {
          return await apiRequest(url, { skipAuth: true });
        }
        throw authError;
      }
    }
  } catch (error) {
    console.error('getFranchiseBikes failed:', error);
    throw error;
  }
};

/**
 * Create a new bike
 * @param {object} bikeData - Bike information
 * @returns {Promise<object>} - Created bike details
 */
export const createBike = async (bikeData) => {
  // if (isDevelopment) {
    console.log('🚲 Creating bike with data:', bikeData);
    
    // Debug authentication before making the request
    try {
      const authDebug = await debugUserAuth();
      console.log('🔐 Auth debug for createBike:', authDebug);
      
      if (!authDebug.isAuthenticated) {
        console.warn('⚠️ User not authenticated - API call may fail');
      }
      
      if (authDebug.userType !== 'franchise') {
        console.warn('⚠️ User type is not "franchise":', authDebug.userType, '- Backend requires "franchise" role');
      }
    } catch (debugError) {
      console.error('Debug error:', debugError);
    }
  // }
  console.log('📦 Sending bike creation request to API...');
  return await apiRequest('/bikes', {
    method: 'POST',
    body: JSON.stringify(bikeData)
  });
};

/**
 * Test authorization for bike management operations
 * @returns {Promise<object>} - Authorization test results
 */
export const testBikeAuthorization = async () => {
  try {
    console.log('🔐 Testing bike management authorization...');
    
    // First check Amplify configuration
    console.log('🔧 Environment variables check:', {
      REACT_APP_AWS_REGION: process.env.REACT_APP_AWS_REGION,
      REACT_APP_USER_POOL_ID: process.env.REACT_APP_USER_POOL_ID,
      REACT_APP_USER_POOL_WEB_CLIENT_ID: process.env.REACT_APP_USER_POOL_WEB_CLIENT_ID,
      NODE_ENV: process.env.NODE_ENV
    });
    
    // Get auth info
    const authInfo = await debugUserAuth();
    console.log('Auth info:', authInfo);
    
    if (authInfo.needsAmplifyConfig) {
      return {
        success: false,
        message: 'Amplify configuration error - check User Pool settings',
        canCreateBikes: false,
        error: authInfo.error
      };
    }
    
    if (!authInfo.isAuthenticated) {
      return {
        success: false,
        message: 'User not authenticated - please log in first',
        canCreateBikes: false
      };
    }
    
    if (authInfo.userType !== 'franchise') {
      return {
        success: false,
        message: `User type "${authInfo.userType}" cannot create bikes. Required: "franchise"`,
        canCreateBikes: false,
        userType: authInfo.userType
      };
    }
    
    // Try a test API call to bikes endpoint (GET should work)
    try {
      await apiRequest('/bikes', { method: 'GET' });
      return {
        success: true,
        message: 'Authorization working correctly',
        canCreateBikes: true,
        userType: authInfo.userType
      };
    } catch (apiError) {
      return {
        success: false,
        message: `API authorization failed: ${apiError.message}`,
        canCreateBikes: false,
        userType: authInfo.userType,
        apiError: apiError.message
      };
    }
    
  } catch (error) {
    console.error('Authorization test failed:', error);
    return {
      success: false,
      message: `Authorization test failed: ${error.message}`,
      canCreateBikes: false
    };
  }
};

/**
 * Update existing bike
 * @param {string} bikeId - Bike ID
 * @param {object} bikeData - Updated bike information
 * @returns {Promise<object>} - Updated bike details
 */
export const updateBike = async (bikeId, bikeData) => {
  return await apiRequest(`/bikes/${bikeId}`, {
    method: 'PUT',
    body: JSON.stringify(bikeData)
  });
};

/**
 * Delete a bike
 * @param {string} bikeId - Bike ID
 * @returns {Promise<object>} - Deletion confirmation
 */
export const deleteBike = async (bikeId) => {
  return await apiRequest(`/bikes/${bikeId}`, {
    method: 'DELETE'
  });
};

/**
 * Get bike by ID
 * @param {string} bikeId - Bike ID
 * @returns {Promise<object>} - Bike details
 */
export const getBikeById = async (bikeId) => {
  return await apiRequest(`/bikes/${bikeId}`);
};

// =============================================================================
// BOOKING SERVICES
// =============================================================================

/**
 * Create a new booking
 * @param {object} bookingData - Booking information
 * @returns {Promise<object>} - Booking confirmation
 */
export const createBooking = async (bookingData) => {
  return await apiRequest('/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData)
  });
};

/**
 * Get user bookings
 * @param {string} status - Booking status filter
 * @returns {Promise<Array>} - User's bookings
 */
export const getUserBookings = async (status = null) => {
  const url = `/bookings${status ? `?status=${status}` : ''}`;
  return await apiRequest(url);
};

/**
 * Get booking by reference code
 * @param {string} referenceCode - Booking reference
 * @returns {Promise<object>} - Booking details
 */
export const getBookingByReference = async (referenceCode) => {
  return await apiRequest(`/bookings/reference/${referenceCode}`);
};

/**
 * Cancel booking
 * @param {string} bookingId - Booking ID
 * @returns {Promise<object>} - Cancellation confirmation
 */
export const cancelBooking = async (bookingId) => {
  return await apiRequest(`/bookings/${bookingId}/cancel`, {
    method: 'PUT'
  });
};

/**
 * Get vehicle access code
 * @param {string} bookingId - Booking ID
 * @returns {Promise<object>} - Access code and duration
 */
export const getVehicleAccessCode = async (bookingId) => {
  return await apiRequest(`/bookings/${bookingId}/access-code`);
};

// =============================================================================
// FEEDBACK SERVICES
// =============================================================================

/**
 * Submit feedback for a vehicle
 * @param {object} feedbackData - Feedback information
 * @returns {Promise<object>} - Submission confirmation
 */
export const submitFeedback = async (feedbackData) => {
  return await apiRequest('/feedback', {
    method: 'POST',
    body: JSON.stringify(feedbackData)
  });
};

/**
 * Get feedback for a vehicle
 * @param {string} vehicleId - Vehicle ID
 * @returns {Promise<Array>} - Vehicle feedback
 */
export const getVehicleFeedback = async (vehicleId) => {
  return await apiRequest(`/feedback/vehicle/${vehicleId}`);
};

/**
 * Get feedback analytics
 * @returns {Promise<object>} - Feedback analytics data
 */
export const getFeedbackAnalytics = async () => {
  return await apiRequest('/feedback/analytics');
};

// =============================================================================
// NOTIFICATION SERVICES
// =============================================================================

/**
 * Get user notifications
 * @returns {Promise<Array>} - User notifications
 */
export const getNotifications = async () => {
  return await apiRequest('/notifications');
};

/**
 * Mark notification as read
 * @param {string} notificationId - Notification ID
 * @returns {Promise<object>} - Update confirmation
 */
export const markNotificationRead = async (notificationId) => {
  return await apiRequest(`/notifications/${notificationId}/read`, {
    method: 'PUT'
  });
};

/**
 * Send notification (for franchise users)
 * @param {object} notificationData - Notification data
 * @returns {Promise<object>} - Send confirmation
 */
export const sendNotification = async (notificationData) => {
  return await apiRequest('/notifications/send', {
    method: 'POST',
    body: JSON.stringify(notificationData)
  });
};

// =============================================================================
// MESSAGING SERVICES
// =============================================================================

/**
 * Send message to support/franchise
 * @param {object} messageData - Message information
 * @returns {Promise<object>} - Message confirmation
 */
export const sendMessage = async (messageData) => {
  return await apiRequest('/messages', {
    method: 'POST',
    body: JSON.stringify(messageData)
  });
};

/**
 * Get message thread
 * @param {string} threadId - Thread ID
 * @returns {Promise<Array>} - Message thread
 */
export const getMessageThread = async (threadId) => {
  return await apiRequest(`/messages/thread/${threadId}`);
};

/**
 * Get all user messages
 * @returns {Promise<Array>} - User messages
 */
export const getUserMessages = async () => {
  return await apiRequest('/messages');
};

/**
 * Reply to message (for franchise users)
 * @param {string} messageId - Original message ID
 * @param {string} reply - Reply content
 * @returns {Promise<object>} - Reply confirmation
 */
export const replyToMessage = async (messageId, reply) => {
  return await apiRequest(`/messages/${messageId}/reply`, {
    method: 'POST',
    body: JSON.stringify({ reply })
  });
};

// =============================================================================
// FRANCHISE SERVICES (Admin)
// =============================================================================

/**
 * Get franchise dashboard data
 * @returns {Promise<object>} - Dashboard analytics
 */
export const getFranchiseDashboard = async () => {
  return await apiRequest('/franchise/dashboard');
};

/**
 * Add new vehicle to fleet
 * @param {object} vehicleData - Vehicle information
 * @returns {Promise<object>} - Vehicle creation confirmation
 */
export const addVehicle = async (vehicleData) => {
  return await apiRequest('/franchise/vehicles', {
    method: 'POST',
    body: JSON.stringify(vehicleData)
  });
};

/**
 * Update vehicle information
 * @param {string} vehicleId - Vehicle ID
 * @param {object} updateData - Updated vehicle data
 * @returns {Promise<object>} - Update confirmation
 */
export const updateVehicle = async (vehicleId, updateData) => {
  return await apiRequest(`/franchise/vehicles/${vehicleId}`, {
    method: 'PUT',
    body: JSON.stringify(updateData)
  });
};

/**
 * Remove vehicle from fleet
 * @param {string} vehicleId - Vehicle ID
 * @returns {Promise<object>} - Removal confirmation
 */
export const removeVehicle = async (vehicleId) => {
  return await apiRequest(`/franchise/vehicles/${vehicleId}`, {
    method: 'DELETE'
  });
};

/**
 * Get all franchise bookings
 * @param {object} filters - Filter parameters
 * @returns {Promise<Array>} - Franchise bookings
 */
export const getFranchiseBookings = async (filters = {}) => {
  const queryParams = new URLSearchParams(filters).toString();
  const url = `/franchise/bookings${queryParams ? `?${queryParams}` : ''}`;
  return await apiRequest(url);
};

/**
 * Get user statistics
 * @returns {Promise<object>} - User analytics
 */
export const getUserStatistics = async () => {
  return await apiRequest('/franchise/users/statistics');
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Upload file
 * @param {File} file - File to upload
 * @param {string} type - File type/category
 * @returns {Promise<object>} - Upload response
 */
export const uploadFile = async (file, type) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);

  return await apiRequest('/upload', {
    method: 'POST',
    body: formData,
    headers: {
      
    }
  });
};

/**
 * Health check
 * @returns {Promise<object>} - API health status
 */
export const healthCheck = async () => {
  return await apiRequest('/health', { skipAuth: true });
};

/**
 * Export data for user
 * @param {string} dataType - Type of data to export
 * @returns {Promise<Blob>} - Exported data file
 */
export const exportUserData = async (dataType) => {
  const response = await fetch(`${API_BASE_URL}/export/${dataType}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('dalscooter_token')}`
    }
  });

  if (!response.ok) {
    throw new Error('Export failed');
  }

  return await response.blob();
};

/**
 * Handle API errors globally
 * @param {Error} error - API error
 * @param {Function} onUnauthorized - Callback for 401 errors
 */
export const handleApiError = (error, onUnauthorized = null) => {
  if (error.message.includes('401') || error.message.includes('Unauthorized')) {
    // Token expired or invalid
    localStorage.removeItem('dalscooter_token');
    localStorage.removeItem('dalscooter_user');
    localStorage.removeItem('dalscooter_refresh_token');
    
    if (onUnauthorized) {
      onUnauthorized();
    }
  }
  
  // Log error for monitoring
  console.error('API Error:', error);
  
  return error;
};

export default {
  // Vehicle services
  getVehicles,
  getVehicleById,
  checkVehicleAvailability,
  
  // Booking services
  createBooking,
  getUserBookings,
  getBookingByReference,
  cancelBooking,
  getVehicleAccessCode,
  
  // Feedback services
  submitFeedback,
  getVehicleFeedback,
  getFeedbackAnalytics,
  
  // Notification services
  getNotifications,
  markNotificationRead,
  sendNotification,
  
  // Messaging services
  sendMessage,
  getMessageThread,
  getUserMessages,
  replyToMessage,
  
  // Franchise services
  getFranchiseDashboard,
  addVehicle,
  updateVehicle,
  removeVehicle,
  getFranchiseBookings,
  getUserStatistics,
  
  // Utility functions
  uploadFile,
  healthCheck,
  exportUserData,
  handleApiError
};