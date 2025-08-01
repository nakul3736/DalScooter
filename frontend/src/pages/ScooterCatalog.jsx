import React, { useState, useEffect } from 'react';
import { Search, Filter, MapPin, Clock, Heart, ChevronRight, Calendar, AlertCircle, X } from 'lucide-react';
import { getAllBikes, createBooking, getUserBookings, cancelBooking, getAllBookings, getBikeReviews, API_BASE_URL } from '../services/apiService';
import { getCurrentUser } from 'aws-amplify/auth';
import { getBookingConflictMessage, isNetworkError, getNetworkErrorMessage } from '../utils/errorMessages';
import FeedbackSection from '../components/Common/FeedbackSection';

const ScooterCatalog = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [favorites, setFavorites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [vehicles, setVehicles] = useState([]);
  const [userBookings, setUserBookings] = useState([]);
  const [user, setUser] = useState(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    startDate: '',
    endDate: ''
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allBookings, setAllBookings] = useState([]);
  const [showReviewsModal, setShowReviewsModal] = useState(false);
  const [selectedVehicleForReviews, setSelectedVehicleForReviews] = useState(null);

  const scooterTypes = [
    { id: 'all', name: 'All Vehicles', icon: '🚀' },
    { id: 'gyroscooter', name: 'Gyroscooter', icon: '🛴' },
    { id: 'ebike', name: 'eBike', icon: '🚲' },
    { id: 'segway', name: 'Segway', icon: '🛹' },
    { id: 'scooter', name: 'Electric Scooter', icon: '🛵' }
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      
      // Try to get current user (optional for guests)
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        
        // Only load user bookings if user is authenticated
        await loadUserBookings();
      } catch (authError) {
        setUser(null);
      }
      
      // Always load vehicles and bookings (for status checking)
      await loadVehiclesAndBookings();
      
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to load vehicles. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const loadVehiclesAndBookings = async () => {
    try {
      const bikesResponse = await getAllBikes();
      const bikesData = bikesResponse.bikes || bikesResponse.vehicles || bikesResponse;
      
      // Try to get all bookings (for franchise owners)
      let allBookingsData = [];
      try {
        const bookingsData = await getAllBookings();
        allBookingsData = bookingsData.bookings || [];
      } catch (error) {
        // If 403 (access denied), user is a customer - use their own bookings
        if (error.status === 403) {
          try {
            const userBookingsResponse = await getUserBookings();
            allBookingsData = userBookingsResponse.bookings || userBookingsResponse || [];
          } catch (userBookingError) {
            allBookingsData = [];
          }
        } else {
          allBookingsData = [];
        }
      }
      
      // Set bookings first so isBikeInUseNow can use them
      setAllBookings(allBookingsData);
      
      // Transform bikes to show real-time availability using the bookings we just loaded
      const transformedVehicles = bikesData.map(bike => ({
        id: bike.bikeId,
        name: bike.name,
        type: bike.type,
        price: parseFloat(bike.pricePerHour || 0),
        location: bike.location || 'Location not specified',
        image: getVehicleEmoji(bike.type),
        available: !isBikeInUseNowWithData(bike.bikeId, allBookingsData), // Pass bookings data directly
        description: bike.description || `${bike.name} - ${bike.type}`,
        bikeData: bike
      }));
      
      setVehicles(transformedVehicles);
    } catch (error) {
      setVehicles([]);
      setAllBookings([]);
      setMessage({ type: 'error', text: 'No vehicles available at the moment.' });
    }
  };

  const loadUserBookings = async () => {
    try {
      const response = await getUserBookings();
      
      const bookingsData = response.bookings || response || [];
      setUserBookings(bookingsData);
    } catch (error) {      
      setUserBookings([]);
      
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

  // Helper: Check if bike is in use now (using passed data)
  const isBikeInUseNowWithData = (bikeId, bookingsData) => {
    const now = new Date();
    return bookingsData.some(booking => {
      if (booking.bikeId !== bikeId || booking.status !== 'active') return false;
      
      // Parse dates properly
      const startDate = new Date(booking.startDate);
      const endDate = new Date(booking.endDate);
      
      // Check if current time is between start and end
      return startDate <= now && now <= endDate;
    });
  };

  // Helper: Check if bike is in use now (using state)
  const isBikeInUseNow = (bikeId) => {
    const now = new Date();
    return allBookings.some(booking => {
      if (booking.bikeId !== bikeId || booking.status !== 'active') return false;
      
      // Parse dates properly
      const startDate = new Date(booking.startDate);
      const endDate = new Date(booking.endDate);
      
      // Check if current time is between start and end
      return startDate <= now && now <= endDate;
    });
  };

  // Helper: Check if bike is available for selected window
  const isBikeAvailableForWindow = (bikeId, start, end) => {
    return !allBookings.some(booking => {
      if (booking.bikeId !== bikeId || booking.status !== 'active') return false;
      
      // Parse dates properly
      const bookingStart = new Date(booking.startDate);
      const bookingEnd = new Date(booking.endDate);
      
      // Check for overlap: if the new booking overlaps with existing booking
      // Overlap occurs when: new start < existing end AND new end > existing start
      return start < bookingEnd && end > bookingStart;
    });
  };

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
        case 'name':
          return a.name.localeCompare(b.name);
        case 'type':
          return a.type.localeCompare(b.type);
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

  const handleBookVehicle = (vehicle) => {
    if (!user) {
      window.location.href = '/login';
      return;
    }
    setSelectedVehicle(vehicle);
    setShowBookingModal(true);
    setBookingForm({ startDate: '', endDate: '' });
  };

  const handleViewAllReviews = (vehicle) => {
    setSelectedVehicleForReviews(vehicle);
    setShowReviewsModal(true);
  };

  const handleBookingSubmit = async () => {
    if (!bookingForm.startDate || !bookingForm.endDate) {
      setMessage({ type: 'error', text: 'Please select both start and end dates.' });
      return;
    }

    const startDate = new Date(bookingForm.startDate);
    const endDate = new Date(bookingForm.endDate);
    const now = new Date();

    if (startDate <= now) {
      setMessage({ type: 'error', text: 'Start date must be in the future.' });
      return;
    }

    if (endDate <= startDate) {
      setMessage({ type: 'error', text: 'End date must be after start date.' });
      return;
    }

    // Check if bike is available for the selected time window
    if (!isBikeAvailableForWindow(selectedVehicle.id, startDate, endDate)) {
      setMessage({ type: 'error', text: 'This bike is not available for the selected time period. Please choose a different time or bike.' });
      return;
    }

    try {
      setIsSubmitting(true);
      
      const bookingData = {
        bikeId: selectedVehicle.id,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      };

      await createBooking(bookingData);
      
      setMessage({ type: 'success', text: 'Booking request submitted successfully! You will receive a confirmation shortly.' });
      setShowBookingModal(false);
      setSelectedVehicle(null);
      
      await loadVehiclesAndBookings();
      
      if (user) {
        await loadUserBookings();
      }
      
    } catch (error) {
      
      // Handle network errors
      if (isNetworkError(error)) {
        setMessage({ type: 'error', text: getNetworkErrorMessage() });
      } else {
        // Handle booking-specific errors
        setMessage({ type: 'error', text: getBookingConflictMessage(error) });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await cancelBooking(bookingId);
      setMessage({ type: 'success', text: 'Booking cancelled successfully.' });
      
      await loadUserBookings();
      await loadVehiclesAndBookings();
      
    } catch (error) {
      
      // Handle network errors
      if (isNetworkError(error)) {
        setMessage({ type: 'error', text: getNetworkErrorMessage() });
      } else {
        // Handle booking-specific errors
        setMessage({ type: 'error', text: getBookingConflictMessage(error) });
      }
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'gyroscooter': return 'from-purple-500 to-pink-500';
      case 'ebike': return 'from-blue-500 to-cyan-500';
      case 'segway': return 'from-green-500 to-teal-500';
      case 'scooter': return 'from-orange-500 to-red-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  useEffect(() => {
    if (message.text) {
      const timer = setTimeout(() => {
        setMessage({ type: '', text: '' });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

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
        {/* Message Display */}
        {message.text && (
          <div className={`fixed top-24 left-1/2 transform -translate-x-1/2 z-50 px-6 py-3 rounded-lg shadow-lg ${
            message.type === 'success' ? 'bg-green-600 text-white' : 
            message.type === 'error' ? 'bg-red-600 text-white' : 
            'bg-yellow-600 text-black'
          }`}>
            <div className="flex items-center space-x-2">
              {message.type === 'error' && <AlertCircle size={20} />}
              <span>{message.text}</span>
            </div>
          </div>
        )}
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
                  <option value="name" className="bg-slate-800">Sort by Name</option>
                  <option value="type" className="bg-slate-800">Sort by Type</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Vehicle Grid */}
        {/* Status Legend */}
        <div className="flex items-center justify-center space-x-6 mb-6">
          <div className="flex items-center space-x-2">
            <span className="inline-block w-3 h-3 rounded-full bg-green-500"></span>
            <span className="text-sm text-gray-300">Available</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="inline-block w-3 h-3 rounded-full bg-red-500"></span>
            <span className="text-sm text-gray-300">In Use</span>
          </div>
        </div>
        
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
                <div className="flex items-center space-x-2 mb-2">
                  <span className={`inline-block w-3 h-3 rounded-full ${vehicle.available ? 'bg-green-500' : 'bg-red-500'}`} title={vehicle.available ? 'Available' : 'In Use'}></span>
                  <h3 className="text-xl font-bold text-white">{vehicle.name}</h3>
                </div>
                <p className="text-gray-400 text-sm mb-4">{vehicle.description}</p>
                
                {/* Price */}
                <div className="flex items-center justify-between mb-4">
                  <div className="text-2xl font-bold text-purple-400">
                    ${vehicle.price}/hour
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      vehicle.available 
                        ? 'bg-green-500/20 text-green-400' 
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      {vehicle.available ? 'Available' : 'Not Available'}
                    </span>
                  </div>
                </div>

                {/* Vehicle Info */}
                <div className="mb-4">
                  <div className="text-center p-4 bg-slate-700/30 rounded-lg">
                    <MapPin className="text-purple-400 mx-auto mb-2" size={20} />
                    <div className="text-sm font-medium text-white">{vehicle.location}</div>
                    <div className="text-xs text-gray-400 capitalize">{vehicle.type}</div>
                  </div>
                </div>

                {/* Booking Action */}
                <button
                  onClick={() => handleBookVehicle(vehicle)}
                  disabled={!vehicle.available}
                  className={`w-full py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 flex items-center justify-center ${
                    vehicle.available
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
                      : 'bg-slate-700/50 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {vehicle.available ? (
                    <>
                      {user ? 'Book Now' : 'Sign In to Book'}
                      <ChevronRight className="ml-2" size={20} />
                    </>
                  ) : (
                    'Currently Unavailable'
                  )}
                </button>

                {/* Reviews Summary Section */}
                <div className="mt-4 pt-4 border-t border-slate-600/20">
                  <ReviewsSummary 
                    bikeId={vehicle.id}
                    bikeName={vehicle.name}
                    user={user}
                    onViewAll={() => handleViewAllReviews(vehicle)}
                    onLoginRequired={() => {
                      window.location.href = '/login';
                    }}
                  />
                </div>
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

      {/* Booking Modal */}
      {showBookingModal && selectedVehicle && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-r from-slate-800/95 to-slate-700/95 backdrop-blur-sm rounded-2xl border border-slate-600/20 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-600/20">
              <h2 className="text-xl font-bold text-white">Book {selectedVehicle.name}</h2>
              <button
                onClick={() => setShowBookingModal(false)}
                disabled={isSubmitting}
                className="p-2 hover:bg-slate-600/20 rounded-lg transition-colors disabled:opacity-50"
              >
                <span className="text-gray-400 text-xl">×</span>
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Vehicle Info */}
              <div className="flex items-center space-x-4 p-4 bg-slate-700/30 rounded-lg">
                <div className={`w-12 h-12 bg-gradient-to-r ${getTypeColor(selectedVehicle.type)} rounded-xl flex items-center justify-center text-2xl`}>
                  {selectedVehicle.image}
                </div>
                <div>
                  <div className="text-white font-medium">{selectedVehicle.name}</div>
                  <div className="text-gray-400 text-sm">${selectedVehicle.price}/hour • {selectedVehicle.location}</div>
                </div>
              </div>

              {/* Booking Section */}
              <div className="space-y-4">

                {/* Date Selection */}
                <div className="space-y-4">
                  <h4 className="text-white font-medium text-lg">Book this Bike</h4>
                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">
                      Start Date & Time *
                    </label>
                    <input
                      type="datetime-local"
                      value={bookingForm.startDate}
                      onChange={(e) => setBookingForm(prev => ({ ...prev, startDate: e.target.value }))}
                      disabled={isSubmitting}
                      min={new Date().toISOString().slice(0, 16)}
                      className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">
                      End Date & Time *
                    </label>
                    <input
                      type="datetime-local"
                      value={bookingForm.endDate}
                      onChange={(e) => setBookingForm(prev => ({ ...prev, endDate: e.target.value }))}
                      disabled={isSubmitting}
                      min={bookingForm.startDate || new Date().toISOString().slice(0, 16)}
                      className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                    />
                  </div>
                </div>

              {/* Estimated Cost */}
              {bookingForm.startDate && bookingForm.endDate && (
                <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Estimated Duration:</span>
                    <span className="text-white font-medium">
                      {(() => {
                        const start = new Date(bookingForm.startDate);
                        const end = new Date(bookingForm.endDate);
                        const hours = Math.max(0, (end - start) / (1000 * 60 * 60));
                        return `${hours.toFixed(1)} hours`;
                      })()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-gray-300">Estimated Cost:</span>
                    <span className="text-purple-400 font-bold">
                      $
                      {(() => {
                        const start = new Date(bookingForm.startDate);
                        const end = new Date(bookingForm.endDate);
                        const hours = Math.max(0, (end - start) / (1000 * 60 * 60));
                        return (hours * selectedVehicle.price).toFixed(2);
                      })()}
                    </span>
                  </div>
                </div>
              )}

                {/* Action Buttons */}
                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={() => setShowBookingModal(false)}
                    disabled={isSubmitting}
                    className="flex-1 px-4 py-3 border border-slate-600 text-gray-300 rounded-xl hover:bg-slate-600/20 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleBookingSubmit}
                    disabled={isSubmitting || !bookingForm.startDate || !bookingForm.endDate}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Booking...</span>
                      </>
                    ) : (
                      <>
                        <Calendar size={16} />
                        <span>Confirm Booking</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Info Note */}
                <div className="text-xs text-gray-400 text-center">
                  Your booking will be reviewed and confirmed within a few minutes.
                </div>
              </div>


            </div>
          </div>
                 </div>
       )}

       {/* Reviews Modal */}
       {showReviewsModal && selectedVehicleForReviews && (
         <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
           <div className="bg-gradient-to-r from-slate-800/95 to-slate-700/95 backdrop-blur-sm rounded-2xl border border-slate-600/20 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
             {/* Header */}
             <div className="flex items-center justify-between p-6 border-b border-slate-600/20">
               <h2 className="text-xl font-bold text-white">Reviews for {selectedVehicleForReviews.name}</h2>
               <button
                 onClick={() => setShowReviewsModal(false)}
                 className="p-2 hover:bg-slate-600/20 rounded-lg transition-colors"
               >
                 <X className="text-gray-400" size={24} />
               </button>
             </div>

             {/* Content */}
             <div className="p-6">
               <FeedbackSection
                 bikeId={selectedVehicleForReviews.id}
                 bikeName={selectedVehicleForReviews.name}
                 user={user}
                 compact={false}
                 onLoginRequired={() => {
                   setShowReviewsModal(false);
                   window.location.href = '/login';
                 }}
               />
             </div>
           </div>
         </div>
       )}
     </div>
   );
 };

// ReviewsSummary Component
const ReviewsSummary = ({ bikeId, bikeName, user, onViewAll, onLoginRequired }) => {
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (bikeId) {
      loadReviews();
    }
  }, [bikeId]);

  const loadReviews = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      const response = await getBikeReviews(bikeId);
      const reviewsData = response.reviews || [];
      setReviews(reviewsData);
    } catch (error) {
      setError('Failed to load reviews');
      setReviews([]);
    } finally {
      setIsLoading(false);
    }
  };

  const getSentimentStats = () => {
    if (!reviews || reviews.length === 0) return null;

    const sentimentCounts = reviews.reduce((acc, review) => {
      const sentiment = review.sentiment || 'NEUTRAL';
      acc[sentiment] = (acc[sentiment] || 0) + 1;
      return acc;
    }, {});

    const total = reviews.length;
    return {
      positive: ((sentimentCounts.POSITIVE || 0) / total * 100).toFixed(0),
      negative: ((sentimentCounts.NEGATIVE || 0) / total * 100).toFixed(0),
      neutral: ((sentimentCounts.NEUTRAL || 0) / total * 100).toFixed(0),
      total
    };
  };

  const sentimentStats = getSentimentStats();

  if (isLoading) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-slate-600 rounded animate-pulse"></div>
            <div className="h-4 bg-slate-600 rounded w-20 animate-pulse"></div>
          </div>
        </div>
        <div className="h-8 bg-slate-600 rounded animate-pulse"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-2">
        <p className="text-red-400 text-xs">{error}</p>
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="text-center py-2">
        <p className="text-gray-400 text-xs mb-2">No reviews yet</p>
        {!user && (
          <button
            onClick={onLoginRequired}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-medium py-1 px-3 rounded-lg transition-all duration-300 text-xs"
          >
            Be the first to review
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full"></div>
          <h4 className="text-white font-medium text-sm">
            Reviews ({reviews.length})
          </h4>
        </div>
        <button
          onClick={onViewAll}
          className="text-purple-400 hover:text-purple-300 text-xs font-medium"
        >
          View All
        </button>
      </div>

      {/* Sentiment Summary */}
      {sentimentStats && (
        <div className="bg-slate-700/30 rounded-lg p-2 border border-slate-600/20">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-green-400 text-sm font-bold">{sentimentStats.positive}%</div>
              <div className="text-xs text-gray-400">Positive</div>
            </div>
            <div>
              <div className="text-gray-400 text-sm font-bold">{sentimentStats.neutral}%</div>
              <div className="text-xs text-gray-400">Neutral</div>
            </div>
            <div>
              <div className="text-red-400 text-sm font-bold">{sentimentStats.negative}%</div>
              <div className="text-xs text-gray-400">Negative</div>
            </div>
          </div>
        </div>
      )}

      {/* Preview of first review */}
      {reviews.length > 0 && (
        <div className="bg-slate-700/30 rounded-lg p-2 border border-slate-600/20">
          <div className="flex items-center justify-between mb-1">
            <div className="text-white font-medium text-xs">
              {reviews[0].username || 'Anonymous User'}
            </div>
            {reviews[0].sentiment && (
              <div className={`px-1 py-0.5 rounded-full text-xs font-medium ${
                reviews[0].sentiment === 'POSITIVE' ? 'bg-green-500/20 text-green-400' :
                reviews[0].sentiment === 'NEGATIVE' ? 'bg-red-500/20 text-red-400' :
                'bg-gray-500/20 text-gray-400'
              }`}>
                {reviews[0].sentiment.toLowerCase()}
              </div>
            )}
          </div>
          <div className="text-gray-300 text-xs leading-relaxed line-clamp-2">
            {reviews[0].review}
          </div>
        </div>
      )}
    </div>
  );
};

export default ScooterCatalog;