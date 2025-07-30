import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Battery, Star, ChevronRight, TrendingUp, Users, Zap } from 'lucide-react';
import { getVehicles } from '../../services/apiService';

const GuestDashboard = () => {
  const [featuredVehicles, setFeaturedVehicles] = useState([]);
  const [popularLocations, setPopularLocations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const stats = [
    { icon: Users, value: "10K+", label: "Happy Riders", color: "from-blue-500 to-cyan-500" },
    { icon: MapPin, value: "50+", label: "Locations", color: "from-green-500 to-teal-500" },
    { icon: Star, value: "4.9", label: "Rating", color: "from-yellow-500 to-orange-500" },
    { icon: Zap, value: "24/7", label: "Support", color: "from-purple-500 to-pink-500" }
  ];

  useEffect(() => {
    loadFeaturedVehicles();
  }, []);

  const loadFeaturedVehicles = async () => {
    try {
      setIsLoading(true);
      const response = await getVehicles({ featured: true, limit: 3 });
      
      // Handle different response formats
      let vehicles = [];
      if (Array.isArray(response)) {
        vehicles = response;
      } else if (response && Array.isArray(response.bikes)) {
        vehicles = response.bikes;
      } else if (response && Array.isArray(response.vehicles)) {
        vehicles = response.vehicles;
      } else {
        vehicles = [];
      }
      
      setFeaturedVehicles(vehicles);
      
      // Load popular locations
      const locations = [
        { name: 'Downtown Plaza', vehicles: 12, distance: '0.5 km', type: 'Business District' },
        { name: 'University Campus', vehicles: 8, distance: '1.2 km', type: 'Educational' },
        { name: 'Waterfront Park', vehicles: 15, distance: '2.1 km', type: 'Recreation' },
        { name: 'Shopping Mall', vehicles: 6, distance: '1.8 km', type: 'Commercial' }
      ];
      setPopularLocations(locations);
    } catch (error) {
      console.error('Error loading featured vehicles:', error);
      setFeaturedVehicles([]);
      setPopularLocations([]);
    } finally {
      setIsLoading(false);
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'gyroscooter': return 'from-purple-500 to-pink-500';
      case 'ebike': return 'from-blue-500 to-cyan-500';
      case 'segway': return 'from-green-500 to-teal-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
        <div className="container mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-white text-lg">Loading dashboard...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
      <div className="container mx-auto px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
            Welcome to <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              DALScooter
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto mb-8">
            Discover the future of urban mobility. Explore our fleet, check availability, and get started with sustainable transportation.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register">
              <button className="bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-4 rounded-full text-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 text-white">
                Get Started
                <ChevronRight className="inline ml-2" size={20} />
              </button>
            </Link>
            <Link to="/catalog">
              <button className="border border-purple-400 px-8 py-4 rounded-full text-lg font-semibold hover:bg-purple-400/10 transition-all duration-300 text-purple-400">
                Browse Vehicles
              </button>
            </Link>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20 text-center hover:border-purple-500/30 transition-all duration-300"
            >
              <div className={`w-12 h-12 bg-gradient-to-r ${stat.color} rounded-xl flex items-center justify-center mx-auto mb-4`}>
                <stat.icon className="text-white" size={24} />
              </div>
              <div className="text-3xl font-bold text-white mb-2">{stat.value}</div>
              <div className="text-gray-400">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Featured Vehicles */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-white">
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Featured Vehicles
              </span>
            </h2>
            <Link
              to="/catalog"
              className="flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors"
            >
              <span>View All</span>
              <ChevronRight size={20} />
            </Link>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {Array.isArray(featuredVehicles) && featuredVehicles.length > 0 ? (
              featuredVehicles.map((vehicle) => (
                <div
                  key={vehicle.id}
                  className="group bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl overflow-hidden border border-slate-600/20 hover:border-purple-500/30 transition-all duration-500 hover:transform hover:scale-105"
                >
                  {/* Vehicle Image & Badge */}
                  <div className="relative p-8 text-center">
                    <div className={`w-20 h-20 bg-gradient-to-r ${getTypeColor(vehicle.type)} rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}>
                      {vehicle.image}
                    </div>
                    
                    {vehicle.popular && (
                      <div className="absolute top-4 right-4 bg-gradient-to-r from-orange-500 to-red-500 px-3 py-1 rounded-full text-xs font-medium text-white">
                        Popular
                      </div>
                    )}

                    <div className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-medium ${
                      vehicle.available 
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                        : 'bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}>
                      {vehicle.available ? 'Available' : 'In Use'}
                    </div>
                  </div>

                  {/* Vehicle Info */}
                  <div className="px-6 pb-6">
                    <h3 className="text-xl font-bold text-white mb-2">{vehicle.name}</h3>
                    
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-2xl font-bold text-purple-400">
                        ${vehicle.price}/hour
                      </div>
                      <div className="flex items-center space-x-1">
                        <Star className="text-yellow-400 fill-current" size={16} />
                        <span className="text-white font-medium">{vehicle.rating}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="text-center">
                        <Battery className="text-green-400 mx-auto mb-1" size={16} />
                        <div className="text-sm font-medium text-white">{vehicle.battery}%</div>
                        <div className="text-xs text-gray-400">Battery</div>
                      </div>
                      
                      <div className="text-center">
                        <MapPin className="text-purple-400 mx-auto mb-1" size={16} />
                        <div className="text-sm font-medium text-white">{vehicle.location}</div>
                        <div className="text-xs text-gray-400">Location</div>
                      </div>
                    </div>

                    <Link to="/register">
                      <button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 text-white">
                        Sign Up to Book
                      </button>
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-3 text-center py-12">
                <div className="text-6xl mb-4">🚀</div>
                <h3 className="text-2xl font-bold text-white mb-2">No featured vehicles available</h3>
                <p className="text-gray-400">Check back later for our latest vehicles</p>
              </div>
            )}
          </div>
        </div>

        {/* Popular Locations */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-white">
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Popular Locations
              </span>
            </h2>
            <div className="flex items-center space-x-2 text-purple-400">
              <TrendingUp size={20} />
              <span>Most Active</span>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {popularLocations.map((location, index) => (
              <div
                key={index}
                className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20 hover:border-purple-500/30 transition-all duration-300"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-white mb-1">{location.name}</h3>
                    <p className="text-sm text-gray-400 mb-3">{location.type}</p>
                    
                    <div className="flex items-center space-x-4 text-sm">
                      <div className="flex items-center space-x-1 text-green-400">
                        <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                        <span>{location.vehicles} available</span>
                      </div>
                      <div className="flex items-center space-x-1 text-gray-400">
                        <MapPin size={14} />
                        <span>{location.distance}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-3xl">📍</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* How It Works */}
        <div className="mb-12">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-4">
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                How It Works
              </span>
            </h2>
            <p className="text-gray-400">Get started in just a few simple steps</p>
          </div>

          <div className="grid lg:grid-cols-4 gap-8">
            {[
              { step: "1", title: "Sign Up", description: "Create your account with secure authentication", icon: "📱" },
              { step: "2", title: "Find Vehicle", description: "Browse available vehicles near you", icon: "🔍" },
              { step: "3", title: "Book & Ride", description: "Reserve your vehicle and start riding", icon: "🚲" },
              { step: "4", title: "Return", description: "Park safely and complete your trip", icon: "🏁" }
            ].map((item, index) => (
              <div key={index} className="text-center">
                <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm rounded-2xl p-6 border border-purple-500/20 mb-4">
                  <div className="text-4xl mb-4">{item.icon}</div>
                  <div className="text-4xl font-bold text-purple-400 mb-2">{item.step}</div>
                  <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                  <p className="text-gray-400 text-sm">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 backdrop-blur-sm rounded-3xl p-12 border border-purple-500/20 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Start Your Journey?
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Join thousands of riders who have already discovered the future of urban mobility.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register">
              <button className="bg-gradient-to-r from-purple-600 to-pink-600 px-12 py-4 rounded-full text-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 text-white">
                Create Account
              </button>
            </Link>
            <Link to="/catalog">
              <button className="border border-purple-400 px-12 py-4 rounded-full text-lg font-semibold hover:bg-purple-400/10 transition-all duration-300 text-purple-400">
                Explore Vehicles
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuestDashboard;