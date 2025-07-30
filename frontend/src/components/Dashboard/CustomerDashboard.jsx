import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, Battery, Star, ChevronRight, Activity, CreditCard, Bell, TrendingUp, AlertCircle, CheckCircle, MessageCircle } from 'lucide-react';
import { getUserBookings, getNotifications } from '../../services/apiService';

const CustomerDashboard = ({ user }) => {
  const [activeBookings, setActiveBookings] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [stats, setStats] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadDashboardData();
    
    const interval = setInterval(() => {
      console.log('Auto-refreshing dashboard to check for expired bookings...');
      loadDashboardData();
    }, 120000);
    
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Load user bookings
      const bookingsResponse = await getUserBookings();
      const bookings = bookingsResponse.bookings || bookingsResponse || [];
      console.log('Dashboard - Loaded bookings:', bookings);
      
      const activeBookings = bookings.filter(booking => 
        booking.status === 'active' || booking.status === 'pending'
      );
      setActiveBookings(activeBookings);
      
      try {
        const userNotifications = await getNotifications();
        setNotifications(userNotifications || []);
      } catch (error) {
        console.log('Notifications not available:', error);
        setNotifications([]);
      }
      
      // Calculate stats from bookings
      const completedBookings = bookings.filter(b => b.status === 'completed');
      const stats = {
        totalTrips: completedBookings.length,
        totalDistance: completedBookings.reduce((sum, b) => sum + (parseFloat(b.durationHours) || 0), 0),
        totalSpent: completedBookings.reduce((sum, b) => sum + (parseFloat(b.totalCost) || 0), 0),
        favoriteVehicle: getMostUsedVehicleType(completedBookings)
      };
      setStats(stats);
      
      // Generate recent activity from bookings
      const recentActivity = bookings
        .slice(0, 5)
        .map((booking, index) => ({
          id: index + 1,
          type: getActivityType(booking.status),
          title: getActivityTitle(booking.status),
          description: `${booking.bike?.name || 'Vehicle'} - ${booking.bike?.location || 'Unknown location'}`,
          time: formatTimeAgo(booking.createdAt),
          icon: getActivityIcon(booking.status)
        }));
      setRecentActivity(recentActivity);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setMessage({ type: 'error', text: 'Failed to load dashboard data. Please try again.' });
      // Set empty states on error
      setActiveBookings([]);
      setStats({
        totalTrips: 0,
        totalDistance: 0,
        totalSpent: 0,
        favoriteVehicle: 'None'
      });
      setRecentActivity([]);
    } finally {
      setIsLoading(false);
    }
  };

  const getMostUsedVehicleType = (bookings) => {
    if (bookings.length === 0) return 'None';
    const typeCounts = {};
    bookings.forEach(booking => {
      const type = booking.bike?.type || 'Unknown';
      typeCounts[type] = (typeCounts[type] || 0) + 1;
    });
    return Object.keys(typeCounts).reduce((a, b) => typeCounts[a] > typeCounts[b] ? a : b);
  };

  const getActivityType = (status) => {
    switch (status) {
      case 'completed': return 'booking_completed';
      case 'active': return 'booking_active';
      case 'pending': return 'booking_pending';
      case 'cancelled': return 'booking_cancelled';
      default: return 'booking_other';
    }
  };

  const getActivityTitle = (status) => {
    switch (status) {
      case 'completed': return 'Trip completed';
      case 'active': return 'Trip in progress';
      case 'pending': return 'Booking pending';
      case 'cancelled': return 'Booking cancelled';
      default: return 'Booking updated';
    }
  };

  const getActivityIcon = (status) => {
    switch (status) {
      case 'completed': return;
      case 'active': return;
      case 'pending': return;
      case 'cancelled': return;
      default: return;
    }
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Unknown time';
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Less than an hour ago';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    return `${Math.floor(diffInHours / 24)} days ago`;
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

  const formatTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (error) {
      return 'N/A';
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

  const unreadNotifications = notifications.filter(n => !n.read).length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
        <div className="container mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-white text-lg">Loading your dashboard...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
      <div className="container mx-auto px-6 lg:px-8">
        {/* Welcome Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
              Welcome back, <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                {user.firstName || user.username}!
              </span>
            </h1>
            <p className="text-gray-400">Here's what's happening with your rides today</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <Link to="/profile/notifications">
              <div className="relative">
                <button className="p-3 bg-slate-800/50 border border-slate-600/20 rounded-xl hover:border-purple-500/30 transition-colors">
                  <Bell className="text-gray-400" size={20} />
                </button>
                {unreadNotifications > 0 && (
                  <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {unreadNotifications}
                  </div>
                )}
              </div>
            </Link>
            
            <Link to="/catalog">
              <button className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 text-white">
                Book Now
              </button>
            </Link>

            <Link to="/support">
              <button className="bg-gradient-to-r from-green-600 to-teal-600 px-6 py-3 rounded-xl font-semibold hover:from-green-700 hover:to-teal-700 transition-all duration-300 text-white">
                Support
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

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                <Activity className="text-white" size={24} />
              </div>
              <TrendingUp className="text-green-400" size={20} />
            </div>
            <div className="text-2xl font-bold text-white mb-1">{stats.totalTrips}</div>
            <div className="text-gray-400 text-sm">Total Trips</div>
          </div>

          <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl flex items-center justify-center">
                <MapPin className="text-white" size={24} />
              </div>
              <TrendingUp className="text-green-400" size={20} />
            </div>
            <div className="text-2xl font-bold text-white mb-1">{stats.totalDistance.toFixed(1)} hrs</div>
            <div className="text-gray-400 text-sm">Total Time</div>
          </div>

          <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <CreditCard className="text-white" size={24} />
              </div>
              <TrendingUp className="text-green-400" size={20} />
            </div>
            <div className="text-2xl font-bold text-white mb-1">${stats.totalSpent.toFixed(2)}</div>
            <div className="text-gray-400 text-sm">Total Spent</div>
          </div>

          <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                <Star className="text-white" size={24} />
              </div>
            </div>
            <div className="text-2xl font-bold text-white mb-1">{stats.favoriteVehicle}</div>
            <div className="text-gray-400 text-sm">Favorite Type</div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Active Bookings */}
          <div className="lg:col-span-2">
            <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
              <div className="p-6 border-b border-slate-600/20">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white">Active Bookings</h2>
                  <Link to="/bookings" className="text-purple-400 hover:text-purple-300 text-sm flex items-center">
                    View All <ChevronRight size={16} className="ml-1" />
                  </Link>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {activeBookings.length > 0 ? (
                  activeBookings.slice(0, 3).map((booking) => (
                    <div key={booking.bookingId} className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/20">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-12 h-12 bg-gradient-to-r ${getVehicleColor(booking.bike?.type)} rounded-xl flex items-center justify-center text-xl`}>
                            {getVehicleEmoji(booking.bike?.type)}
                          </div>
                          <div>
                            <h3 className="font-semibold text-white">{booking.bike?.name || 'Vehicle'}</h3>
                            <p className="text-sm text-gray-400">{booking.bike?.location || 'Location not specified'}</p>
                          </div>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(booking.status)}`}>
                          {booking.status}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-gray-400">Start</div>
                          <div className="text-white font-medium">
                            {formatTime(booking.startDate)}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-400">Duration</div>
                          <div className="text-white font-medium">{booking.durationHours}h</div>
                        </div>
                        <div>
                          <div className="text-gray-400">Access Code</div>
                          <div className="text-purple-400 font-mono font-bold">{booking.accessCode || 'Pending'}</div>
                        </div>
                        <div>
                          <div className="text-gray-400">Cost</div>
                          <div className="text-green-400 font-medium">${booking.totalCost}</div>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-slate-600/20 flex items-center justify-between">
                        <div className="text-lg font-bold text-white">${booking.totalCost}</div>
                        <Link to="/bookings" className="px-4 py-2 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600/30 transition-colors text-sm">
                          View Details
                        </Link>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <Calendar size={32} className="text-purple-400 mb-4 mx-auto" />
                    <h3 className="text-lg font-semibold text-white mb-2">No Active Bookings</h3>
                    <p className="text-gray-400 mb-4">Ready for your next adventure?</p>
                    <Link to="/catalog">
                      <button className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 text-white">
                        Book a Ride
                      </button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Notifications */}
            <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
              <div className="p-4 border-b border-slate-600/20">
                <h3 className="font-semibold text-white">Notifications</h3>
              </div>
              <div className="p-4 space-y-3 max-h-64 overflow-y-auto">
                {notifications.slice(0, 3).map((notification) => (
                  <div key={notification.id} className={`p-3 rounded-lg border ${!notification.read ? 'bg-purple-500/10 border-purple-500/30' : 'bg-slate-700/30 border-slate-600/20'}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-white">{notification.title}</h4>
                        <p className="text-xs text-gray-400 mt-1">{notification.message}</p>
                      </div>
                      <span className="text-xs text-gray-500">{notification.time}</span>
                    </div>
                  </div>
                ))}
                {notifications.length > 3 && (
                  <Link to="/profile/notifications" className="block text-center text-purple-400 hover:text-purple-300 text-sm mt-3">
                    View all notifications
                  </Link>
                )}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
              <div className="p-4 border-b border-slate-600/20">
                <h3 className="font-semibold text-white">Recent Activity</h3>
              </div>
              <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start space-x-3">
                    <div className="text-lg">{activity.icon}</div>
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-white">{activity.title}</h4>
                      <p className="text-xs text-gray-400">{activity.description}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs text-gray-500">{activity.time}</span>
                        {activity.amount && (
                          <span className="text-xs font-medium text-green-400">{activity.amount}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 p-4">
              <h3 className="font-semibold text-white mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link to="/catalog">
                  <button className="w-full flex items-center space-x-3 p-3 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600/30 transition-colors">
                    <Calendar size={20} />
                    <span>Book New Ride</span>
                    <ChevronRight size={16} className="ml-auto" />
                  </button>
                </Link>
                
                <Link to="/bookings/history">
                  <button className="w-full flex items-center space-x-3 p-3 bg-slate-700/50 text-gray-300 rounded-lg hover:bg-slate-600/50 transition-colors">
                    <Clock size={20} />
                    <span>View History</span>
                    <ChevronRight size={16} className="ml-auto" />
                  </button>
                </Link>
                
                <Link to="/support">
                  <button className="w-full flex items-center space-x-3 p-3 bg-slate-700/50 text-gray-300 rounded-lg hover:bg-slate-600/50 transition-colors">
                    <MessageCircle size={20} />
                    <span>Get Support</span>
                    <ChevronRight size={16} className="ml-auto" />
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Summary */}
        <div className="mt-8">
          <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">This Month's Summary</h2>
              <Link to="/analytics" className="text-purple-400 hover:text-purple-300 text-sm flex items-center">
                View Details <ChevronRight size={16} className="ml-1" />
              </Link>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-400 mb-2">{stats.thisMonth.trips}</div>
                <div className="text-gray-400">Trips Completed</div>
                <div className="text-sm text-green-400 mt-1">+3 from last month</div>
              </div>
              
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-400 mb-2">{stats.thisMonth.distance} km</div>
                <div className="text-gray-400">Distance Traveled</div>
                <div className="text-sm text-green-400 mt-1">+12.3 km from last month</div>
              </div>
              
              <div className="text-center">
                <div className="text-3xl font-bold text-green-400 mb-2">${stats.thisMonth.spent}</div>
                <div className="text-gray-400">Total Spent</div>
                <div className="text-sm text-gray-400 mt-1">Average: ${(stats.thisMonth.spent / stats.thisMonth.trips).toFixed(2)} per trip</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;