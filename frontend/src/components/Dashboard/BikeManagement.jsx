import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, AlertCircle, CheckCircle, Battery, MapPin, Clock, Bike } from 'lucide-react';
import BikeFormModal from './BikeFormModal';
import ConfirmationModal from './ConfirmationModal';
import { getFranchiseBikes, createBike, updateBike, deleteBike, getAllBookings, getUserBookings } from '../../services/apiService';
import { getBikeConflictMessage, isNetworkError, getNetworkErrorMessage } from '../../utils/errorMessages';

const BikeManagement = ({ user }) => {
  const [bikes, setBikes] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [editingBike, setEditingBike] = useState(null);
  const [deletingBike, setDeletingBike] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadBikesAndBookings();
  }, []);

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

  // Test function for debugging real-time status
  const testRealTimeStatus = () => {
    console.log('=== Testing Real-Time Status ===');
    console.log('All bookings:', allBookings);
    console.log('Bikes:', bikes);
    
    const now = new Date();
    console.log('Current time:', now.toISOString());
    
    bikes.forEach(bike => {
      const isInUse = isBikeInUseNow(bike.bikeId);
      console.log(`Bike ${bike.bikeId} (${bike.name}):`);
      console.log(`  - Database status: ${bike.status}`);
      console.log(`  - Real-time status: ${bike.realTimeStatus}`);
      console.log(`  - Is in use now: ${isInUse}`);
      
      // Find active bookings for this bike
      const bikeBookings = allBookings.filter(booking => 
        booking.bikeId === bike.bikeId && booking.status === 'active'
      );
      console.log(`  - Active bookings:`, bikeBookings);
      
      bikeBookings.forEach(booking => {
        const startDate = new Date(booking.startDate);
        const endDate = new Date(booking.endDate);
        const isCurrentlyActive = startDate <= now && now <= endDate;
        console.log(`    Booking ${booking.bookingId}: ${startDate.toISOString()} to ${endDate.toISOString()}, currently active: ${isCurrentlyActive}`);
      });
    });
  };

  const loadBikesAndBookings = async () => {
    try {
      setIsLoading(true);
      setMessage({ type: 'info', text: 'Loading bikes and bookings...' });
      
      // Load bookings first
      let allBookingsData = [];
      try {
        const bookingsData = await getAllBookings();
        allBookingsData = bookingsData.bookings || [];
        console.log('Loaded all bookings for status calculation:', allBookingsData.length);
      } catch (error) {
        console.log('Could not load all bookings, trying user bookings:', error);
        try {
          // Fallback to user bookings if getAllBookings fails
          const userBookingsResponse = await getUserBookings();
          allBookingsData = userBookingsResponse.bookings || userBookingsResponse || [];
          console.log('Loaded user bookings as fallback:', allBookingsData.length);
        } catch (userBookingError) {
          console.log('Could not load any bookings:', userBookingError);
          allBookingsData = [];
        }
      }
      
      // Log active bookings for debugging
      const activeBookings = allBookingsData.filter(booking => booking.status === 'active');
      console.log('Active bookings:', activeBookings);
      
      // Log current time for debugging
      const now = new Date();
      console.log('Current time:', now.toISOString());
      
      // Log which bookings are currently active
      activeBookings.forEach(booking => {
        const startDate = new Date(booking.startDate);
        const endDate = new Date(booking.endDate);
        const isCurrentlyActive = startDate <= now && now <= endDate;
        console.log(`Booking ${booking.bookingId} for bike ${booking.bikeId}: ${startDate.toISOString()} to ${endDate.toISOString()}, currently active: ${isCurrentlyActive}`);
      });
      
      // Set bookings first so state is updated
      setAllBookings(allBookingsData);
      
      // Try to get bikes from API
      const response = await getFranchiseBikes();
      
      // Handle different response formats
      const bikesData = response.bikes || response || [];
      
      // Transform bikes to show real-time availability using the bookings data directly
      const transformedBikes = bikesData.map(bike => {
        const isInUse = isBikeInUseNowWithData(bike.bikeId, allBookingsData);
        console.log(`Bike ${bike.bikeId} (${bike.name}): isInUse = ${isInUse}`);
        return {
          ...bike,
          realTimeStatus: isInUse ? 'in-use' : 'available'
        };
      });
      
      setBikes(transformedBikes);
      setMessage({ type: 'success', text: 'Bikes loaded successfully!' });
    } catch (error) {
      console.error('Error loading bikes:', error);
      
      // Check for specific error types
      if (error.message === 'API_NOT_CONFIGURED') {
        console.log('API not configured: Using demo data');
        loadDemoBikes('API not configured: Please set REACT_APP_API_URL environment variable.');
      } else if (error.message.includes('CORS')) {
        console.log('CORS issue detected: Using demo data');
        loadDemoBikes('CORS issue: API Gateway needs to allow localhost:3000 origin.');
      } else if (error.message.includes('Failed to fetch') || error.message.includes('Network')) {
        console.log('Network error: Using demo data');
        loadDemoBikes('Network error: Cannot reach API Gateway. Check if infrastructure is deployed.');
      } else if (error.message.includes('HTTP 403') || error.message.includes('Authorization')) {
        console.log('Authorization issue: Using demo data');
        loadDemoBikes('Authorization issue: API Gateway requires proper CORS and authentication setup.');
      } else if (error.message.includes('HTTP 404')) {
        console.log('Endpoint not found: Using demo data');
        loadDemoBikes('API endpoint not found: Check if Lambda functions are deployed correctly.');
      } else {
        console.log('Production error: Unable to load bikes');
        setMessage({ type: 'error', text: 'Unable to connect to API. Please contact support.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadDemoBikes = (warningMessage) => {
    setBikes([
      {
        bikeId: 'demo-1',
        name: 'Demo Electric Scooter',
        type: 'scooter',
        status: 'available',
        realTimeStatus: 'available',
        location: 'Demo Location',
        pricePerHour: '15.00',
        description: 'Demo electric scooter for testing'
      }
    ]);
    setMessage({ 
      type: 'warning', 
      text: warningMessage
    });
  };

  const handleCreateBike = () => {
    setEditingBike(null);
    setIsFormModalOpen(true);
  };

  const handleEditBike = (bike) => {
    setEditingBike(bike);
    setIsFormModalOpen(true);
  };

  const handleDeleteBike = (bike) => {
    setDeletingBike(bike);
    setIsConfirmModalOpen(true);
  };

  const handleFormSubmit = async (bikeData) => {
    try {
      setIsSubmitting(true);
      
      if (editingBike) {
        const response = await updateBike(editingBike.bikeId, bikeData);
        setBikes(prev => prev.map(bike => 
          bike.bikeId === editingBike.bikeId 
            ? { ...bike, ...response.bike }
            : bike
        ));
        setMessage({ type: 'success', text: 'Bike updated successfully!' });
      } else {
        const response = await createBike(bikeData);
        setBikes(prev => [...prev, response.bike]);
        setMessage({ type: 'success', text: 'Bike created successfully!' });
      }
      
      setIsFormModalOpen(false);
      
      // Refresh bikes and bookings to update real-time status
      setTimeout(() => {
        loadBikesAndBookings();
      }, 1000);
      
    } catch (error) {
      console.error('Error saving bike:', error);
      
      let errorMessage = 'Failed to save bike. Please try again.';
      
      if (error.response && error.response.message) {
        errorMessage = error.response.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBike) return;
    
    try {
      setIsSubmitting(true);
      
      await deleteBike(deletingBike.bikeId);
      setBikes(prev => prev.filter(bike => bike.bikeId !== deletingBike.bikeId));
      setMessage({ type: 'success', text: 'Bike deleted successfully!' });
      
      setIsConfirmModalOpen(false);
      setDeletingBike(null);
      
      // Refresh bikes and bookings to update real-time status
      setTimeout(() => {
        loadBikesAndBookings();
      }, 1000);
      
    } catch (error) {
      console.error('Error deleting bike:', error);
      
      let errorMessage = 'Failed to delete bike. Please try again.';
      
      if (error.response && error.response.message) {
        errorMessage = error.response.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'available': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'in-use': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'active': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'maintenance': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'offline': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getVehicleIcon = (type) => {
    switch (type) {
      case 'gyroscooter': return <Bike className="text-purple-400" size={24} />;
      case 'ebike': return <Bike className="text-blue-400" size={24} />;
      case 'segway': return <Bike className="text-green-400" size={24} />;
      case 'scooter': return <Bike className="text-orange-400" size={24} />;
      default: return <Bike className="text-gray-400" size={24} />;
    }
  };

  // Clear message after 5 seconds
  useEffect(() => {
    if (message.text) {
      const timer = setTimeout(() => {
        setMessage({ type: '', text: '' });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  return (
    <div className="space-y-6">
      {/* Header with Add Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Bike Management</h2>
          <p className="text-gray-400">Manage your fleet of bikes</p>
        </div>
        <div className="flex items-center space-x-3">
          {process.env.NODE_ENV === 'development' && (
            <button
              onClick={testRealTimeStatus}
              className="bg-gradient-to-r from-yellow-600 to-orange-600 px-4 py-3 rounded-xl font-semibold hover:from-yellow-700 hover:to-orange-700 transition-all duration-300 text-white flex items-center space-x-2"
              title="Debug real-time status"
            >
              <span>Debug</span>
            </button>
          )}
          <button
            onClick={loadBikesAndBookings}
            disabled={isLoading}
            className="bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-3 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-300 text-white flex items-center space-x-2 disabled:opacity-50"
            title="Refresh bike status"
          >
            <div className={`w-4 h-4 border-2 border-white border-t-transparent rounded-full ${isLoading ? 'animate-spin' : ''}`}></div>
            <span>Refresh</span>
          </button>
          <button
            onClick={handleCreateBike}
            className="bg-gradient-to-r from-green-600 to-teal-600 px-6 py-3 rounded-xl font-semibold hover:from-green-700 hover:to-teal-700 transition-all duration-300 text-white flex items-center space-x-2"
          >
            <Plus size={20} />
            <span>Add Bike</span>
          </button>
        </div>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`p-4 rounded-xl border flex items-center space-x-3 ${
          message.type === 'success' 
            ? 'bg-green-500/10 border-green-500/30 text-green-400'
            : message.type === 'info'
            ? 'bg-blue-500/10 border-blue-500/30 text-blue-400'
            : message.type === 'warning'
            ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'
            : 'bg-red-500/10 border-red-500/30 text-red-400'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Bikes List */}
      <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 overflow-hidden">
        {/* Status Legend */}
        <div className="p-4 border-b border-slate-600/20 bg-slate-700/30">
          <div className="flex items-center justify-center space-x-6">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-sm text-gray-300">Available</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span className="text-sm text-gray-300">Currently In Use</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span className="text-sm text-gray-300">Database Status</span>
            </div>
          </div>
        </div>
        
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-white text-lg">Loading bikes...</p>
            </div>
          </div>
        ) : bikes.length === 0 ? (
          <div className="text-center py-12">
            <Bike size={48} className="text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No bikes yet</h3>
            <p className="text-gray-400 mb-6">Start building your fleet by adding your first bike</p>
            <button
              onClick={handleCreateBike}
              className="bg-gradient-to-r from-green-600 to-teal-600 px-6 py-3 rounded-xl font-semibold hover:from-green-700 hover:to-teal-700 transition-all duration-300 text-white"
            >
              Add Your First Bike
            </button>
          </div>
        ) : (
          <>
            {/* Table Header */}
            <div className="p-6 border-b border-slate-600/20">
              <h3 className="text-lg font-semibold text-white">Your Bikes ({bikes.length})</h3>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-700/30">
                  <tr>
                    <th className="text-left p-4 text-gray-300 font-medium">Bike</th>
                    <th className="text-left p-4 text-gray-300 font-medium">Status</th>
                    <th className="text-left p-4 text-gray-300 font-medium">Location</th>
                    <th className="text-left p-4 text-gray-300 font-medium">Price/Hour</th>
                    <th className="text-left p-4 text-gray-300 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bikes.map((bike) => (
                    <tr key={bike.bikeId} className="border-b border-slate-600/20 hover:bg-slate-700/20">
                      <td className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center justify-center">{getVehicleIcon(bike.type)}</div>
                          <div>
                            <div className="font-medium text-white">{bike.name}</div>
                            <div className="text-sm text-gray-400 capitalize">{bike.type}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          {/* Real-time status (primary) */}
                          <div className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(bike.realTimeStatus)}`}>
                            {bike.realTimeStatus === 'in-use' ? 'Currently In Use' : 'Available'}
                          </div>
                          {/* Database status (secondary, smaller) */}
                          {bike.realTimeStatus !== bike.status && (
                            <div className="text-xs text-gray-400">
                              DB: {bike.status}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2 text-white">
                          <MapPin size={14} className="text-gray-400" />
                          <span>{bike.location || 'Not specified'}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-green-400">${parseFloat(bike.pricePerHour || 0).toFixed(2)}</div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEditBike(bike)}
                            className="p-2 hover:bg-blue-500/20 rounded-lg transition-colors text-blue-400"
                            title="Edit bike"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteBike(bike)}
                            className="p-2 hover:bg-red-500/20 rounded-lg transition-colors text-red-400"
                            title="Delete bike"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      <BikeFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingBike(null);
        }}
        onSubmit={handleFormSubmit}
        bike={editingBike}
        isLoading={isSubmitting}
      />

      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={() => {
          setIsConfirmModalOpen(false);
          setDeletingBike(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Bike"
        message={`Are you sure you want to delete "${deletingBike?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        isDestructive={true}
        isLoading={isSubmitting}
      />
    </div>
  );
};

export default BikeManagement;
