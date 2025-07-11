/**
 * API Service
 * Central service for handling all API calls to the Flask backend
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

/**
 * HTTP request wrapper with error handling
 * @param {string} url - Request URL
 * @param {object} options - Request options
 * @returns {Promise<object>} - Response data
 */
const apiRequest = async (url, options = {}) => {
  try {
    const token = localStorage.getItem('dalscooter_token');
    
    const defaultHeaders = {
      'Content-Type': 'application/json',
    };

    if (token && !options.skipAuth) {
      defaultHeaders.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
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
      // Don't set Content-Type for FormData - browser will set it with boundary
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

// =============================================================================
// ERROR HANDLERS
// =============================================================================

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