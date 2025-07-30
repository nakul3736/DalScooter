import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Users, DollarSign, Battery, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Clock, MapPin, Bike, MessageCircle } from 'lucide-react';
import BikeManagement from './BikeManagement';
import FranchiseSupport from './FranchiseSupport';
import { getFranchiseBikes, getUserBookings } from '../../services/apiService';

const FranchiseDashboard = ({ user }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('today');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadDashboardData();
  }, [timeRange]);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Load franchise bikes
      const bikes = await getFranchiseBikes();
      
      // Load bookings for revenue calculation
      const bookings = await getUserBookings();
      
      // Calculate dashboard stats
      const activeRentals = bookings.filter(b => b.status === 'active').length;
      const todayBookings = bookings.filter(b => {
        const today = new Date().toDateString();
        return new Date(b.createdAt).toDateString() === today;
      }).length;
      
      const totalRevenue = bookings
        .filter(b => b.status === 'completed')
        .reduce((sum, b) => sum + (b.amount || 0), 0);
      
      const fleetUtilization = bikes.length > 0 
        ? Math.round((bikes.filter(b => b.status === 'active').length / bikes.length) * 100)
        : 0;
      
      const dashboardData = {
        stats: {
          totalRevenue,
          activeRentals,
          totalCustomers: Math.max(bookings.length, 50), // Estimate unique customers
          fleetUtilization,
          todayBookings,
          pendingIssues: bikes.filter(b => b.status === 'maintenance').length
        },
        fleetStatus: bikes.slice(0, 10), // Show first 10 bikes
        recentBookings: bookings.slice(0, 5), // Show recent 5 bookings
        alerts: bikes
          .filter(b => b.battery < 20 || b.status === 'maintenance')
          .map(bike => ({
            id: bike.id,
            type: bike.battery < 20 ? 'low_battery' : 'maintenance',
            title: bike.battery < 20 ? 'Low Battery Alert' : 'Maintenance Required',
            message: `${bike.name} ${bike.battery < 20 ? 'battery low' : 'needs maintenance'}`,
            priority: bike.battery < 10 ? 'high' : 'medium',
            time: 'Recently'
          }))
          .slice(0, 5)
      };
      
      setDashboardData(dashboardData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Set default empty state
      setDashboardData({
        stats: {
          totalRevenue: 0,
          activeRentals: 0,
          totalCustomers: 0,
          fleetUtilization: 0,
          todayBookings: 0,
          pendingIssues: 0
        },
        fleetStatus: [],
        recentBookings: [],
        alerts: []
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'available': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'maintenance': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'offline': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getVehicleIcon = (type) => {
    switch (type) {
      case 'gyroscooter': return <Bike className="text-purple-400" size={20} />;
      case 'ebike': return <Bike className="text-blue-400" size={20} />;
      case 'segway': return <Bike className="text-green-400" size={20} />;
      default: return <Bike className="text-gray-400" size={20} />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-400';
      case 'medium': return 'text-yellow-400';
      case 'low': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
        <div className="container mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-white text-lg">Loading franchise dashboard...</p>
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
            <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
              Franchise Dashboard
            </h1>
            <p className="text-gray-400">Welcome back, {user.firstName}! Here's your fleet overview</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-4 py-2 bg-slate-800/50 border border-slate-600 rounded-lg text-white"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 mb-8 bg-slate-800/30 p-1 rounded-xl border border-slate-600/20">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all duration-300 flex items-center justify-center space-x-2 ${
              activeTab === 'overview'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <BarChart3 size={20} />
            <span>Overview</span>
          </button>
          <button
            onClick={() => setActiveTab('bikes')}
            className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all duration-300 flex items-center justify-center space-x-2 ${
              activeTab === 'bikes'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Bike size={20} />
            <span>Manage Bikes</span>
          </button>
          <button
            onClick={() => setActiveTab('support')}
            className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all duration-300 flex items-center justify-center space-x-2 ${
              activeTab === 'support'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <MessageCircle size={20} />
            <span>Support</span>
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' ? (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
              <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl flex items-center justify-center">
                    <DollarSign className="text-white" size={24} />
                  </div>
                  <TrendingUp className="text-green-400" size={20} />
                </div>
                <div className="text-2xl font-bold text-white mb-1">${dashboardData.stats.totalRevenue.toLocaleString()}</div>
                <div className="text-gray-400 text-sm">Total Revenue</div>
              </div>

              <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                    <Clock className="text-white" size={24} />
                  </div>
                  <TrendingUp className="text-green-400" size={20} />
                </div>
                <div className="text-2xl font-bold text-white mb-1">{dashboardData.stats.activeRentals}</div>
                <div className="text-gray-400 text-sm">Active Rentals</div>
              </div>

              <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <Users className="text-white" size={24} />
                  </div>
                  <TrendingUp className="text-green-400" size={20} />
                </div>
                <div className="text-2xl font-bold text-white mb-1">{dashboardData.stats.totalCustomers.toLocaleString()}</div>
                <div className="text-gray-400 text-sm">Total Customers</div>
              </div>

              <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                    <Battery className="text-white" size={24} />
                  </div>
                </div>
                <div className="text-2xl font-bold text-white mb-1">{dashboardData.stats.fleetUtilization}%</div>
                <div className="text-gray-400 text-sm">Fleet Utilization</div>
              </div>

              <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center">
                    <BarChart3 className="text-white" size={24} />
                  </div>
                  <TrendingUp className="text-green-400" size={20} />
                </div>
                <div className="text-2xl font-bold text-white mb-1">{dashboardData.stats.todayBookings}</div>
                <div className="text-gray-400 text-sm">Today's Bookings</div>
              </div>

              <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <AlertTriangle className="text-white" size={24} />
                  </div>
                </div>
                <div className="text-2xl font-bold text-white mb-1">{dashboardData.stats.pendingIssues}</div>
                <div className="text-gray-400 text-sm">Pending Issues</div>
              </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
              {/* Fleet Status */}
              <div className="lg:col-span-2">
                <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
                  <div className="p-6 border-b border-slate-600/20">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold text-white">Fleet Status</h2>
                      <button 
                        onClick={() => setActiveTab('bikes')}
                        className="text-purple-400 hover:text-purple-300 text-sm"
                      >
                        Manage All
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-slate-700/30">
                        <tr>
                          <th className="text-left p-4 text-gray-300 font-medium">Vehicle</th>
                          <th className="text-left p-4 text-gray-300 font-medium">Status</th>
                          <th className="text-left p-4 text-gray-300 font-medium">Battery</th>
                          <th className="text-left p-4 text-gray-300 font-medium">Location</th>
                          <th className="text-left p-4 text-gray-300 font-medium">Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardData.fleetStatus.map((vehicle) => (
                          <tr key={vehicle.id} className="border-b border-slate-600/20 hover:bg-slate-700/20">
                            <td className="p-4">
                              <div className="flex items-center space-x-3">
                                <div className="text-2xl">{getVehicleIcon(vehicle.type)}</div>
                                <div>
                                  <div className="font-medium text-white">{vehicle.name}</div>
                                  <div className="text-sm text-gray-400">{vehicle.type}</div>
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(vehicle.status)}`}>
                                {vehicle.status}
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center space-x-2">
                                <div className="w-16 bg-slate-600 rounded-full h-2">
                                  <div 
                                    className={`h-2 rounded-full ${vehicle.battery > 50 ? 'bg-green-500' : vehicle.battery > 20 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                    style={{ width: `${vehicle.battery}%` }}
                                  ></div>
                                </div>
                                <span className="text-sm text-white">{vehicle.battery}%</span>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="text-white">{vehicle.location}</div>
                              <div className="text-xs text-gray-400">{vehicle.lastUpdate}</div>
                            </td>
                            <td className="p-4">
                              <div className="font-medium text-green-400">${vehicle.revenue.toFixed(2)}</div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Alerts */}
                <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
                  <div className="p-4 border-b border-slate-600/20">
                    <h3 className="font-semibold text-white flex items-center">
                      <AlertTriangle className="mr-2" size={18} />
                      Active Alerts
                    </h3>
                  </div>
                  <div className="p-4 space-y-3">
                    {dashboardData.alerts.map((alert) => (
                      <div key={alert.id} className="p-3 bg-slate-700/30 rounded-lg border border-slate-600/20">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className={`text-sm font-medium ${getPriorityColor(alert.priority)}`}>
                              {alert.title}
                            </h4>
                            <p className="text-xs text-gray-400 mt-1">{alert.message}</p>
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 mt-2">{alert.time}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Bookings */}
                <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
                  <div className="p-4 border-b border-slate-600/20">
                    <h3 className="font-semibold text-white">Recent Bookings</h3>
                  </div>
                  <div className="p-4 space-y-3">
                    {dashboardData.recentBookings.map((booking) => (
                      <div key={booking.id} className="p-3 bg-slate-700/30 rounded-lg border border-slate-600/20">
                        <div className="flex items-center justify-between mb-2">
                          <div className="font-medium text-white text-sm">{booking.customer}</div>
                          <div className={`px-2 py-1 rounded-full text-xs ${getStatusColor(booking.status)}`}>
                            {booking.status}
                          </div>
                        </div>
                        <div className="text-xs text-gray-400">
                          <div>{booking.vehicle}</div>
                          <div className="flex justify-between mt-1">
                            <span>{booking.startTime} • {booking.duration}</span>
                            <span className="text-green-400 font-medium">${booking.amount}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : activeTab === 'bikes' ? (
          <BikeManagement user={user} />
        ) : (
          <FranchiseSupport user={user} />
        )}
      </div>
    </div>
  );
};

export default FranchiseDashboard;