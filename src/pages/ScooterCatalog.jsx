import React, { useState, useEffect } from 'react';
import { Search, Filter, MapPin, Battery, Clock, Star, Heart, ChevronRight } from 'lucide-react';

const ScooterCatalog = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [sortBy, setSortBy] = useState('price');
  const [favorites, setFavorites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const scooterTypes = [
    { id: 'all', name: 'All Vehicles', icon: '🚀' },
    { id: 'gyroscooter', name: 'Gyroscooter', icon: '🛴' },
    { id: 'ebike', name: 'eBike', icon: '🚲' },
    { id: 'segway', name: 'Segway', icon: '🛹' }
  ];

  const vehicles = [
    {
      id: 1,
      name: 'Urban Glider Pro',
      type: 'gyroscooter',
      price: 15,
      rating: 4.8,
      reviews: 234,
      battery: 85,
      range: 30,
      location: 'Downtown',
      image: '🛴',
      features: ['Self-balancing', 'LED lights', 'Bluetooth speaker'],
      available: true,
      description: 'Premium gyroscooter perfect for city commuting'
    },
    {
      id: 2,
      name: 'EcoRide Electric',
      type: 'ebike',
      price: 12,
      rating: 4.9,
      reviews: 189,
      battery: 92,
      range: 45,
      location: 'University Area',
      image: '🚲',
      features: ['GPS tracking', 'Phone charging', 'Cargo basket'],
      available: true,
      description: 'Eco-friendly electric bike with extended range'
    },
    {
      id: 3,
      name: 'Segway Elite',
      type: 'segway',
      price: 20,
      rating: 4.7,
      reviews: 156,
      battery: 78,
      range: 25,
      location: 'Tourist District',
      image: '🛹',
      features: ['App control', 'Premium comfort', 'Anti-theft'],
      available: false,
      description: 'Luxury Segway for premium riding experience'
    },
    {
      id: 4,
      name: 'Swift Scooter',
      type: 'gyroscooter',
      price: 13,
      rating: 4.6,
      reviews: 298,
      battery: 65,
      range: 28,
      location: 'Shopping Mall',
      image: '🛴',
      features: ['Foldable', 'Lightweight', 'Quick charge'],
      available: true,
      description: 'Compact and portable for easy transport'
    },
    {
      id: 5,
      name: 'PowerBike Max',
      type: 'ebike',
      price: 18,
      rating: 4.8,
      reviews: 167,
      battery: 88,
      range: 50,
      location: 'Business District',
      image: '🚲',
      features: ['High power', 'All-terrain', 'Digital display'],
      available: true,
      description: 'High-performance bike for any terrain'
    },
    {
      id: 6,
      name: 'Glide Master',
      type: 'segway',
      price: 22,
      rating: 4.9,
      reviews: 143,
      battery: 95,
      range: 30,
      location: 'Waterfront',
      image: '🛹',
      features: ['Smart balance', 'LED display', 'Music sync'],
      available: true,
      description: 'Advanced Segway with smart features'
    }
  ];

  useEffect(() => {
    // Simulate loading
    setTimeout(() => setIsLoading(false), 1500);
  }, []);

  const filteredVehicles = vehicles
    .filter(vehicle => {
      const matchesSearch = vehicle.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          vehicle.location.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = selectedType === 'all' || vehicle.type === selectedType;
      return matchesSearch && matchesType;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'price':
          return a.price - b.price;
        case 'rating':
          return b.rating - a.rating;
        case 'battery':
          return b.battery - a.battery;
        default:
          return 0;
      }
    });

  const toggleFavorite = (vehicleId) => {
    setFavorites(prev => 
      prev.includes(vehicleId) 
        ? prev.filter(id => id !== vehicleId)
        : [...prev, vehicleId]
    );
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
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading available vehicles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
      <div className="container mx-auto px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Vehicle Catalog
            </span>
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Choose from our premium fleet of electric vehicles available across the city
          </p>
        </div>

        {/* Filters */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-600/20">
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={20} />
                <input
                  type="text"
                  placeholder="Search vehicles or locations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400"
                />
              </div>

              {/* Type Filter */}
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={20} />
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white appearance-none"
                >
                  {scooterTypes.map(type => (
                    <option key={type.id} value={type.id} className="bg-slate-800">
                      {type.icon} {type.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort */}
              <div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white appearance-none"
                >
                  <option value="price" className="bg-slate-800">Sort by Price</option>
                  <option value="rating" className="bg-slate-800">Sort by Rating</option>
                  <option value="battery" className="bg-slate-800">Sort by Battery</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Vehicle Grid */}
        <div className="grid lg:grid-cols-3 gap-8">
          {filteredVehicles.map((vehicle) => (
            <div
              key={vehicle.id}
              className={`group bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl overflow-hidden border border-slate-600/20 hover:border-purple-500/30 transition-all duration-500 hover:transform hover:scale-105 ${
                !vehicle.available ? 'opacity-75' : ''
              }`}
            >
              {/* Vehicle Image & Status */}
              <div className="relative p-8 text-center">
                <div className={`w-24 h-24 bg-gradient-to-r ${getTypeColor(vehicle.type)} rounded-2xl flex items-center justify-center text-4xl mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  {vehicle.image}
                </div>
                
                {/* Availability Badge */}
                <div className={`absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-medium ${
                  vehicle.available 
                    ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                    : 'bg-red-500/20 text-red-400 border border-red-500/30'
                }`}>
                  {vehicle.available ? 'Available' : 'In Use'}
                </div>

                {/* Favorite Button */}
                <button
                  onClick={() => toggleFavorite(vehicle.id)}
                  className={`absolute top-4 left-4 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                    favorites.includes(vehicle.id)
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : 'bg-slate-700/50 text-gray-400 border border-slate-600/30 hover:text-red-400'
                  }`}
                >
                  <Heart size={16} fill={favorites.includes(vehicle.id) ? 'currentColor' : 'none'} />
                </button>
              </div>

              {/* Vehicle Info */}
              <div className="px-6 pb-6">
                <h3 className="text-xl font-bold text-white mb-2">{vehicle.name}</h3>
                <p className="text-gray-400 text-sm mb-4">{vehicle.description}</p>
                
                {/* Price & Rating */}
                <div className="flex items-center justify-between mb-4">
                  <div className="text-2xl font-bold text-purple-400">
                    ${vehicle.price}/hour
                  </div>
                  <div className="flex items-center space-x-1">
                    <Star className="text-yellow-400 fill-current" size={16} />
                    <span className="text-white font-medium">{vehicle.rating}</span>
                    <span className="text-gray-400 text-sm">({vehicle.reviews})</span>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center">
                    <Battery className="text-green-400 mx-auto mb-1" size={16} />
                    <div className="text-sm font-medium text-white">{vehicle.battery}%</div>
                    <div className="text-xs text-gray-400">Battery</div>
                  </div>
                  
                  <div className="text-center">
                    <Clock className="text-blue-400 mx-auto mb-1" size={16} />
                    <div className="text-sm font-medium text-white">{vehicle.range}km</div>
                    <div className="text-xs text-gray-400">Range</div>
                  </div>
                  
                  <div className="text-center">
                    <MapPin className="text-purple-400 mx-auto mb-1" size={16} />
                    <div className="text-sm font-medium text-white">{vehicle.location}</div>
                    <div className="text-xs text-gray-400">Location</div>
                  </div>
                </div>

                {/* Features */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-300 mb-2">Features:</h4>
                  <div className="flex flex-wrap gap-2">
                    {vehicle.features.map((feature, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-slate-700/50 text-xs text-gray-300 rounded-lg"
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Book Button */}
                <button
                  disabled={!vehicle.available}
                  className={`w-full py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 flex items-center justify-center ${
                    vehicle.available
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
                      : 'bg-slate-700/50 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {vehicle.available ? (
                    <>
                      Book Now
                      <ChevronRight className="ml-2" size={20} />
                    </>
                  ) : (
                    'Currently Unavailable'
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* No Results */}
        {filteredVehicles.length === 0 && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-2xl font-bold text-white mb-2">No vehicles found</h3>
            <p className="text-gray-400">Try adjusting your search or filter criteria</p>
          </div>
        )}

        {/* Map Integration Placeholder */}
        <div className="mt-12 bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-600/20">
          <div className="text-center">
            <MapPin className="text-purple-400 mx-auto mb-4" size={48} />
            <h3 className="text-2xl font-bold text-white mb-2">Find Nearby Vehicles</h3>
            <p className="text-gray-400 mb-6">
              Interactive map feature coming soon! Find the closest available vehicles to your location.
            </p>
            <button className="bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 text-white">
              Enable Location Services
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScooterCatalog;