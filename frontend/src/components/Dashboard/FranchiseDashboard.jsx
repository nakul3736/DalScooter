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
            {/* Analytics Dashboard */}
            <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
              <div className="p-6 border-b border-slate-600/20">
                <h2 className="text-xl font-bold text-white flex items-center">
                  <BarChart3 className="mr-3" size={24} />
                  Analytics Dashboard
                </h2>
                <p className="text-gray-400 text-sm mt-1">
                  Interactive analytics powered by Google Looker Studio - Real-time insights into your franchise operations
                </p>
              </div>
              
              <div className="relative" style={{ paddingBottom: '56.25%', height: 0 }}>
                <iframe 
                  width="100%" 
                  height="100%" 
                  src="https://lookerstudio.google.com/embed/reporting/088bf795-ba6a-4c16-b891-27dfeed44859/page/VGHTF" 
                  frameBorder="0" 
                  allowFullScreen 
                  sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                ></iframe>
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