/**
 * Frontend Chatbot Service
 * Handles communication with the dedicated frontend chatbot API
 */

// API Gateway endpoint for frontend chatbot (not DialogFlow webhook)
const CHATBOT_API_URL = process.env.REACT_APP_CHATBOT_API_URL || 'https://k8m83okn4c.execute-api.us-east-1.amazonaws.com/dev/chatbot';

/**
 * Send message to the frontend chatbot API
 * @param {string} message - User message
 * @param {string} sessionId - Chat session ID
 * @param {object} user - Current user object
 * @returns {Promise<object>} - Bot response
 */
export const sendMessageToChatbot = async (message, sessionId, user = null) => {
  try {
    // Determine user type and context
    console.log("Hi");
    
    const userType = getUserType(user);
    const userContext = {
      userType,
      userId: user?.userId || null,
      isAuthenticated: !!user,
      userName: user ? `${user.firstName} ${user.lastName}` : null
    };

    // Prepare request payload for frontend chatbot API
    const requestPayload = {
      message: message.trim(),
      sessionId: sessionId || createSessionId(user),
      userContext
    };

    // Send request to frontend chatbot API
    const response = await fetch(CHATBOT_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': user ? `Bearer ${localStorage.getItem('dalscooter_token')}` : undefined
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Parse the response
    return {
      text: data.text || 'I apologize, but I encountered an issue. Please try again.',
      intent: data.intent || 'unknown',
      confidence: data.confidence || 0,
      suggestions: data.suggestions || [],
      actions: data.actions || [],
      sessionId: data.sessionId || sessionId
    };

  } catch (error) {
    console.error('Chatbot service error:', error);
    return generateErrorResponse(error, user, sessionId);
  }
};

/**
 * Determine user type from user object
 * @param {object} user - User object
 * @returns {string} - User type
 */
export const getUserType = (user) => {
  if (!user) return 'guest';
  
  // Check user type from user object
  if (user.userType) {
    return user.userType.toLowerCase();
  }
  
  // Check role property
  if (user.role) {
    if (user.role.toLowerCase() === 'franchise') return 'franchise';
    if (user.role.toLowerCase() === 'customer') return 'customer';
  }
  
  // Fallback based on user properties
  if (user.userId) return 'customer';
  
  return 'guest';
};

/**
 * Create a new chat session ID
 * @param {object} user - User object
 * @returns {string} - Session ID
 */
export const createSessionId = (user) => {
  const userType = getUserType(user);
  const userId = user?.userId || 'anonymous';
  const timestamp = Date.now();
  
  return `dalscooter-${userType}-${userId}-${timestamp}`;
};

/**
 * Get available quick actions based on user type
 * @param {object} user - User object
 * @returns {array} - Array of quick actions
 */
export const getQuickActions = (user) => {
  const userType = getUserType(user);
  
  const baseActions = [
    { text: "How can I register?", icon: "👤", userTypes: ['guest'] },
    { text: "Browse bikes", icon: "🚲", userTypes: ['guest', 'customer', 'franchise'] },
    { text: "Pricing information", icon: "💰", userTypes: ['guest', 'customer', 'franchise'] },
    { text: "Contact support", icon: "📞", userTypes: ['guest', 'customer', 'franchise'] }
  ];
  
  const customerActions = [
    { text: "Get access code", icon: "🔐", userTypes: ['customer'] },
    { text: "Report an issue", icon: "⚠️", userTypes: ['customer'] }
  ];
  
  const franchiseActions = [
    { text: "View bike details", icon: "🏢", userTypes: ['franchise'] },
    { text: "Booking reports", icon: "📊", userTypes: ['franchise'] },
    { text: "Manage fleet", icon: "⚙️", userTypes: ['franchise'] }
  ];
  
  const allActions = [...baseActions, ...customerActions, ...franchiseActions];
  
  return allActions.filter(action => action.userTypes.includes(userType));
};

/**
 * Generate error response
 * @param {Error} error - Error object
 * @param {object} user - User object
 * @param {string} sessionId - Session ID
 * @returns {object} - Error response
 */
const generateErrorResponse = (error, user, sessionId) => {
  const isNetworkError = error.message.includes('fetch') || error.message.includes('network');
  
  if (isNetworkError) {
    return {
      text: "🔌 I'm having trouble connecting to the server. Please check your internet connection and try again.",
      intent: 'network_error',
      confidence: 0,
      suggestions: ['Try Again', 'Refresh Page'],
      actions: [],
      sessionId: sessionId || `error-${Date.now()}`
    };
  }
  
  return {
    text: `🤖 I'm experiencing some technical difficulties. ${user ? 'You can still browse your bookings or' : 'You can still browse bikes or'} contact our support team for immediate assistance.`,
    intent: 'system_error',
    confidence: 0,
    suggestions: user ? ['Contact Support'] : ['Browse Bikes', 'Contact Support'],
    actions: [],
    sessionId: sessionId || `error-${Date.now()}`
  };
};

// Legacy function for backward compatibility
export const sendMessageToBot = sendMessageToChatbot;

export default {
  sendMessageToChatbot,
  createSessionId,
  getQuickActions,
  getUserType
}; 