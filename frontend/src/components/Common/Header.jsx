import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, User, LogOut, Settings, Bell, Users, MessageCircle } from 'lucide-react';

const Header = ({ user, onLogout }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const location = useLocation();

  const navigation = [
    { name: 'Home', href: '/' },
    { name: 'Scooters', href: '/catalog' },
    { name: 'How it Works', href: '/#features' },
    { name: 'Contact', href: '/contact' }
  ];

  // Add Dashboard to navigation for franchise users
  const getNavigationItems = () => {
    const items = [...navigation];
    if (user && (user.userType === 'franchise' || user.user_type === 'franchise')) {
      items.splice(2, 0, { name: 'Dashboard', href: '/dashboard' }); // Insert after Scooters
    }
    return items;
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const getUserTypeColor = (userType) => {
    switch (userType) {
      case 'franchise':
        return 'from-green-500 to-emerald-500';
      case 'customer':
        return 'from-blue-500 to-cyan-500';
      default:
        return 'from-purple-500 to-pink-500';
    }
  };

  const getUserTypeBadge = (userType) => {
    switch (userType) {
      case 'franchise':
        return { icon: <Users size={16} />, label: 'Franchise' };
      case 'customer':
        return { icon: <Users size={16} />, label: 'Customer' };
      default:
        return { icon: <Users size={16} />, label: 'Guest' };
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-700/50">
      <nav className="container mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-12">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
              <span className="text-xl font-bold text-white">D</span>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              DALScooter
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-8">
            {getNavigationItems().map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`relative px-4 py-2 rounded-lg transition-all duration-300 ${
                  isActive(item.href)
                    ? 'text-purple-400 bg-purple-500/10'
                    : 'text-gray-300 hover:text-purple-400 hover:bg-purple-500/5'
                } ${
                  item.name === 'Dashboard' 
                    ? 'bg-gradient-to-r from-green-600/20 to-teal-600/20 border border-green-500/30 hover:from-green-600/30 hover:to-teal-600/30' 
                    : ''
                }`}
              >
                {item.name}
                {isActive(item.href) && (
                  <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-purple-400 rounded-full"></div>
                )}
              </Link>
            ))}
          </div>

          {/* User Actions */}
          <div className="flex items-center space-x-4">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center space-x-3 bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-xl h-12 px-3 py-0 border border-slate-600/20 hover:border-purple-500/30 transition-all duration-300"
                >
                  <div className={`w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow border-2 border-white/10`}>
                    <span className="text-sm">
                      {getUserTypeBadge(user.userType).icon}
                    </span>
                  </div>
                  <div className="hidden md:block text-left">
                    <div className="text-sm font-medium text-white">
                      {user.firstName} {user.lastName}
                    </div>
                    <div className="text-xs text-gray-400">
                      {getUserTypeBadge(user.userType).label}
                    </div>
                  </div>
                </button>

                {/* Profile Dropdown */}
                {isProfileOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-slate-800/95 backdrop-blur-md rounded-xl border border-slate-600/20 shadow-2xl">
                    <div className="p-4 border-b border-slate-600/20">
                      <div className="flex items-center space-x-3">
                        <div className={`w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow border-2 border-white/10`}>
                          <span className="text-lg">
                            {getUserTypeBadge(user.userType).icon}
                          </span>
                        </div>
                        <div>
                          <div className="font-medium text-white">
                            {user.firstName} {user.lastName}
                          </div>
                          <div className="text-sm text-gray-400">
                            {user.email}
                          </div>
                          <div className="text-xs text-purple-400">
                            {getUserTypeBadge(user.userType).label} Account
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-2">
                      <Link
                        to="/dashboard"
                        className="flex items-center space-x-3 w-full p-3 rounded-lg hover:bg-slate-700/50 transition-colors"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <User size={18} className="text-gray-400" />
                        <span className="text-gray-300">Dashboard</span>
                      </Link>
                      
                      {(user.userType === 'customer' || user.user_type === 'customer') && (
                        <Link
                          to="/bookings"
                          className="flex items-center space-x-3 w-full p-3 rounded-lg hover:bg-slate-700/50 transition-colors"
                          onClick={() => setIsProfileOpen(false)}
                        >
                          <Bell size={18} className="text-gray-400" />
                          <span className="text-gray-300">My Bookings</span>
                        </Link>
                      )}
                      
                      {(user.userType === 'customer' || user.user_type === 'customer') && (
                        <Link
                          to="/support"
                          className="flex items-center space-x-3 w-full p-3 rounded-lg hover:bg-slate-700/50 transition-colors"
                          onClick={() => setIsProfileOpen(false)}
                        >
                          <MessageCircle size={18} className="text-gray-400" />
                          <span className="text-gray-300">Customer Support</span>
                        </Link>
                      )}
                      
                      {(user.userType === 'franchise' || user.user_type === 'franchise') && (
                        <Link
                          to="/franchise-support"
                          className="flex items-center space-x-3 w-full p-3 rounded-lg hover:bg-slate-700/50 transition-colors"
                          onClick={() => setIsProfileOpen(false)}
                        >
                          <MessageCircle size={18} className="text-gray-400" />
                          <span className="text-gray-300">Support Management</span>
                        </Link>
                      )}
                      
                      <Link
                        to="/profile"
                        className="flex items-center space-x-3 w-full p-3 rounded-lg hover:bg-slate-700/50 transition-colors"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <Settings size={18} className="text-gray-400" />
                        <span className="text-gray-300">Settings</span>
                      </Link>

                      <button className="flex items-center space-x-3 w-full p-3 rounded-lg hover:bg-slate-700/50 transition-colors">
                        <Bell size={18} className="text-gray-400" />
                        <span className="text-gray-300">Notifications</span>
                        <span className="ml-auto bg-purple-500 text-xs px-2 py-1 rounded-full">3</span>
                      </button>

                      <hr className="my-2 border-slate-600/20" />

                      <button
                        onClick={() => {
                          onLogout();
                          setIsProfileOpen(false);
                        }}
                        className="flex items-center space-x-3 w-full p-3 rounded-lg hover:bg-red-500/10 text-red-400 transition-colors"
                      >
                        <LogOut size={18} />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="px-6 py-2 text-gray-300 hover:text-purple-400 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-2 rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 text-white font-medium"
                >
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden p-2 rounded-lg bg-slate-800/50 border border-slate-600/20 hover:border-purple-500/30 transition-colors"
            >
              {isMenuOpen ? (
                <X size={24} className="text-gray-300" />
              ) : (
                <Menu size={24} className="text-gray-300" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-700/50">
            <div className="space-y-2">
              {getNavigationItems().map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`block px-4 py-3 rounded-lg transition-all duration-300 ${
                    isActive(item.href)
                      ? 'text-purple-400 bg-purple-500/10'
                      : 'text-gray-300 hover:text-purple-400 hover:bg-purple-500/5'
                  } ${
                    item.name === 'Dashboard' 
                      ? 'bg-gradient-to-r from-green-600/20 to-teal-600/20 border border-green-500/30' 
                      : ''
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;