/**
 * Chatbot Service
 * Handles communication with Google Dialogflow and chat functionality
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Dialogflow configuration
const DIALOGFLOW_CONFIG = {
  projectId: process.env.REACT_APP_DIALOGFLOW_PROJECT_ID || 'dalscooter-chatbot',
  sessionId: 'dalscooter-session-' + Date.now(),
  languageCode: 'en-US'
};

/**
 * Send message to Dialogflow via backend
 * @param {string} message - User message
 * @param {string} sessionId - Chat session ID
 * @param {object} user - Current user object
 * @returns {Promise<object>} - Bot response
 */
export const sendMessageToBot = async (message, sessionId = null, user = null) => {
  try {
    const token = localStorage.getItem('dalscooter_token');
    
    const response = await fetch(`${API_BASE_URL}/chat/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      },
      body: JSON.stringify({
        message: message.trim(),
        sessionId: sessionId || DIALOGFLOW_CONFIG.sessionId,
        userId: user?.userId || null,
        userType: user?.userType || 'guest',
        context: {
          isAuthenticated: !!user,
          userName: user ? `${user.firstName} ${user.lastName}` : null
        }
      })
    });

    if (!response.ok) {
      throw new Error('Failed to send message to chatbot');
    }

    const data = await response.json();
    
    return {
      text: data.response || 'I apologize, but I encountered an issue. Please try again.',
      intent: data.intent || 'unknown',
      confidence: data.confidence || 0,
      suggestions: data.suggestions || [],
      actions: data.actions || [],
      sessionId: data.sessionId || sessionId
    };
  } catch (error) {
    console.error('Chatbot service error:', error);
    
    // Fallback to local response generation
    return generateFallbackResponse(message, user);
  }
};

/**
 * Generate fallback response when Dialogflow is unavailable
 * @param {string} message - User message
 * @param {object} user - Current user object
 * @returns {object} - Fallback bot response
 */
const generateFallbackResponse = (message, user) => {
  const lowerMessage = message.toLowerCase();
  
  // Basic keyword matching for common queries
  if (lowerMessage.includes('register') || lowerMessage.includes('sign up')) {
    return {
      text: "To register for DALScooter:\n\n1. Click 'Get Started' on our homepage\n2. Fill in your personal information\n3. Complete our secure multi-factor authentication\n4. Verify your email\n\nYou'll be ready to ride in minutes! 🚀",
      intent: 'registration_help',
      confidence: 0.8,
      suggestions: ['How to register?', 'What is multi-factor authentication?'],
      actions: [{ type: 'navigate', target: '/register' }]
    };
  }
  
  if (lowerMessage.includes('book') || lowerMessage.includes('rent') || lowerMessage.includes('reserve')) {
    if (user) {
      return {
        text: `Hi ${user.firstName}! To book a vehicle:\n\n1. Browse available vehicles in the catalog\n2. Select your preferred vehicle\n3. Choose date and time\n4. Confirm your booking\n\nNeed help with a specific booking?`,
        intent: 'booking_help',
        confidence: 0.9,
        suggestions: ['Browse vehicles', 'Check my bookings'],
        actions: [{ type: 'navigate', target: '/catalog' }]
      };
    } else {
      return {
        text: "To make a booking, you'll need to register first. Once registered, you can:\n\n1. Browse our vehicle catalog\n2. Select your preferred ride\n3. Choose date and time\n4. Confirm your booking\n\nWould you like help with registration?",
        intent: 'booking_help_guest',
        confidence: 0.8,
        suggestions: ['Register now', 'View vehicles'],
        actions: [{ type: 'navigate', target: '/register' }]
      };
    }
  }
  
  if (lowerMessage.includes('access code') || lowerMessage.includes('unlock')) {
    if (user) {
      return {
        text: "To get your vehicle access code:\n\n1. Provide your booking reference number\n2. I'll retrieve your access code and usage duration\n3. You can then unlock your vehicle\n\nWhat's your booking reference?",
        intent: 'access_code_help',
        confidence: 0.9,
        suggestions: ['My bookings', 'How to unlock vehicle'],
        actions: [{ type: 'navigate', target: '/bookings' }]
      };
    } else {
      return {
        text: "Access codes are provided after booking confirmation. Please log in to your account or provide your booking reference number.",
        intent: 'access_code_guest',
        confidence: 0.7,
        suggestions: ['Sign in', 'Register'],
        actions: [{ type: 'navigate', target: '/login' }]
      };
    }
  }
  
  if (lowerMessage.includes('price') || lowerMessage.includes('cost') || lowerMessage.includes('pricing')) {
    return {
      text: "Our pricing is simple and transparent:\n\n🛴 Gyroscooter: $15/hour\n🚲 eBike: $12/hour\n🛹 Segway: $20/hour\n\n✅ No hidden fees\n✅ Pay per use\n✅ Special rates for longer rentals",
      intent: 'pricing_info',
      confidence: 0.9,
      suggestions: ['View vehicles', 'Book now'],
      actions: [{ type: 'navigate', target: '/catalog' }]
    };
  }
  
  if (lowerMessage.includes('help') || lowerMessage.includes('support') || lowerMessage.includes('contact')) {
    return {
      text: "I'm here to help! You can also reach our support team:\n\n📧 Email: support@dalscooter.com\n📞 Phone: +1 (555) 123-4567\n🕒 Hours: 24/7\n\nWhat do you need assistance with?",
      intent: 'general_help',
      confidence: 0.8,
      suggestions: ['Booking help', 'Technical issues', 'Account questions'],
      actions: []
    };
  }
  
  // Default fallback response
  return {
    text: `I'm here to help! I can assist you with:\n\n🔹 Vehicle bookings and reservations\n🔹 Account registration and login\n🔹 Pricing information\n🔹 Access codes and vehicle unlocking\n🔹 General support questions\n\nWhat would you like to know more about?`,
    intent: 'default_welcome',
    confidence: 0.5,
    suggestions: ['How to book?', 'Pricing info', 'Get help'],
    actions: []
  };
};

/**
 * Get chat history for current user
 * @param {number} limit - Number of recent conversations to fetch
 * @returns {Promise<Array>} - Chat history
 */
export const getChatHistory = async (limit = 10) => {
  try {
    const token = localStorage.getItem('dalscooter_token');
    
    if (!token) {
      // Return empty history for guests
      return [];
    }
    
    const response = await fetch(`${API_BASE_URL}/chat/history?limit=${limit}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch chat history');
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to fetch chat history:', error);
    return [];
  }
};

/**
 * Save chat conversation to history
 * @param {Array} messages - Array of message objects
 * @param {string} sessionId - Chat session ID
 * @returns {Promise<object>} - Save confirmation
 */
export const saveChatSession = async (messages, sessionId) => {
  try {
    const token = localStorage.getItem('dalscooter_token');
    
    if (!token || messages.length === 0) {
      return { saved: false };
    }
    
    const response = await fetch(`${API_BASE_URL}/chat/save`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        sessionId,
        messages,
        startTime: messages[0]?.timestamp || new Date().toISOString(),
        endTime: messages[messages.length - 1]?.timestamp || new Date().toISOString()
      })
    });

    if (!response.ok) {
      throw new Error('Failed to save chat session');
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to save chat session:', error);
    return { saved: false, error: error.message };
  }
};

/**
 * Get quick action suggestions based on user type and context
 * @param {object} user - Current user object
 * @returns {Array} - Array of quick action objects
 */
export const getQuickActions = (user = null) => {
  const baseActions = [
    { text: "How to register?", icon: "👤", category: "account" },
    { text: "Check bike availability", icon: "🚲", category: "vehicles" },
    { text: "Pricing information", icon: "💰", category: "pricing" },
    { text: "Contact support", icon: "📞", category: "support" }
  ];

  if (!user) {
    return baseActions;
  }

  const authenticatedActions = [
    { text: "Book a vehicle", icon: "📅", category: "booking" },
    { text: "My active bookings", icon: "🔑", category: "booking" },
    { text: "Get access code", icon: "🔓", category: "access" },
    { text: "Report an issue", icon: "⚠️", category: "support" },
    { text: "Account settings", icon: "⚙️", category: "account" },
    { text: "Billing history", icon: "💳", category: "billing" }
  ];

  if (user.userType === 'franchise') {
    authenticatedActions.push(
      { text: "Fleet status", icon: "🚗", category: "fleet" },
      { text: "Revenue dashboard", icon: "📊", category: "analytics" },
      { text: "Customer support", icon: "👥", category: "management" }
    );
  }

  return authenticatedActions;
};

/**
 * Process special bot actions (navigation, data retrieval, etc.)
 * @param {Array} actions - Array of action objects from bot response
 * @param {object} context - Current app context
 */
export const processBotActions = (actions, context = {}) => {
  if (!actions || actions.length === 0) return;

  actions.forEach(action => {
    switch (action.type) {
      case 'navigate':
        if (action.target && context.navigate) {
          context.navigate(action.target);
        }
        break;
        
      case 'open_booking':
        if (action.bookingId && context.openBooking) {
          context.openBooking(action.bookingId);
        }
        break;
        
      case 'show_access_code':
        if (action.accessCode && context.showAccessCode) {
          context.showAccessCode(action.accessCode);
        }
        break;
        
      case 'trigger_notification':
        if (action.message && context.showNotification) {
          context.showNotification(action.message, action.type || 'info');
        }
        break;
        
      default:
        console.log('Unknown bot action:', action);
    }
  });
};

/**
 * Format chat message for display
 * @param {string} text - Message text
 * @param {string} type - Message type (user/bot)
 * @returns {object} - Formatted message object
 */
export const formatChatMessage = (text, type = 'bot') => {
  return {
    id: Date.now() + Math.random(),
    type,
    text,
    timestamp: new Date().toISOString(),
    formatted: true
  };
};

/**
 * Validate message before sending
 * @param {string} message - Message to validate
 * @returns {object} - Validation result
 */
export const validateMessage = (message) => {
  if (!message || typeof message !== 'string') {
    return { valid: false, error: 'Message is required' };
  }
  
  const trimmed = message.trim();
  
  if (trimmed.length === 0) {
    return { valid: false, error: 'Message cannot be empty' };
  }
  
  if (trimmed.length > 1000) {
    return { valid: false, error: 'Message is too long (max 1000 characters)' };
  }
  
  // Check for potentially harmful content
  const prohibitedPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /data:text\/html/gi
  ];
  
  for (const pattern of prohibitedPatterns) {
    if (pattern.test(trimmed)) {
      return { valid: false, error: 'Message contains prohibited content' };
    }
  }
  
  return { valid: true, message: trimmed };
};

/**
 * Generate typing indicator simulation
 * @param {number} duration - Typing duration in milliseconds
 * @returns {Promise} - Resolves after typing duration
 */
export const simulateTyping = (duration = 1000) => {
  const minDuration = 500;
  const maxDuration = 3000;
  const actualDuration = Math.min(Math.max(duration, minDuration), maxDuration);
  
  return new Promise(resolve => setTimeout(resolve, actualDuration));
};

/**
 * Extract entities from user message for better context
 * @param {string} message - User message
 * @returns {object} - Extracted entities
 */
export const extractEntities = (message) => {
  const entities = {
    bookingReference: null,
    vehicleType: null,
    location: null,
    timeReference: null
  };
  
  // Extract booking reference (format: DAL123456)
  const bookingMatch = message.match(/DAL\d{6}/i);
  if (bookingMatch) {
    entities.bookingReference = bookingMatch[0].toUpperCase();
  }
  
  // Extract vehicle types
  const vehicleTypes = ['gyroscooter', 'ebike', 'segway', 'scooter', 'bike'];
  const vehicleMatch = vehicleTypes.find(type => 
    message.toLowerCase().includes(type)
  );
  if (vehicleMatch) {
    entities.vehicleType = vehicleMatch;
  }
  
  // Extract common locations
  const locations = ['downtown', 'university', 'waterfront', 'mall', 'campus', 'plaza'];
  const locationMatch = locations.find(location => 
    message.toLowerCase().includes(location)
  );
  if (locationMatch) {
    entities.location = locationMatch;
  }
  
  // Extract time references
  const timeWords = ['today', 'tomorrow', 'now', 'later', 'morning', 'afternoon', 'evening'];
  const timeMatch = timeWords.find(time => 
    message.toLowerCase().includes(time)
  );
  if (timeMatch) {
    entities.timeReference = timeMatch;
  }
  
  return entities;
};

/**
 * Get contextual suggestions based on conversation history
 * @param {Array} messageHistory - Recent message history
 * @param {object} user - Current user object
 * @returns {Array} - Contextual suggestions
 */
export const getContextualSuggestions = (messageHistory = [], user = null) => {
  if (messageHistory.length === 0) {
    return getQuickActions(user).slice(0, 4);
  }
  
  const lastUserMessage = messageHistory
    .filter(msg => msg.type === 'user')
    .pop();
    
  if (!lastUserMessage) {
    return getQuickActions(user).slice(0, 4);
  }
  
  const message = lastUserMessage.text.toLowerCase();
  
  // Context-aware suggestions
  if (message.includes('book') || message.includes('rent')) {
    return [
      { text: "Show available vehicles", icon: "🚲" },
      { text: "Check pricing", icon: "💰" },
      { text: "How to unlock?", icon: "🔓" },
      { text: "Booking help", icon: "❓" }
    ];
  }
  
  if (message.includes('access code') || message.includes('unlock')) {
    return [
      { text: "My bookings", icon: "📅" },
      { text: "Forgot booking reference", icon: "🔍" },
      { text: "Vehicle not working", icon: "⚠️" },
      { text: "Contact support", icon: "📞" }
    ];
  }
  
  if (message.includes('problem') || message.includes('issue')) {
    return [
      { text: "Report technical issue", icon: "🔧" },
      { text: "Billing question", icon: "💳" },
      { text: "Account help", icon: "👤" },
      { text: "Live support", icon: "📞" }
    ];
  }
  
  // Default contextual suggestions
  return [
    { text: "Anything else?", icon: "💬" },
    { text: "Main menu", icon: "🏠" },
    { text: "End conversation", icon: "👋" },
    { text: "Get help", icon: "❓" }
  ];
};

/**
 * Analytics: Track chatbot usage
 * @param {string} intent - Detected intent
 * @param {number} confidence - Confidence score
 * @param {object} user - Current user
 */
export const trackChatbotUsage = async (intent, confidence, user = null) => {
  try {
    // Only track if user is authenticated and analytics is enabled
    if (!user || !window.gtag) return;
    
    // Track with Google Analytics or your analytics service
    window.gtag('event', 'chatbot_interaction', {
      intent: intent,
      confidence: confidence,
      user_type: user.userType,
      timestamp: new Date().toISOString()
    });
    
    // Send to backend analytics if needed
    await fetch(`${API_BASE_URL}/analytics/chatbot`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('dalscooter_token')}`
      },
      body: JSON.stringify({
        intent,
        confidence,
        userType: user.userType,
        timestamp: new Date().toISOString()
      })
    }).catch(() => {}); // Silently fail for analytics
    
  } catch (error) {
    // Don't break the chat experience for analytics failures
    console.debug('Analytics tracking failed:', error);
  }
};

