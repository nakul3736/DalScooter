import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, Shield, Bell, CreditCard, Download, Trash2, Edit3, Save, X } from 'lucide-react';

const Profile = ({ user }) => {
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '', // Optional field for legacy users
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    }
  }, [user]);

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'payments', label: 'Payments', icon: CreditCard }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleNotificationChange = (setting) => {
    setFormData(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [setting]: !prev.notifications[setting]
      }
    }));
  };

  const handleSave = async () => {
    // Simulate save operation
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsEditing(false);
    // Show success message
  };

  const getUserTypeDisplay = () => {
    switch (user?.userType) {
      case 'franchise':
        return { label: 'Franchise Owner', icon: '🏢', color: 'from-green-500 to-teal-500' };
      case 'customer':
        return { label: 'Customer', icon: '👤', color: 'from-blue-500 to-cyan-500' };
      default:
        return { label: 'Guest', icon: '👥', color: 'from-gray-500 to-gray-600' };
    }
  };

  const userTypeInfo = getUserTypeDisplay();

  const renderProfileTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">Profile Information</h2>
        <button
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-2 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-300 text-white"
        >
          {isEditing ? <Save size={18} /> : <Edit3 size={18} />}
          <span>{isEditing ? 'Save Changes' : 'Edit Profile'}</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Profile Image & Basic Info */}
        <div className="bg-slate-700/30 rounded-2xl p-6 border border-slate-600/20">
          <div className="text-center">
            <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-3xl mx-auto mb-4 shadow border-4 border-white/10">
              {userTypeInfo.icon}
            </div>
            <h3 className="text-xl font-bold text-white mb-2">
              {formData.firstName} {formData.lastName}
            </h3>
            <p className="text-purple-400 mb-4">{userTypeInfo.label}</p>
            <div className="text-sm text-gray-400">
              Member since January 2024
            </div>
          </div>
        </div>

        {/* Form Fields */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                First Name
              </label>
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                disabled={!isEditing}
                className={`w-full px-4 py-3 bg-slate-800/50 border rounded-xl transition-all duration-300 text-white ${
                  isEditing 
                    ? 'border-slate-600 focus:ring-2 focus:ring-purple-500 focus:border-transparent' 
                    : 'border-slate-700/50 cursor-not-allowed opacity-70'
                }`}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Last Name
              </label>
              <input
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                disabled={!isEditing}
                className={`w-full px-4 py-3 bg-slate-800/50 border rounded-xl transition-all duration-300 text-white ${
                  isEditing 
                    ? 'border-slate-600 focus:ring-2 focus:ring-purple-500 focus:border-transparent' 
                    : 'border-slate-700/50 cursor-not-allowed opacity-70'
                }`}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              disabled={!isEditing}
              className={`w-full px-4 py-3 bg-slate-800/50 border rounded-xl transition-all duration-300 text-white ${
                isEditing 
                  ? 'border-slate-600 focus:ring-2 focus:ring-purple-500 focus:border-transparent' 
                  : 'border-slate-700/50 cursor-not-allowed opacity-70'
              }`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Phone Number
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              disabled={!isEditing}
              className={`w-full px-4 py-3 bg-slate-800/50 border rounded-xl transition-all duration-300 text-white ${
                isEditing 
                  ? 'border-slate-600 focus:ring-2 focus:ring-purple-500 focus:border-transparent' 
                  : 'border-slate-700/50 cursor-not-allowed opacity-70'
              }`}
            />
          </div>

          {isEditing && (
            <div className="flex space-x-4">
              <button
                onClick={handleSave}
                className="flex-1 bg-gradient-to-r from-green-600 to-teal-600 py-3 rounded-xl font-semibold hover:from-green-700 hover:to-teal-700 transition-all duration-300 text-white"
              >
                Save Changes
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="flex-1 border border-slate-600 py-3 rounded-xl font-semibold hover:bg-slate-700/30 transition-all duration-300 text-gray-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderSecurityTab = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Security Settings</h2>
      
      <div className="bg-slate-700/30 rounded-2xl p-6 border border-slate-600/20">
        <h3 className="text-lg font-semibold text-white mb-4">Multi-Factor Authentication</h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-300">Your account is protected with 3-factor authentication</p>
            <p className="text-sm text-gray-400 mt-1">Password + Security Question + Caesar Cipher</p>
          </div>
          <div className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-sm border border-green-500/30">
            Active
          </div>
        </div>
      </div>

      <div className="bg-slate-700/30 rounded-2xl p-6 border border-slate-600/20">
        <h3 className="text-lg font-semibold text-white mb-4">Change Password</h3>
        <div className="space-y-4">
          <input
            type="password"
            placeholder="Current Password"
            className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400"
          />
          <input
            type="password"
            placeholder="New Password"
            className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400"
          />
          <input
            type="password"
            placeholder="Confirm New Password"
            className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400"
          />
          <button className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 text-white">
            Update Password
          </button>
        </div>
      </div>

      <div className="bg-slate-700/30 rounded-2xl p-6 border border-slate-600/20">
        <h3 className="text-lg font-semibold text-white mb-4">Login Activity</h3>
        <div className="space-y-3">
          {[
            { device: 'Chrome on Windows', location: 'Halifax, NS', time: '2 hours ago', current: true },
            { device: 'Mobile App', location: 'Halifax, NS', time: '1 day ago', current: false },
            { device: 'Firefox on macOS', location: 'Halifax, NS', time: '3 days ago', current: false }
          ].map((session, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
              <div>
                <p className="text-white font-medium">{session.device}</p>
                <p className="text-sm text-gray-400">{session.location} • {session.time}</p>
              </div>
              {session.current ? (
                <span className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-sm">Current</span>
              ) : (
                <button className="text-red-400 hover:text-red-300 text-sm">Revoke</button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderNotificationsTab = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Notification Preferences</h2>
      
      <div className="bg-slate-700/30 rounded-2xl p-6 border border-slate-600/20">
        <h3 className="text-lg font-semibold text-white mb-4">Email Notifications</h3>
        <div className="space-y-4">
          {[
            { key: 'bookingReminders', label: 'Booking Reminders', description: 'Get notified about upcoming bookings' },
            { key: 'maintenance', label: 'Maintenance Updates', description: 'Vehicle maintenance and availability updates' },
            { key: 'promotions', label: 'Promotions & Offers', description: 'Special deals and discounts' },
            { key: 'newsletter', label: 'Newsletter', description: 'Monthly newsletter and company updates' }
          ].map((setting) => (
            <div key={setting.key} className="flex items-center justify-between">
              <div>
                <p className="text-white font-medium">{setting.label}</p>
                <p className="text-sm text-gray-400">{setting.description}</p>
              </div>
              <button
                onClick={() => handleNotificationChange(setting.key)}
                className={`w-12 h-6 rounded-full transition-all duration-300 ${
                  formData.notifications[setting.key] 
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500' 
                    : 'bg-slate-600'
                }`}
              >
                <div className={`w-5 h-5 bg-white rounded-full transition-transform duration-300 ${
                  formData.notifications[setting.key] ? 'translate-x-6' : 'translate-x-0.5'
                }`} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderPaymentsTab = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Payment Methods</h2>
      
      <div className="bg-slate-700/30 rounded-2xl p-6 border border-slate-600/20">
        <h3 className="text-lg font-semibold text-white mb-4">Saved Payment Methods</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-800/30 rounded-lg border border-slate-600/20">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded flex items-center justify-center text-white font-bold text-sm">
                VISA
              </div>
              <div>
                <p className="text-white font-medium">•••• •••• •••• 4242</p>
                <p className="text-sm text-gray-400">Expires 12/27</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <button className="text-purple-400 hover:text-purple-300 text-sm">Edit</button>
              <button className="text-red-400 hover:text-red-300 text-sm">Remove</button>
            </div>
          </div>
          
          <button className="w-full border-2 border-dashed border-slate-600 rounded-lg py-4 text-gray-400 hover:border-purple-500 hover:text-purple-400 transition-all duration-300">
            + Add New Payment Method
          </button>
        </div>
      </div>

      <div className="bg-slate-700/30 rounded-2xl p-6 border border-slate-600/20">
        <h3 className="text-lg font-semibold text-white mb-4">Billing History</h3>
        <div className="space-y-3">
          {[
            { date: '2025-01-15', amount: '$30.00', description: 'Urban Glider Pro - 2 hours', status: 'Paid' },
            { date: '2025-01-14', amount: '$24.00', description: 'EcoRide Electric - 2 hours', status: 'Paid' },
            { date: '2025-01-13', amount: '$60.00', description: 'Segway Elite - 3 hours', status: 'Paid' }
          ].map((transaction, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
              <div>
                <p className="text-white font-medium">{transaction.description}</p>
                <p className="text-sm text-gray-400">{transaction.date}</p>
              </div>
              <div className="text-right">
                <p className="text-white font-medium">{transaction.amount}</p>
                <p className="text-sm text-green-400">{transaction.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'profile': return renderProfileTab();
      case 'security': return renderSecurityTab();
      case 'notifications': return renderNotificationsTab();
      case 'payments': return renderPaymentsTab();
      default: return renderProfileTab();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-[72px] pb-12 overflow-x-hidden">
      <div className="container mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl lg:text-4xl font-bold text-white">
            Account Settings
          </h1>
          
          <div className="flex space-x-4">
            <button className="flex items-center space-x-2 px-4 py-2 bg-slate-800/50 border border-slate-600/20 rounded-lg hover:border-purple-500/30 transition-colors text-gray-300">
              <Download size={18} />
              <span>Export Data</span>
            </button>
            <button className="flex items-center space-x-2 px-4 py-2 bg-red-600/20 border border-red-500/30 rounded-lg hover:bg-red-600/30 transition-colors text-red-400">
              <Trash2 size={18} />
              <span>Delete Account</span>
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
              <nav className="p-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-300 ${
                        activeTab === tab.id
                          ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-400 border border-purple-500/30'
                          : 'text-gray-300 hover:text-purple-400 hover:bg-purple-500/10'
                      }`}
                    >
                      <Icon size={20} />
                      <span className="font-medium">{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 min-h-[400px] max-h-[70vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 p-8">
              {renderTabContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;