import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, Battery, Star, ChevronRight, Activity, CreditCard, Bell, TrendingUp } from 'lucide-react';

const CustomerDashboard = ({ user }) => {
  const [activeBookings, setActiveBookings] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [stats, setStats] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const mockActiveBookings = [
    {
      id: 'DAL123456',
      vehicleName: 'Urban Glider Pro',
      vehicleType: 'gyroscooter',
      vehicleImage: '🛴',
      startTime: '2025-01-15T14:30:00',
      endTime: '2025-01-15T16:30:00',
      location: 'Downtown Plaza',
      accessCode: '7429',
      status: 'active',
      battery: 85,
      totalCost: 30,
      duration: '2 hours'
    },
    {
      id: 'DAL789012',
      vehicleName: 'EcoRide Electric',
      vehicleType: 'ebike',
      vehicleImage: '🚲',
      startTime: '2025-01-15T18:00:00',
      endTime: '2025-01-15T20:00:00',
      location: 'University Campus',
      accessCode: '3856',
      status: 'upcoming',
      battery: 92,
      totalCost: 24,
      duration: '2 hours'
    }
  ];

  const mockRecentActivity = [
    {
      id: 1,
      type: 'booking_completed',
      title: 'Trip completed',
      description: 'PowerBike Max - University to Downtown',
      time: '2 hours ago',
      icon: '✅',
      amount: '$18.00'
    },
    {
      id: 2,
      type: 'feedback_submitted',
      title: 'Feedback submitted',
      description: 'Rated Urban Glider Pro - 5 stars',
      time: '1 day ago',
      icon: '⭐',
      amount: null
    },
    {
      id: 3,
      type: 'booking_created',
      title: 'New booking',
      description: 'Segway Elite reserved for tomorrow',
      time: '2 days ago',
      icon: '📅',
      amount: '$40.00'
    },
    {
      id: 4,
      type: 'payment_processed',
      title: 'Payment processed',
      description: 'Automatic payment for last trip',
      time: '3 days ago',
      icon: '💳',
      amount: '$15.00'
    }
  ];

  const mockStats = {
    totalTrips: 23,
    totalDistance: 127.5,
    totalSaved: 89.20,
    favoriteVehicle: 'eBike',
    thisMonth: {
      trips: 8,
      distance: 45.2,
      spent: 156.50
    }
  };

  const mockNotifications = [
    {
      id: 1,
      type: 'booking_reminder',
      title: 'Upcoming booking reminder',
      message: 'Your EcoRide Electric booking starts in 30 minutes',
      time: '30 min',
      read: false,
      priority: 'high'
    },
    {
      id: 2,
      type: 'maintenance',
      title: 'Vehicle maintenance complete',
      message: 'Your favorite Urban Glider Pro is back in service',
      time: '2 hours',
      read: false,
      priority: 'medium'
    },
    {
      id: 3,
      type: 'promotion',
      title: 'Weekend discount available',
      message: '20% off all Segway rentals this weekend',
      time: '1 day',
      read: true,
      priority: 'low'
    }
  ];

  useEffect(() => {
    // Simulate loading data
    setTimeout(() => {
      setActiveBookings(mockActiveBookings);
      setRecentActivity(mockRecentActivity);
      setStats(mockStats);
      setNotifications(mockNotifications);
      setIsLoading(false);
    }, 1500);
  }, []);

  const getVehicleColor = (type) => {
    switch (type) {
      case 'gyroscooter': return 'from-purple-500 to-pink-500';
      case 'ebike': return 'from-blue-500 to-cyan-500';
      case 'segway': return 'from-green-500 to-teal-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'upcoming': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'completed': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    }
  };

  const formatTime = (timeString) => {
    return new Date(timeString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
                {user.firstName}!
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
          </div>
        </div>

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
            <div className="text-2xl font-bold text-white mb-1">{stats.totalDistance} km</div>
            <div className="text-gray-400 text-sm">Distance Traveled</div>
          </div>

          <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <CreditCard className="text-white" size={24} />
              </div>
              <TrendingUp className="text-green-400" size={20} />
            </div>
            <div className="text-2xl font-bold text-white mb-1">${stats.totalSaved}</div>
            <div className="text-gray-400 text-sm">Money Saved</div>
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
                  activeBookings.map((booking) => (
                    <div key={booking.id} className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/20">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-12 h-12 bg-gradient-to-r ${getVehicleColor(booking.vehicleType)} rounded-xl flex items-center justify-center text-xl`}>
                            {booking.vehicleImage}
                          </div>
                          <div>
                            <h3 className="font-semibold text-white">{booking.vehicleName}</h3>
                            <p className="text-sm text-gray-400">{booking.location}</p>
                          </div>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(booking.status)}`}>
                          {booking.status}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-gray-400">Time</div>
                          <div className="text-white font-medium">
                            {formatTime(booking.startTime)} - {formatTime(booking.endTime)}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-400">Duration</div>
                          <div className="text-white font-medium">{booking.duration}</div>
                        </div>
                        <div>
                          <div className="text-gray-400">Access Code</div>
                          <div className="text-purple-400 font-mono font-bold">{booking.accessCode}</div>
                        </div>
                        <div>
                          <div className="text-gray-400">Battery</div>
                          <div className="text-green-400 font-medium">{booking.battery}%</div>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-slate-600/20 flex items-center justify-between">
                        <div className="text-lg font-bold text-white">${booking.totalCost}</div>
                        <div className="flex space-x-2">
                          <button className="px-4 py-2 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600/30 transition-colors text-sm">
                            View Details
                          </button>
                          {booking.status === 'upcoming' && (
                            <button className="px-4 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors text-sm">
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-4">📅</div>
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
                    <Bell size={20} />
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