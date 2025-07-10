import React, { useState, useEffect } from 'react';
import { Clock, User, Bot, Search, Trash2, Download, Filter } from 'lucide-react';

const ChatHistory = ({ user }) => {
  const [chatSessions, setChatSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  // Mock chat history data
  const mockChatHistory = [
    {
      id: 1,
      date: '2025-01-15',
      time: '10:30 AM',
      duration: '5 minutes',
      messageCount: 8,
      topic: 'Booking Help',
      messages: [
        { id: 1, type: 'user', text: 'How do I book a scooter?', timestamp: '10:30 AM' },
        { id: 2, type: 'bot', text: 'I can help you book a scooter! First, you need to register for an account if you haven\'t already. Then you can browse our available vehicles and make a booking.', timestamp: '10:30 AM' },
        { id: 3, type: 'user', text: 'What types of vehicles do you have?', timestamp: '10:31 AM' },
        { id: 4, type: 'bot', text: 'We have three types of vehicles:\n\n🛴 Gyroscooter - $15/hour\n🚲 eBike - $12/hour\n🛹 Segway - $20/hour\n\nWould you like me to check availability in your area?', timestamp: '10:31 AM' },
        { id: 5, type: 'user', text: 'Yes, check downtown area', timestamp: '10:32 AM' },
        { id: 6, type: 'bot', text: 'Great! I found several available vehicles in the downtown area. You can view them in our catalog or I can help you with a specific type. What would you prefer?', timestamp: '10:32 AM' },
        { id: 7, type: 'user', text: 'Show me eBikes', timestamp: '10:33 AM' },
        { id: 8, type: 'bot', text: 'Perfect! We have 3 eBikes available in downtown:\n\n1. EcoRide Electric - $12/hour (92% battery)\n2. PowerBike Max - $18/hour (88% battery)\n3. Urban Cruiser - $14/hour (76% battery)\n\nWould you like to book one of these?', timestamp: '10:35 AM' }
      ]
    },
    {
      id: 2,
      date: '2025-01-14',
      time: '2:15 PM',
      duration: '3 minutes',
      messageCount: 6,
      topic: 'Access Code',
      messages: [
        { id: 1, type: 'user', text: 'I need my access code for booking DAL123456', timestamp: '2:15 PM' },
        { id: 2, type: 'bot', text: 'Let me retrieve your access code for booking reference DAL123456.', timestamp: '2:15 PM' },
        { id: 3, type: 'bot', text: 'Here are your booking details:\n\nVehicle: Urban Glider Pro (Gyroscooter)\nAccess Code: 7429\nDuration: 2 hours\nLocation: Downtown Plaza\n\nYour vehicle is ready for use!', timestamp: '2:16 PM' },
        { id: 4, type: 'user', text: 'How do I unlock it?', timestamp: '2:16 PM' },
        { id: 5, type: 'bot', text: 'To unlock your vehicle:\n\n1. Approach the scooter\n2. Enter the access code: 7429\n3. Press the unlock button\n4. Wait for the green light\n5. You\'re ready to ride!\n\nHave a safe trip!', timestamp: '2:17 PM' },
        { id: 6, type: 'user', text: 'Thank you!', timestamp: '2:18 PM' }
      ]
    },
    {
      id: 3,
      date: '2025-01-13',
      time: '9:45 AM',
      duration: '7 minutes',
      messageCount: 12,
      topic: 'Registration Support',
      messages: [
        { id: 1, type: 'user', text: 'I\'m having trouble with registration', timestamp: '9:45 AM' },
        { id: 2, type: 'bot', text: 'I\'m here to help with your registration! What specific issue are you experiencing?', timestamp: '9:45 AM' },
        { id: 3, type: 'user', text: 'The Caesar cipher challenge is confusing', timestamp: '9:46 AM' },
        { id: 4, type: 'bot', text: 'I understand! The Caesar cipher is part of our security system. It\'s a puzzle where each letter is shifted by a certain number of positions in the alphabet. Would you like me to explain how it works?', timestamp: '9:46 AM' },
        { id: 5, type: 'user', text: 'Yes please', timestamp: '9:47 AM' },
        { id: 6, type: 'bot', text: 'Here\'s how Caesar cipher works:\n\n1. Each letter is shifted by a fixed number (the key)\n2. For example, with shift 3: A becomes D, B becomes E, etc.\n3. You need to decode the message by shifting back\n4. Spaces remain unchanged\n\nThe system will tell you the shift number to use!', timestamp: '9:47 AM' }
      ]
    }
  ];

  useEffect(() => {
    // Simulate loading chat history
    setTimeout(() => {
      setChatSessions(mockChatHistory);
      setIsLoading(false);
    }, 1000);
  }, []);

  const filteredSessions = chatSessions.filter(session => {
    const matchesSearch = session.topic.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         session.messages.some(msg => 
                           msg.text.toLowerCase().includes(searchTerm.toLowerCase())
                         );
    
    const matchesDate = filterDate === 'all' || 
                       (filterDate === 'today' && session.date === '2025-01-15') ||
                       (filterDate === 'week' && ['2025-01-15', '2025-01-14', '2025-01-13'].includes(session.date)) ||
                       (filterDate === 'month' && session.date.startsWith('2025-01'));
    
    return matchesSearch && matchesDate;
  });

  const clearHistory = () => {
    if (window.confirm('Are you sure you want to clear all chat history? This action cannot be undone.')) {
      setChatSessions([]);
      setSelectedSession(null);
    }
  };

  const exportHistory = () => {
    const dataStr = JSON.stringify(chatSessions, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `dalscooter-chat-history-${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
        <div className="container mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-white">Loading chat history...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
      <div className="container mx-auto px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Chat History
            </span>
          </h1>
          <p className="text-gray-400">View your previous conversations with DAL Assistant</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Panel - Session List */}
          <div className="lg:col-span-1">
            <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
              {/* Search and Filters */}
              <div className="p-6 border-b border-slate-600/20">
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={20} />
                    <input
                      type="text"
                      placeholder="Search conversations..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <Filter className="text-gray-500" size={20} />
                    <select
                      value={filterDate}
                      onChange={(e) => setFilterDate(e.target.value)}
                      className="flex-1 px-3 py-2 bg-slate-800/50 border border-slate-600 rounded-lg text-white text-sm"
                    >
                      <option value="all">All Time</option>
                      <option value="today">Today</option>
                      <option value="week">This Week</option>
                      <option value="month">This Month</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Session List */}
              <div className="max-h-96 overflow-y-auto">
                {filteredSessions.length > 0 ? (
                  filteredSessions.map((session) => (
                    <div
                      key={session.id}
                      onClick={() => setSelectedSession(session)}
                      className={`p-4 cursor-pointer transition-all duration-300 border-b border-slate-600/20 hover:bg-slate-700/30 ${
                        selectedSession?.id === session.id ? 'bg-purple-500/10 border-l-4 border-l-purple-500' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-white text-sm">{session.topic}</h4>
                        <span className="text-xs text-gray-400">{session.time}</span>
                      </div>
                      <p className="text-xs text-gray-400 mb-2">{session.date}</p>
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <span>{session.messageCount} messages</span>
                        <span>{session.duration}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center">
                    <div className="text-4xl mb-4">💬</div>
                    <p className="text-gray-400">No conversations found</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-4 border-t border-slate-600/20">
                <div className="flex space-x-2">
                  <button
                    onClick={exportHistory}
                    className="flex-1 flex items-center justify-center space-x-2 py-2 px-3 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30 transition-colors text-sm"
                  >
                    <Download size={16} />
                    <span>Export</span>
                  </button>
                  <button
                    onClick={clearHistory}
                    className="flex-1 flex items-center justify-center space-x-2 py-2 px-3 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors text-sm"
                  >
                    <Trash2 size={16} />
                    <span>Clear</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Conversation View */}
          <div className="lg:col-span-2">
            <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 h-[600px] flex flex-col">
              {selectedSession ? (
                <>
                  {/* Conversation Header */}
                  <div className="p-6 border-b border-slate-600/20">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xl font-bold text-white">{selectedSession.topic}</h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-400 mt-1">
                          <span className="flex items-center space-x-1">
                            <Clock size={16} />
                            <span>{selectedSession.date} at {selectedSession.time}</span>
                          </span>
                          <span>{selectedSession.duration}</span>
                          <span>{selectedSession.messageCount} messages</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {selectedSession.messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`flex items-start space-x-3 max-w-[80%] ${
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
                              : 'bg-slate-700/50 border border-slate-600/20 text-gray-100'
                          }`}>
                            <p className="text-sm whitespace-pre-line">{message.text}</p>
                            <span className="text-xs opacity-70 mt-1 block">
                              {message.timestamp}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-6xl mb-4">💬</div>
                    <h3 className="text-xl font-bold text-white mb-2">Select a Conversation</h3>
                    <p className="text-gray-400">Choose a chat session from the left to view the conversation</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatHistory;