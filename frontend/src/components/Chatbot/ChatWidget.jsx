import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, Minimize2, Maximize2, Shield, AlertCircle } from 'lucide-react';
import { sendMessageToChatbot, createSessionId, getQuickActions, getUserType } from '../../services/chatbotService';

const ChatWidget = ({ user }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sessionId, setSessionId] = useState(null);
  const [userType, setUserType] = useState('guest');
  const [quickActions, setQuickActions] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Initialize chat session and user type
  useEffect(() => {
    const newSessionId = createSessionId(user);
    setSessionId(newSessionId);
    
    const currentUserType = getUserType(user);
    setUserType(currentUserType);
    
    // Set initial welcome message based on user type
    const welcomeMessages = {
      guest: `👋 Welcome to DALScooter! I'm your AI assistant. I can help you with registration, browsing bikes, and general questions. How can I assist you today?`,
      customer: `👋 Welcome back${user?.firstName ? `, ${user.firstName}` : ''}! I can help you with bike access codes, booking information, and account questions. What do you need help with?`,
      franchise: `👋 Welcome, franchise operator! I can help you with bike operational details, booking management, and fleet information. How can I assist you today?`
    };

    setMessages([{
      id: 1,
      type: 'bot',
      text: welcomeMessages[currentUserType] || welcomeMessages.guest,
      timestamp: new Date(),
      intent: 'welcome'
    }]);

    // Set quick actions based on user type
    setQuickActions(getQuickActions(user));
  }, [user]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setUnreadCount(0);
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const handleSendMessage = async (messageText = null) => {
    const textToSend = messageText || inputMessage.trim();
    if (!textToSend) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    try {
      // Send message to frontend chatbot API
      const botResponse = await sendMessageToChatbot(textToSend, sessionId, user);
      
      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: botResponse.text,
        timestamp: new Date(),
        intent: botResponse.intent,
        confidence: botResponse.confidence,
        suggestions: botResponse.suggestions || [],
        actions: botResponse.actions || []
      };

      setMessages(prev => [...prev, botMessage]);

      // Handle actions if present
      if (botResponse.actions && botResponse.actions.length > 0) {
        handleBotActions(botResponse.actions);
      }

      // Update unread count if chat is closed
      if (!isOpen) {
        setUnreadCount(prev => prev + 1);
      }

    } catch (error) {
      console.error('Error sending message:', error);
      
      const errorMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: '🤖 I apologize, but I encountered an issue. Please try again or contact our support team.',
        timestamp: new Date(),
        intent: 'error',
        suggestions: ['Try again', 'Contact Support']
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleBotActions = (actions) => {
    actions.forEach(action => {
      if (action.type === 'navigate' && action.target) {
        // Handle navigation actions
        setTimeout(() => {
          window.location.href = action.target;
        }, 1000);
      }
    });
  };

  const handleQuickAction = (actionText) => {
    handleSendMessage(actionText);
  };

  const handleSuggestionClick = (suggestion) => {
    handleSendMessage(suggestion);
  };

  const getUserTypeIcon = () => {
    switch (userType) {
      case 'customer':
        return <User className="w-4 h-4 text-blue-500" />;
      case 'franchise':
        return <Shield className="w-4 h-4 text-purple-500" />;
      default:
        return <MessageCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getUserTypeLabel = () => {
    switch (userType) {
      case 'customer':
        return 'Customer';
      case 'franchise':
        return 'Franchise';
      default:
        return 'Guest';
    }
  };

  const getMessageIcon = (message) => {
    if (message.intent === 'access_denied') {
      return <AlertCircle className="w-4 h-4 text-red-500" />;
    }
    return <Bot className="w-4 h-4 text-blue-500" />;
  };

  const getMessageStyle = (message) => {
    if (message.intent === 'access_denied') {
      return 'bg-red-50 border-red-200 text-red-800';
    }
    return 'bg-gray-50 border-gray-200 text-gray-800';
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsOpen(true)}
          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white p-4 rounded-full shadow-lg transition-all duration-200 flex items-center gap-2 relative"
        >
          <MessageCircle className="w-6 h-6 text-white" />
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className={`bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 rounded-2xl shadow-2xl border border-slate-800 transition-all duration-300 flex flex-col ${
        isMinimized ? 'w-80 h-16' : 'w-96 h-[600px]'
      }`}>
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-4 rounded-t-2xl flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            {getUserTypeIcon()}
            <h3 className="font-semibold">DALScooter Assistant</h3>
            <span className="text-pink-200 text-sm">({getUserTypeLabel()})</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="hover:bg-pink-700 p-1 rounded"
            >
              {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="hover:bg-pink-700 p-1 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 h-96">
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs px-4 py-2 rounded-lg ${
                    message.type === 'user' 
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow' 
                      : `${getMessageStyle(message)} border`
                  }`}>
                    <div className="flex items-start gap-2">
                      {message.type === 'bot' && getMessageIcon(message)}
                      <div className="flex-1">
                        <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                        {message.suggestions && message.suggestions.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {message.suggestions.map((suggestion, index) => (
                              <button
                                key={index}
                                onClick={() => handleSuggestionClick(suggestion)}
                                className="text-xs px-2 py-1 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 rounded hover:from-purple-200 hover:to-pink-200 transition-colors"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-slate-800/80 border border-slate-700 px-4 py-2 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Bot className="w-4 h-4 text-pink-500" />
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            {quickActions.length > 0 && (
              <div className="px-4 py-2 border-t border-slate-800 bg-slate-900/80 rounded-b-none">
                <div className="flex flex-wrap gap-2">
                  {quickActions.map((action, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickAction(action.text)}
                      className="text-xs px-3 py-1 bg-gradient-to-r from-purple-500/90 to-pink-500/90 text-white border-none rounded-full hover:from-purple-600 hover:to-pink-600 shadow transition-colors"
                    >
                      <span>{action.icon}</span>
                      {action.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="p-4 border-t border-slate-800 bg-slate-900/80 rounded-b-2xl">
              <div className="flex gap-2 items-center">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Type your message..."
                  className="flex-1 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 bg-slate-800/80 text-white placeholder-gray-400 px-4 py-3"
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputMessage.trim()}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:bg-gray-400 text-white p-3 rounded-lg transition-colors shadow flex items-center justify-center"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ChatWidget;