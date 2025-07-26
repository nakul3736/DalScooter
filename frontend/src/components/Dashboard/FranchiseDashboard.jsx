import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Users, DollarSign, Battery, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Clock, MapPin, Bike } from 'lucide-react';
import BikeManagement from './BikeManagement';

const FranchiseDashboard = ({ user }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('today');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' or 'bikes'

  const mockDashboardData = {
    stats: {
      totalRevenue: 15420.50,
      activeRentals: 23,
      totalCustomers: 1247,
      fleetUtilization: 78,
      todayBookings: 45,
      pendingIssues: 3
    },
    revenueChart: [
      { period: '00:00', revenue: 120 },
      { period: '04:00', revenue: 80 },
      { period: '08:00', revenue: 450 },
      { period: '12:00', revenue: 680 },
      { period: '16:00', revenue: 820 },
      { period: '20:00', revenue: 590 },
      { period: '24:00', revenue: 340 }
    ],
    fleetStatus: [
      { id: 1, name: 'Urban Glider Pro', type: 'gyroscooter', status: 'active', battery: 85, location: 'Downtown', lastUpdate: '5 min ago', revenue: 45.00 },
      { id: 2, name: 'EcoRide Electric', type: 'ebike', status: 'maintenance', battery: 0, location: 'Service Center', lastUpdate: '2 hours ago', revenue: 0 },
      { id: 3, name: 'PowerBike Max', type: 'ebike', status: 'active', battery: 92, location: 'University', lastUpdate: '1 min ago', revenue: 36.00 },
      { id: 4, name: 'Segway Elite', type: 'segway', status: 'available', battery: 78, location: 'Waterfront', lastUpdate: '10 min ago', revenue: 80.00 },
      { id: 5, name: 'Swift Scooter', type: 'gyroscooter', status: 'active', battery: 65, location: 'Mall', lastUpdate: '3 min ago', revenue: 26.00 }
    ],
    recentBookings: [
      { id: 'DAL789012', customer: 'John Smith', vehicle: 'Urban Glider Pro', startTime: '14:30', duration: '2h', amount: 30.00, status: 'active' },
      { id: 'DAL456789', customer: 'Emma Wilson', vehicle: 'PowerBike Max', startTime: '13:15', duration: '1.5h', amount: 27.00, status: 'completed' },
      { id: 'DAL123456', customer: 'Mike Chen', vehicle: 'Segway Elite', startTime: '12:00', duration: '3h', amount: 60.00, status: 'active' },
      { id: 'DAL987654', customer: 'Sarah Johnson', vehicle: 'EcoRide Electric', startTime: '11:30', duration: '1h', amount: 12.00, status: 'completed' }
    ],
    alerts: [
      { id: 1, type: 'maintenance', title: 'Maintenance Required', message: 'EcoRide Electric needs battery replacement', priority: 'high', time: '2 hours ago' },
      { id: 2, type: 'low_battery', title: 'Low Battery Alert', message: 'Swift Scooter battery below 70%', priority: 'medium', time: '1 hour ago' },
      { id: 3, type: 'customer_issue', title: 'Customer Support', message: 'New support ticket from customer', priority: 'medium', time: '30 min ago' }
    ]
  };

  useEffect(() => {
    // Simulate loading dashboard data
    setTimeout(() => {
      setDashboardData(mockDashboardData);
      setIsLoading(false);
    }, 1500);
  }, [timeRange]);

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
      case 'gyroscooter': return '🛴';
      case 'ebike': return '🚲';
      case 'segway': return '🛹';
      default: return '🚗';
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
        ) : (
          <BikeManagement user={user} />
        )}
      </div>
    </div>
  );
};

export default FranchiseDashboard;