/**
 * Clear chat session data
 * @param {string} sessionId - Session ID to clear
 */
export const clearChatSession = (sessionId) => {
  try {
    // Clear any session-specific data from localStorage
    const sessionKey = `dalscooter_chat_${sessionId}`;
    localStorage.removeItem(sessionKey);
    
    // Generate new session ID for future conversations
    DIALOGFLOW_CONFIG.sessionId = 'dalscooter-session-' + Date.now();
  } catch (error) {
    console.error('Failed to clear chat session:', error);
  }
};

/**
 * Get chat session statistics
 * @returns {Promise<object>} - Chat usage statistics
 */
export const getChatStatistics = async () => {
  try {
    const token = localStorage.getItem('dalscooter_token');
    
    if (!token) {
      return { totalSessions: 0, totalMessages: 0, averageSessionLength: 0 };
    }
    
    const response = await fetch(`${API_BASE_URL}/chat/statistics`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch chat statistics');
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to fetch chat statistics:', error);
    return { totalSessions: 0, totalMessages: 0, averageSessionLength: 0 };
  }
};

export default {
  sendMessageToBot,
  getChatHistory,
  saveChatSession,
  getQuickActions,
  processBotActions,
  formatChatMessage,
  validateMessage,
  simulateTyping,
  extractEntities,
  getContextualSuggestions,
  trackChatbotUsage,
  clearChatSession,
  getChatStatistics,
  DIALOGFLOW_CONFIG
};