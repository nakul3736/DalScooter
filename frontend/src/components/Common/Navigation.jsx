import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight } from 'lucide-react';

const Navigation = ({ user, className = '' }) => {
  const [openMenus, setOpenMenus] = useState({});
  const location = useLocation();

  const toggleMenu = (menuKey) => {
    setOpenMenus(prev => ({
      ...prev,
      [menuKey]: !prev[menuKey]
    }));
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  // Navigation structure based on user type
  const getNavigationItems = () => {
    const baseItems = [
      {
        key: 'home',
        label: 'Home',
        path: '/',
        icon: '🏠'
      },
      {
        key: 'vehicles',
        label: 'Vehicles',
        path: '/catalog',
        icon: '🚲',
        children: [
          { label: 'All Vehicles', path: '/catalog' },
          { label: 'Gyroscooters', path: '/catalog?type=gyroscooter' },
          { label: 'eBikes', path: '/catalog?type=ebike' },
          { label: 'Segways', path: '/catalog?type=segway' }
        ]
      }
    ];

    if (!user) {
      return [
        ...baseItems,
        {
          key: 'about',
          label: 'About',
          path: '/about',
          icon: 'ℹ️'
        },
        {
          key: 'contact',
          label: 'Contact',
          path: '/contact',
          icon: '📞'
        }
      ];
    }

    const userItems = [
      {
        key: 'dashboard',
        label: 'Dashboard',
        path: '/dashboard',
        icon: '📊'
      },
      {
        key: 'bookings',
        label: 'My Bookings',
        path: '/bookings',
        icon: '📅',
        children: [
          { label: 'Active Bookings', path: '/bookings/active' },
          { label: 'Booking History', path: '/bookings/history' },
          { label: 'Create Booking', path: '/catalog' }
        ]
      }
    ];

    if (user.userType === 'customer') {
      return [
        ...baseItems,
        ...userItems,
        {
          key: 'profile',
          label: 'Profile',
          path: '/profile',
          icon: '👤',
          children: [
            { label: 'Account Settings', path: '/profile' },
            { label: 'Notification Preferences', path: '/profile/notifications' },
            { label: 'Payment Methods', path: '/profile/payments' }
          ]
        },
        {
          key: 'support',
          label: 'Support',
          path: '/support',
          icon: '🆘',
          children: [
            { label: 'Help Center', path: '/support' },
            { label: 'Chat History', path: '/support/chat-history' },
            { label: 'Report Issue', path: '/support/report' }
          ]
        }
      ];
    }

    if (user.userType === 'franchise') {
      return [
        ...baseItems,
        {
          key: 'dashboard',
          label: 'Dashboard',
          path: '/dashboard',
          icon: '📊'
        },
        {
          key: 'fleet',
          label: 'Fleet Management',
          path: '/fleet',
          icon: '🚗',
          children: [
            { label: 'All Vehicles', path: '/fleet' },
            { label: 'Add Vehicle', path: '/fleet/add' },
            { label: 'Maintenance', path: '/fleet/maintenance' },
            { label: 'Performance', path: '/fleet/analytics' }
          ]
        },
        {
          key: 'bookings',
          label: 'Bookings',
          path: '/bookings',
          icon: '📅',
          children: [
            { label: 'All Bookings', path: '/bookings' },
            { label: 'Active Rentals', path: '/bookings/active' },
            { label: 'Revenue Reports', path: '/bookings/revenue' }
          ]
        },
        {
          key: 'customers',
          label: 'Customers',
          path: '/customers',
          icon: '👥',
          children: [
            { label: 'Customer List', path: '/customers' },
            { label: 'Customer Support', path: '/customers/support' },
            { label: 'Feedback', path: '/customers/feedback' }
          ]
        },
        {
          key: 'analytics',
          label: 'Analytics',
          path: '/analytics',
          icon: '📈',
          children: [
            { label: 'Usage Statistics', path: '/analytics/usage' },
            { label: 'Revenue Analytics', path: '/analytics/revenue' },
            { label: 'Performance Metrics', path: '/analytics/performance' }
          ]
        }
      ];
    }

    return baseItems;
  };

  const navigationItems = getNavigationItems();

  const renderNavigationItem = (item, level = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isMenuOpen = openMenus[item.key];
    const isItemActive = isActive(item.path);

    return (
      <div key={item.key} className={`${level > 0 ? 'ml-4' : ''}`}>
        <div className="relative">
          {hasChildren ? (
            <button
              onClick={() => toggleMenu(item.key)}
              className={`flex items-center justify-between w-full px-4 py-3 rounded-lg transition-all duration-300 group ${
                isItemActive
                  ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-400 border border-purple-500/30'
                  : 'text-gray-300 hover:text-purple-400 hover:bg-purple-500/10'
              }`}
            >
              <div className="flex items-center space-x-3">
                <span className="text-lg">{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </div>
              {hasChildren && (
                <div className={`transform transition-transform duration-300 ${isMenuOpen ? 'rotate-180' : ''}`}>
                  <ChevronDown size={16} />
                </div>
              )}
            </button>
          ) : (
            <Link
              to={item.path}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-300 group ${
                isItemActive
                  ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-400 border border-purple-500/30'
                  : 'text-gray-300 hover:text-purple-400 hover:bg-purple-500/10'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
              {isItemActive && (
                <div className="ml-auto w-2 h-2 bg-purple-400 rounded-full"></div>
              )}
            </Link>
          )}
        </div>

        {/* Submenu */}
        {hasChildren && isMenuOpen && (
          <div className="mt-2 space-y-1 ml-4 border-l border-slate-600/30 pl-4">
            {item.children.map((child, index) => (
              <Link
                key={index}
                to={child.path}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-300 text-sm ${
                  isActive(child.path)
                    ? 'bg-purple-500/10 text-purple-400'
                    : 'text-gray-400 hover:text-purple-400 hover:bg-purple-500/5'
                }`}
              >
                <ChevronRight size={14} />
                <span>{child.label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <nav className={`space-y-2 ${className}`}>
      {navigationItems.map(item => renderNavigationItem(item))}
    </nav>
  );
};

export default Navigation;