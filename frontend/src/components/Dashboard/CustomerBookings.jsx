import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, Battery, Star, ChevronRight, Activity, CreditCard, Bell, TrendingUp, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react';
import { getUserBookings, cancelBooking, getAllBikes } from '../../services/apiService';
import { getBookingConflictMessage, isNetworkError, getNetworkErrorMessage } from '../../utils/errorMessages';

const CustomerBookings = ({ user }) => {
  const [activeBookings, setActiveBookings] = useState([]);
  const [bookingHistory, setBookingHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('active');

  useEffect(() => {
    loadBookings();
    
    // Set up auto-refresh every 60 seconds to check for expired bookings
    const interval = setInterval(() => {
      console.log('Auto-refreshing bookings to check for expired ones...');
      loadBookings();
    }, 60000); // 60 seconds
    
    return () => clearInterval(interval);
  }, []);

  const loadBookings = async () => {
    try {
      setIsLoading(true);
      
      // Load user bookings - this will also trigger auto-update of expired bookings
      const bookingsResponse = await getUserBookings();
      const bookings = bookingsResponse.bookings || bookingsResponse || [];
      console.log('Loaded bookings:', bookings);
      
      // Separate active bookings and history
      const activeBookings = bookings.filter(booking => 
        booking.status === 'active' || booking.status === 'pending'
      );
      const completedBookings = bookings.filter(booking => 
        booking.status === 'completed' || booking.status === 'cancelled'
      );
      
      setActiveBookings(activeBookings);
      setBookingHistory(completedBookings);
      
      // Also refresh bikes data to ensure expired bikes show as available
      try {
        await getAllBikes(); // This will refresh the bikes cache
      } catch (error) {
        console.log('Could not refresh bikes data:', error);
      }
      
    } catch (error) {
      console.error('Error loading bookings:', error);
      setMessage({ type: 'error', text: 'Failed to load bookings. Please try again.' });
      setActiveBookings([]);
      setBookingHistory([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await cancelBooking(bookingId);
      setMessage({ type: 'success', text: 'Booking cancelled successfully.' });
      // Reload bookings
      await loadBookings();
    } catch (error) {
      console.error('Error cancelling booking:', error);
      
      // Handle network errors
      if (isNetworkError(error)) {
        setMessage({ type: 'error', text: getNetworkErrorMessage() });
      } else {
        // Handle booking-specific errors
        setMessage({ type: 'error', text: getBookingConflictMessage(error) });
      }
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (error) {
      return 'N/A';
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (error) {
      return 'N/A';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'completed': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'cancelled': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getVehicleColor = (type) => {
    switch (type) {
      case 'gyroscooter': return 'from-purple-500 to-pink-500';
      case 'ebike': return 'from-blue-500 to-cyan-500';
      case 'segway': return 'from-green-500 to-teal-500';
      case 'scooter': return 'from-orange-500 to-red-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getVehicleEmoji = (type) => {
    switch (type) {
      case 'gyroscooter': return '🛴';
      case 'ebike': return '🚲';
      case 'segway': return '🛹';
      case 'scooter': return '🛵';
      default: return '🚀';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
        <div className="container mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-white text-lg">Loading your bookings...</p>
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
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center space-x-4 mb-2">
              <Link to="/dashboard" className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors">
                <ArrowLeft className="text-gray-400" size={20} />
              </Link>
              <h1 className="text-3xl lg:text-4xl font-bold text-white">
                My <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Bookings
                </span>
              </h1>
            </div>
            <p className="text-gray-400">Manage your current and past bookings</p>
          </div>
          
          <div className="flex space-x-3">
            <button 
              onClick={loadBookings}
              className="px-4 py-3 bg-slate-700/50 text-gray-300 rounded-xl hover:bg-slate-600/50 transition-colors"
              title="Refresh bookings"
            >
              🔄
            </button>
            <Link to="/catalog">
              <button className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 text-white">
                Book New Ride
              </button>
            </Link>
          </div>
        </div>

        {/* Message Display */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-xl border flex items-center space-x-3 ${
            message.type === 'success' 
              ? 'bg-green-500/20 text-green-400 border-green-500/30' 
              : 'bg-red-500/20 text-red-400 border-red-500/30'
          }`}>
            {message.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
            <span>{message.text}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex space-x-1 mb-8 bg-slate-800/30 p-1 rounded-xl border border-slate-600/20">
          <button
            onClick={() => setActiveTab('active')}
            className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
              activeTab === 'active'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-slate-700/30'
            }`}
          >
            Active Bookings ({activeBookings.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
              activeTab === 'history'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-slate-700/30'
            }`}
          >
            History ({bookingHistory.length})
          </button>
        </div>

        {/* Active Bookings Tab */}
        {activeTab === 'active' && (
          <div className="grid gap-6">
            {activeBookings.length > 0 ? (
              activeBookings.map((booking) => (
                <div key={booking.bookingId} className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-4">
                      <div className={`w-16 h-16 bg-gradient-to-r ${getVehicleColor(booking.bike?.type)} rounded-2xl flex items-center justify-center text-2xl`}>
                        {getVehicleEmoji(booking.bike?.type)}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">{booking.bike?.name || 'Vehicle'}</h3>
                        <p className="text-gray-400">{booking.bike?.location || 'Location not specified'}</p>
                        <div className={`inline-flex px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(booking.status)} mt-2`}>
                          {booking.status}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-purple-400">${booking.totalCost}</div>
                      <div className="text-gray-400">Total Cost</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                    <div className="text-center p-4 bg-slate-700/30 rounded-xl">
                      <Calendar className="text-purple-400 mb-2 mx-auto" size={24} />
                      <div className="text-white font-medium">{formatDate(booking.startDate)}</div>
                      <div className="text-gray-400 text-sm">Start Date</div>
                      <div className="text-purple-400 font-medium mt-1">{formatTime(booking.startDate)}</div>
                    </div>
                    
                    <div className="text-center p-4 bg-slate-700/30 rounded-xl">
                      <Calendar className="text-blue-400 mb-2 mx-auto" size={24} />
                      <div className="text-white font-medium">{formatDate(booking.endDate)}</div>
                      <div className="text-gray-400 text-sm">End Date</div>
                      <div className="text-blue-400 font-medium mt-1">{formatTime(booking.endDate)}</div>
                    </div>
                    
                    <div className="text-center p-4 bg-slate-700/30 rounded-xl">
                      <Clock className="text-green-400 mb-2 mx-auto" size={24} />
                      <div className="text-white font-medium">{booking.durationHours}h</div>
                      <div className="text-gray-400 text-sm">Duration</div>
                    </div>
                    
                    <div className="text-center p-4 bg-slate-700/30 rounded-xl">
                      <Star className="text-yellow-400 mb-2 mx-auto" size={24} />
                      <div className="text-white font-medium font-mono">{booking.accessCode || 'Pending'}</div>
                      <div className="text-gray-400 text-sm">Access Code</div>
                    </div>
                  </div>

                  {booking.status === 'pending' && (
                    <div className="flex space-x-4">
                      <button 
                        onClick={() => handleCancelBooking(booking.bookingId)}
                        className="px-6 py-3 bg-red-600/20 text-red-400 rounded-xl hover:bg-red-600/30 transition-colors border border-red-500/30"
                      >
                        Cancel Booking
                      </button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-16 bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20">
                <Calendar size={64} className="text-purple-400 mb-6 mx-auto" />
                <h3 className="text-2xl font-bold text-white mb-4">No Active Bookings</h3>
                <p className="text-gray-400 mb-6">Ready for your next adventure?</p>
                <Link to="/catalog">
                  <button className="bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-4 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 text-white">
                    Book a Ride
                  </button>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            {bookingHistory.length > 0 ? (
              bookingHistory.map((booking) => (
                <div key={booking.bookingId} className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`w-12 h-12 bg-gradient-to-r ${getVehicleColor(booking.bike?.type)} rounded-xl flex items-center justify-center text-lg`}>
                        {getVehicleEmoji(booking.bike?.type)}
                      </div>
                      <div>
                        <h4 className="font-semibold text-white">{booking.bike?.name || 'Vehicle'}</h4>
                        <p className="text-sm text-gray-400">{formatDate(booking.startDate)} • {booking.durationHours}h</p>
                        <p className="text-sm text-gray-400">{booking.bike?.location || 'Unknown location'}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className={`px-3 py-1 rounded-full text-sm border ${getStatusColor(booking.status)}`}>
                        {booking.status}
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-white">${booking.totalCost}</div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-16 bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20">
                <Clock size={64} className="text-gray-400 mb-6 mx-auto" />
                <h3 className="text-2xl font-bold text-white mb-4">No Booking History</h3>
                <p className="text-gray-400">Your completed rides will appear here</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerBookings;
