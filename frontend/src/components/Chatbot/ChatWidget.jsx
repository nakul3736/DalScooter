import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, Minimize2, Maximize2 } from 'lucide-react';

const ChatWidget = ({ user }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: `Hello${user ? ` ${user.firstName}` : ''}! 👋 I'm your DALScooter AI assistant. How can I help you today?`,
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const quickActions = [
    { text: "How to register?", icon: "👤" },
    { text: "Check bike availability", icon: "🚲" },
    { text: "Booking help", icon: "📅" },
    { text: "Pricing information", icon: "💰" },
    { text: "Report an issue", icon: "⚠️" },
    { text: "Contact support", icon: "📞" }
  ];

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

  const simulateBotResponse = async (userMessage) => {
    setIsTyping(true);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
    
    let botResponse = "I'm here to help! Could you please provide more details about what you need assistance with?";
    
    // Simple response logic based on keywords
    const message = userMessage.toLowerCase();
    
    if (message.includes('register') || message.includes('sign up')) {
      botResponse = "To register for DALScooter:\n\n1. Click 'Get Started' on our homepage\n2. Fill in your personal information\n3. Complete our secure multi-factor authentication\n4. Verify your email\n\nYou'll be ready to ride in minutes! 🚀";
    } else if (message.includes('bike') || message.includes('scooter') || message.includes('availability')) {
      botResponse = "We have three types of vehicles available:\n\n🛴 Gyroscooter - $15/hour\n🚲 eBike - $12/hour\n🛹 Segway - $20/hour\n\nWould you like me to check availability in your area?";
    } else if (message.includes('booking') || message.includes('book') || message.includes('rent')) {
      if (user) {
        botResponse = `Hi ${user.firstName}! To book a vehicle:\n\n1. Browse available vehicles in the catalog\n2. Select your preferred vehicle\n3. Choose date and time\n4. Confirm your booking\n\nNeed help with a specific booking?`;
      } else {
        botResponse = "To make a booking, you'll need to register first. Once registered, you can:\n\n1. Browse our vehicle catalog\n2. Select your preferred ride\n3. Choose date and time\n4. Confirm your booking\n\nWould you like help with registration?";
      }
    } else if (message.includes('price') || message.includes('cost') || message.includes('pricing')) {
      botResponse = "Our pricing is simple and transparent:\n\n🛴 Gyroscooter: $15/hour\n🚲 eBike: $12/hour\n🛹 Segway: $20/hour\n\n✅ No hidden fees\n✅ Pay per use\n✅ Special rates for longer rentals";
    } else if (message.includes('issue') || message.includes('problem') || message.includes('report')) {
      botResponse = "I'm sorry to hear you're experiencing an issue. I can help you report it:\n\n1. Describe the problem\n2. Provide your booking reference (if applicable)\n3. I'll forward it to our support team\n\nWhat seems to be the problem?";
    } else if (message.includes('support') || message.includes('help') || message.includes('contact')) {
      botResponse = "I'm here to help! You can also reach our support team:\n\n📧 Email: support@dalscooter.com\n📞 Phone: +1 (555) 123-4567\n🕒 Hours: 24/7\n\nWhat do you need assistance with?";
    } else if (message.includes('access code') || message.includes('unlock')) {
      if (user) {
        botResponse = "To get your vehicle access code:\n\n1. Provide your booking reference number\n2. I'll retrieve your access code and usage duration\n3. You can then unlock your vehicle\n\nWhat's your booking reference?";
      } else {
        botResponse = "Access codes are provided after booking confirmation. Please log in to your account or provide your booking reference number.";
      }
    }
    
    setIsTyping(false);
    
    const botMessage = {
      id: Date.now(),
      type: 'bot',
      text: botResponse,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, botMessage]);
    
    if (!isOpen) {
      setUnreadCount(prev => prev + 1);
    }
  };

  const sendMessage = async (text) => {
    if (!text.trim()) return;
    
    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: text.trim(),
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    
    // Simulate bot response
    await simulateBotResponse(text);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputMessage);
  };

  const handleQuickAction = (action) => {
    sendMessage(action.text);
  };

  const formatTime = (timestamp) => {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setIsOpen(true)}
          className="relative bg-gradient-to-r from-purple-600 to-pink-600 w-16 h-16 rounded-full flex items-center justify-center text-white hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-110 shadow-xl"
          aria-label="Open chat"
        >
          <MessageCircle size={24} />
          {unreadCount > 0 && (
            <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </div>
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className={`bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-700/50 shadow-2xl transition-all duration-300 ${
        isMinimized ? 'w-80 h-16' : 'w-96 h-[600px]'
      }`}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
              <Bot className="text-white" size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-white">DAL Assistant</h3>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span className="text-xs text-gray-400">Online</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors text-gray-400 hover:text-gray-300"
            >
              {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors text-gray-400 hover:text-gray-300"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 h-96">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex items-start space-x-2 max-w-[80%] ${
                    message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                  }`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      message.type === 'user' 
                        ? 'bg-gradient-to-r from-blue-500 to-cyan-500' 
                        : 'bg-gradient-to-r from-purple-500 to-pink-500'
                    }`}>
                      {message.type === 'user' ? (
                        <User className="text-white" size={16} />
                      ) : (
                        <Bot className="text-white" size={16} />
                      )}
                    </div>
                    
                    <div className={`rounded-2xl px-4 py-3 ${
                      message.type === 'user'
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                        : 'bg-slate-800/50 border border-slate-600/20 text-gray-100'
                    }`}>
                      <p className="text-sm whitespace-pre-line">{message.text}</p>
                      <span className="text-xs opacity-70 mt-1 block">
                        {formatTime(message.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="flex justify-start">
                  <div className="flex items-start space-x-2">
                    <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                      <Bot className="text-white" size={16} />
                    </div>
                    <div className="bg-slate-800/50 border border-slate-600/20 rounded-2xl px-4 py-3">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            {messages.length <= 1 && (
              <div className="px-4 pb-4">
                <p className="text-xs text-gray-400 mb-3">Quick actions:</p>
                <div className="grid grid-cols-2 gap-2">
                  {quickActions.slice(0, 4).map((action, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickAction(action)}
                      className="flex items-center space-x-2 p-3 bg-slate-800/30 hover:bg-slate-700/50 rounded-lg border border-slate-600/20 transition-colors text-left"
                    >
                      <span className="text-lg">{action.icon}</span>
                      <span className="text-xs text-gray-300">{action.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="p-4 border-t border-slate-700/50">
              <form onSubmit={handleSubmit} className="flex space-x-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="flex-1 bg-slate-800/50 border border-slate-600/20 rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                  disabled={isTyping}
                />
                <button
                  type="submit"
                  disabled={!inputMessage.trim() || isTyping}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 p-3 rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-white"
                >
                  <Send size={20} />
                </button>
              </form>
              
              <div className="flex items-center justify-center mt-3">
                <span className="text-xs text-gray-500">
                  Powered by Google Dialogflow • Always learning
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ChatWidget;