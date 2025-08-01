/**
 * API Service - Production Version
 * Central service for handling all API calls to the backend
 */

import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';

export const API_BASE_URL = process.env.REACT_APP_API_URL || 'YOUR_API_GATEWAY_URL_HERE';

/**
 * Create authenticated request headers
 * @returns {Promise<object>} - Headers with authorization
 */
const createAuthHeaders = async () => {
  try {
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken?.toString();
    
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    
    if (idToken) {
      headers['Authorization'] = `Bearer ${idToken}`;
    }
    
    return headers;
  } catch (error) {
    throw new Error('Authentication required');
  }
};

/**
 * Make authenticated API request
 * @param {string} url - API endpoint
 * @param {object} options - Request options
 * @returns {Promise<object>} - API response
 */
const makeRequest = async (url, options = {}) => {
  try {
    const headers = await createAuthHeaders();
    
    const config = {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    };

    const response = await fetch(`${API_BASE_URL}${url}`, config);
    
    if (!response.ok) {
      // Try to get error details from response body
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      let errorResponse = null;
      try {
        errorResponse = await response.json();
        if (errorResponse.message) {
          errorMessage = errorResponse.message;
        }
      } catch (parseError) {
        // If we can't parse the error response, use the status-based message
      }
      
      // Create a custom error with status code and message
      const error = new Error(errorMessage);
      error.status = response.status;
      error.statusText = response.statusText;
      error.response = errorResponse; // Store the full error response
      throw error;
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
};

// =============================================================================
// VEHICLE/SCOOTER SERVICES
// =============================================================================

/**
 * Get all available vehicles
 */
export const getVehicles = async (filters = {}) => {
  const queryParams = new URLSearchParams(filters).toString();
  const url = `/bikes${queryParams ? `?${queryParams}` : ''}`;
  return makeRequest(url);
};

/**
 * Get vehicle by ID
 */
export const getVehicleById = async (vehicleId) => {
  return makeRequest(`/vehicles/${vehicleId}`);
};

/**
 * Check vehicle availability
 */
export const checkVehicleAvailability = async (vehicleId, startTime, endTime) => {
  return makeRequest(`/vehicles/${vehicleId}/availability`, {
    method: 'POST',
    body: JSON.stringify({ startTime, endTime }),
  });
};

/**
 * Get franchise bikes (for franchise owners)
 */
export const getFranchiseBikes = async (filters = {}) => {
  try {
    const queryParams = new URLSearchParams(filters).toString();
    const url = `/bikes${queryParams ? `?${queryParams}` : ''}`;
    return await makeRequest(url);
  } catch (error) {
    console.error('Error loading bikes:', error);
    throw error;
  }
};

/**
 * Get all available bikes (for customers)
 */
export const getAllBikes = async (filters = {}) => {
  try {
    const queryParams = new URLSearchParams(filters).toString();
    const url = `/bikes${queryParams ? `?${queryParams}` : ''}`;
    return await makeRequest(url);
  } catch (error) {
    console.error('Error loading bikes:', error);
    throw error;
  }
};

/**
 * Create a new bike
 */
export const createBike = async (bikeData) => {
  return makeRequest('/bikes', {
    method: 'POST',
    body: JSON.stringify(bikeData),
  });
};

/**
 * Update bike
 */
export const updateBike = async (bikeId, bikeData) => {
  return makeRequest(`/bikes/${bikeId}`, {
    method: 'PUT',
    body: JSON.stringify(bikeData),
  });
};

/**
 * Delete bike
 */
export const deleteBike = async (bikeId) => {
  return makeRequest(`/bikes/${bikeId}`, {
    method: 'DELETE',
  });
};

/**
 * Get bike by ID
 */
export const getBikeById = async (bikeId) => {
  return makeRequest(`/bikes/${bikeId}`);
};

// =============================================================================
// BOOKING SERVICES
// =============================================================================

/**
 * Create booking
 */
export const createBooking = async (bookingData) => {
  return makeRequest('/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  });
};

/**
 * Get user bookings
 */
export const getUserBookings = async (status = null) => {
  try {
    const url = status ? `/bookings?status=${status}` : '/bookings';
    return await makeRequest(url);
  } catch (error) {
    console.warn('getUserBookings endpoint not available:', error.message);
    return { bookings: [] };
  }
};

/**
 * Get booking by reference
 */
export const getBookingByReference = async (referenceCode) => {
  return makeRequest(`/bookings/reference/${referenceCode}`);
};

/**
 * Cancel booking
 */
export const cancelBooking = async (bookingId) => {
  return makeRequest(`/bookings/${bookingId}`, {
    method: 'DELETE',
  });
};

/**
 * Get vehicle access code
 */
export const getVehicleAccessCode = async (bookingId) => {
  return makeRequest(`/bookings/${bookingId}/access-code`);
};

/**
 * Get all bookings (admin/franchise/stats use)
 */
export const getAllBookings = async () => {
  return makeRequest('/bookings/all');
};

// =============================================================================
// FEEDBACK SERVICES
// =============================================================================

/**
 * Make public API request (no authentication required)
 * @param {string} url - API endpoint
 * @param {object} options - Request options
 * @returns {Promise<object>} - API response
 */
const makePublicRequest = async (url, options = {}) => {
  try {
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers,
      },
    };

    const response = await fetch(`${API_BASE_URL}${url}`, config);
    
    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      let errorResponse = null;
      try {
        errorResponse = await response.json();
        if (errorResponse.message) {
          errorMessage = errorResponse.message;
        }
      } catch (parseError) {
        // If we can't parse the error response, use the status-based message
      }
      
      const error = new Error(errorMessage);
      error.status = response.status;
      error.statusText = response.statusText;
      error.response = errorResponse;
      throw error;
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Public API request failed:', error);
    throw error;
  }
};

/**
 * Get bike reviews (public access - no authentication required)
 * @param {string} bikeId - Bike ID
 * @returns {Promise<object>} - Reviews data
 */
export const getBikeReviews = async (bikeId) => {
  return makePublicRequest(`/feedback/${bikeId}`);
};

/**
 * Submit bike review (requires authentication)
 * @param {object} reviewData - Review data (bikeId, username, review)
 * @returns {Promise<object>} - API response
 */
export const submitBikeReview = async (reviewData) => {
  return makeRequest('/feedback', {
    method: 'POST',
    body: JSON.stringify(reviewData),
  });
};

/**
 * Get vehicle feedback (legacy - use getBikeReviews instead)
 * @deprecated Use getBikeReviews instead
 */
export const getVehicleFeedback = async (vehicleId) => {
  return getBikeReviews(vehicleId);
};

/**
 * Submit feedback (legacy - use submitBikeReview instead)
 * @deprecated Use submitBikeReview instead  
 */
export const submitFeedback = async (feedbackData) => {
  return submitBikeReview(feedbackData);
};

/**
 * Get feedback analytics (placeholder for future implementation)
 */
export const getFeedbackAnalytics = async () => {
  return makeRequest('/feedback/analytics');
};

// =============================================================================
// NOTIFICATION SERVICES
// =============================================================================

/**
 * Get notifications
 */
export const getNotifications = async () => {
  return makeRequest('/notifications');
};

/**
 * Mark notification as read
 */
export const markNotificationRead = async (notificationId) => {
  return makeRequest(`/notifications/${notificationId}/read`, {
    method: 'POST',
  });
};

// =============================================================================
// MESSAGING SERVICES
// =============================================================================

/**
 * Get conversations for a user
 * @param {string} userId - User ID
 * @param {string} franchiseId - Optional franchise ID filter
 * @param {string} status - Optional status filter (open/closed)
 */
export const getConversations = async (userId, franchiseId = null, status = null) => {
  const params = new URLSearchParams();
  if (userId) params.append('userId', userId);
  if (franchiseId) params.append('franchiseId', franchiseId);
  if (status) params.append('status', status);
  
  const url = `/conversations${params.toString() ? `?${params.toString()}` : ''}`;
  return makeRequest(url);
};

/**
 * Get messages for a specific conversation
 * @param {string} conversationId - Conversation ID
 */
export const getMessages = async (conversationId) => {
  return makeRequest(`/messages?conversationId=${conversationId}`);
};

/**
 * Send a reply to a conversation
 * @param {object} messageData - Message data
 * @param {string} messageData.conversationId - Conversation ID
 * @param {string} messageData.message - Message content
 * @param {string} messageData.sender - Sender type (customer/franchise)
 */
export const sendReply = async (messageData) => {
  return makeRequest('/reply', {
    method: 'POST',
    body: JSON.stringify(messageData),
  });
};

/**
 * Close a conversation
 * @param {object} closeData - Close data
 * @param {string} closeData.conversationId - Conversation ID
 * @param {string} closeData.closer - Who is closing (customer/franchise)
 */
export const closeConversation = async (closeData) => {
  return makeRequest('/conversations/close', {
    method: 'POST',
    body: JSON.stringify(closeData),
  });
};
