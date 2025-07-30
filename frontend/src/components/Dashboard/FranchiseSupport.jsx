import React, { useState, useEffect } from 'react';
import { MessageCircle, Send, X, Clock, CheckCircle, AlertCircle, User, MessageSquare, Filter, RefreshCw } from 'lucide-react';
import { getConversations, getMessages, sendReply, closeConversation } from '../../services/apiService';

const FranchiseSupport = ({ user }) => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [filter, setFilter] = useState('all'); // all, open, closed
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    loadConversations();
    
    // Auto-refresh every 30 seconds if enabled
    let interval;
    if (autoRefresh) {
      interval = setInterval(() => {
        loadConversations();
        if (selectedConversation) {
          loadMessages(selectedConversation.conversationId);
        }
      }, 30000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, filter]);

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.conversationId);
    }
  }, [selectedConversation]);

  const loadConversations = async () => {
    try {
      setIsLoading(true);
      const response = await getConversations(null, user.userId, filter === 'all' ? null : filter);
      setConversations(response || []);
    } catch (error) {
      console.error('Error loading conversations:', error);
      setMessage({ type: 'error', text: 'Failed to load conversations' });
    } finally {
      setIsLoading(false);
    }
  };

  const loadMessages = async (conversationId) => {
    try {
      const response = await getMessages(conversationId);
      setMessages(response || []);
    } catch (error) {
      console.error('Error loading messages:', error);
      setMessage({ type: 'error', text: 'Failed to load messages' });
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      setIsSending(true);
      await sendReply({
        conversationId: selectedConversation.conversationId,
        message: newMessage.trim(),
        sender: 'franchise'
      });

      setNewMessage('');
      // Reload messages to show the new one
      await loadMessages(selectedConversation.conversationId);
      // Reload conversations to update status
      await loadConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      setMessage({ type: 'error', text: 'Failed to send message' });
    } finally {
      setIsSending(false);
    }
  };

  const handleCloseConversation = async () => {
    if (!selectedConversation) return;

    try {
      await closeConversation({
        conversationId: selectedConversation.conversationId,
        closer: 'franchise'
      });

      setSelectedConversation(null);
      setMessages([]);
      await loadConversations();
      setMessage({ type: 'success', text: 'Conversation closed successfully' });
    } catch (error) {
      console.error('Error closing conversation:', error);
      setMessage({ type: 'error', text: 'Failed to close conversation' });
    }
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status) => {
    return status === 'open' ? 'text-green-500' : 'text-gray-500';
  };

  const getStatusIcon = (status) => {
    return status === 'open' ? <AlertCircle size={16} /> : <CheckCircle size={16} />;
  };

  const getPriorityColor = (conversation) => {
    // Simple priority based on creation time and status
    if (conversation.status === 'open') {
      const hoursSinceCreation = (Date.now() - new Date(conversation.createdAt).getTime()) / (1000 * 60 * 60);
      if (hoursSinceCreation > 24) return 'border-l-4 border-l-red-500';
      if (hoursSinceCreation > 2) return 'border-l-4 border-l-orange-500';
      return 'border-l-4 border-l-green-500';
    }
    return '';
  };

  const filteredConversations = conversations.filter(conversation => {
    if (filter === 'all') return true;
    return conversation.status === filter;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Support Management</h1>
        <p className="text-gray-300">Manage customer support tickets and conversations</p>
      </div>

      {message.text && (
        <div className={`mb-4 p-4 rounded-lg ${
          message.type === 'error' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
          'bg-green-500/20 text-green-400 border border-green-500/30'
        }`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Conversations List */}
        <div className="lg:col-span-1">
          <div className="bg-white/5 backdrop-blur-sm rounded-lg border border-white/10 p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-white flex items-center">
                <MessageCircle className="mr-2" size={20} />
                Tickets
              </h2>
              <button
                onClick={loadConversations}
                className="p-1 hover:bg-white/10 rounded transition-colors"
                title="Refresh"
              >
                <RefreshCw size={16} className="text-gray-400" />
              </button>
            </div>

            {/* Filter Controls */}
            <div className="mb-4">
              <div className="flex items-center mb-2">
                <Filter size={16} className="text-gray-400 mr-2" />
                <span className="text-sm text-gray-400">Filter:</span>
              </div>
              <div className="flex space-x-1">
                {['all', 'open', 'closed'].map((filterOption) => (
                  <button
                    key={filterOption}
                    onClick={() => setFilter(filterOption)}
                    className={`px-2 py-1 text-xs rounded ${
                      filter === filterOption
                        ? 'bg-purple-500 text-white'
                        : 'bg-white/10 text-gray-400 hover:bg-white/20'
                    }`}
                  >
                    {filterOption.charAt(0).toUpperCase() + filterOption.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto-refresh toggle */}
            <div className="mb-4 flex items-center">
              <input
                type="checkbox"
                id="autoRefresh"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="mr-2"
              />
              <label htmlFor="autoRefresh" className="text-sm text-gray-400">
                Auto-refresh
              </label>
            </div>
            
            {filteredConversations.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <MessageSquare className="mx-auto mb-2" size={32} />
                <p>No {filter === 'all' ? '' : filter} tickets</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredConversations.map((conversation) => (
                  <div
                    key={conversation.conversationId}
                    onClick={() => setSelectedConversation(conversation)}
                    className={`p-3 rounded-lg cursor-pointer transition-all ${getPriorityColor(conversation)} ${
                      selectedConversation?.conversationId === conversation.conversationId
                        ? 'bg-purple-500/20 border border-purple-500/30'
                        : 'bg-white/5 hover:bg-white/10 border border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-400">Booking: {conversation.bookingRef}</span>
                      <div className={`flex items-center ${getStatusColor(conversation.status)}`}>
                        {getStatusIcon(conversation.status)}
                        <span className="ml-1 text-xs capitalize">{conversation.status}</span>
                      </div>
                    </div>
                    <div className="text-white text-sm">
                      Customer: {conversation.userId}
                    </div>
                    <div className="text-gray-400 text-xs mt-1">
                      {formatTime(conversation.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Messages Area */}
        <div className="lg:col-span-3">
          <div className="bg-white/5 backdrop-blur-sm rounded-lg border border-white/10 h-[600px] flex flex-col">
            {selectedConversation ? (
              <>
                {/* Header */}
                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                  <div>
                    <h3 className="text-white font-semibold">
                      Booking: {selectedConversation.bookingRef}
                    </h3>
                    <p className="text-gray-400 text-sm">
                      Customer: {selectedConversation.userId}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className={`flex items-center ${getStatusColor(selectedConversation.status)}`}>
                      {getStatusIcon(selectedConversation.status)}
                      <span className="ml-1 text-sm capitalize">{selectedConversation.status}</span>
                    </div>
                    {selectedConversation.status === 'open' && (
                      <button
                        onClick={handleCloseConversation}
                        className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition-colors"
                      >
                        Close Ticket
                      </button>
                    )}
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center text-gray-400 py-8">
                      <MessageCircle className="mx-auto mb-2" size={32} />
                      <p>No messages yet</p>
                    </div>
                  ) : (
                    messages.map((msg, index) => (
                      <div
                        key={index}
                        className={`flex ${msg.sender === 'franchise' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-xs lg:max-w-md p-3 rounded-lg ${
                            msg.sender === 'franchise'
                              ? 'bg-purple-500/20 text-white'
                              : 'bg-white/10 text-white'
                          }`}
                        >
                          <div className="flex items-center mb-1">
                            <User size={14} className="mr-1" />
                            <span className="text-xs text-gray-400 capitalize">
                              {msg.sender === 'franchise' ? 'You' : 'Customer'}
                            </span>
                          </div>
                          <p className="text-sm">{msg.message}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {formatTime(msg.timestamp)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Message Input */}
                {selectedConversation.status === 'open' && (
                  <div className="p-4 border-t border-white/10">
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Type your reply..."
                        className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
                        disabled={isSending}
                      />
                      <button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || isSending}
                        className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {isSending ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <Send size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <MessageCircle className="mx-auto mb-4" size={48} />
                  <p>Select a ticket to view messages</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FranchiseSupport;