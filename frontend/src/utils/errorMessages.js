/**
 * Error message utilities for user-friendly error handling
 */

/**
 * Get user-friendly error message based on error object
 * @param {Error} error - The error object from API calls
 * @param {string} context - The context of the operation (e.g., 'booking', 'bike', 'auth')
 * @returns {string} - User-friendly error message
 */
export const getErrorMessage = (error, context = 'general') => {
  // If error has a specific message from the backend, use it
  if (error.message && !error.message.startsWith('HTTP')) {
    return error.message;
  }

  // Check if the error response has a specific message field
  if (error.response && error.response.message) {
    return error.response.message;
  }

  const status = error.status || 0;
  
  // Context-specific error messages
  const contextMessages = {
    booking: {
      400: 'Invalid booking request. Please check your dates and try again.',
      401: 'Please log in to make a booking.',
      403: 'You are not authorized to make this booking.',
      404: 'The selected vehicle is no longer available.',
      409: 'This vehicle is already booked for the selected time period. Please choose different dates or another vehicle.',
      422: 'Invalid booking details. Please check your information and try again.',
      429: 'Too many booking requests. Please wait a moment and try again.',
      500: 'Booking service is temporarily unavailable. Please try again later.',
      503: 'Booking service is currently down for maintenance. Please try again later.'
    },
    bike: {
      400: 'Invalid bike information. Please check your details and try again.',
      401: 'Please log in to manage bikes.',
      403: 'You are not authorized to perform this action.',
      404: 'Bike not found. It may have been removed.',
      409: 'Cannot modify this bike as it is currently in use or has active bookings.',
      422: 'Invalid bike details. Please check your information and try again.',
      500: 'Bike management service is temporarily unavailable. Please try again later.',
      503: 'Bike management service is currently down for maintenance. Please try again later.'
    },
    auth: {
      400: 'Invalid login credentials. Please check your username and password.',
      401: 'Please log in to access this feature.',
      403: 'You do not have permission to access this resource.',
      404: 'User account not found.',
      409: 'Account already exists with these credentials.',
      422: 'Invalid authentication details. Please check your information.',
      500: 'Authentication service is temporarily unavailable. Please try again later.',
      503: 'Authentication service is currently down for maintenance. Please try again later.'
    },
    general: {
      400: 'Invalid request. Please check your information and try again.',
      401: 'Please log in to continue.',
      403: 'You do not have permission to perform this action.',
      404: 'The requested resource was not found.',
      409: 'This action conflicts with current data. Please try again.',
      422: 'Invalid data provided. Please check your information and try again.',
      429: 'Too many requests. Please wait a moment and try again.',
      500: 'Service is temporarily unavailable. Please try again later.',
      503: 'Service is currently down for maintenance. Please try again later.'
    }
  };

  // Get messages for the specific context, fallback to general
  const messages = contextMessages[context] || contextMessages.general;
  
  // Return specific message for the status code, or a generic one
  return messages[status] || messages[500] || 'An unexpected error occurred. Please try again.';
};

/**
 * Get specific error message for booking conflicts
 * @param {Error} error - The error object
 * @returns {string} - User-friendly booking conflict message
 */
export const getBookingConflictMessage = (error) => {
  if (error.status === 409) {
    return 'This vehicle is already booked for the selected time period. Please choose different dates or another vehicle.';
  }
  return getErrorMessage(error, 'booking');
};

/**
 * Get specific error message for bike management conflicts
 * @param {Error} error - The error object
 * @returns {string} - User-friendly bike management conflict message
 */
export const getBikeConflictMessage = (error) => {
  if (error.status === 409) {
    return 'Cannot modify this bike as it is currently in use or has active bookings. Please try again later.';
  }
  return getErrorMessage(error, 'bike');
};

/**
 * Get specific error message for authentication issues
 * @param {Error} error - The error object
 * @returns {string} - User-friendly authentication error message
 */
export const getAuthErrorMessage = (error) => {
  return getErrorMessage(error, 'auth');
};

/**
 * Check if error is a network/connection error
 * @param {Error} error - The error object
 * @returns {boolean} - True if it's a network error
 */
export const isNetworkError = (error) => {
  return error.message.includes('Failed to fetch') || 
         error.message.includes('Network') ||
         error.message.includes('CORS') ||
         !error.status;
};

/**
 * Get network error message
 * @returns {string} - User-friendly network error message
 */
export const getNetworkErrorMessage = () => {
  return 'Unable to connect to the server. Please check your internet connection and try again.';
}; 