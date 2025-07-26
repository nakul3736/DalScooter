import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, AlertCircle, CheckCircle, Battery, MapPin, Clock } from 'lucide-react';
import BikeFormModal from './BikeFormModal';
import ConfirmationModal from './ConfirmationModal';
import { getFranchiseBikes, createBike, updateBike, deleteBike, testApiConnection, debugUserAuth, testBikeAuthorization, debugAmplifyConfig } from '../../services/apiService';

const isDevelopment = process.env.NODE_ENV === 'development';

const BikeManagement = ({ user }) => {
  const [bikes, setBikes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [editingBike, setEditingBike] = useState(null);
  const [deletingBike, setDeletingBike] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadBikes();
  }, []);

  const loadBikes = async () => {
    try {
      setIsLoading(true);
      setMessage({ type: 'info', text: 'Loading bikes...' });
      
      // Try to get bikes from API
      const response = await getFranchiseBikes();
      
      // Handle different response formats
      const bikesData = response.bikes || response || [];
      setBikes(bikesData);
      
      if (response.message && response.message.includes('Mock data')) {
        setMessage({ 
          type: 'warning', 
          text: 'Development mode: API not accessible, showing demo data. Check console for details.' 
        });
      } else {
        setMessage({ type: 'success', text: 'Bikes loaded successfully!' });
      }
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
      } else if (isDevelopment) {
        console.log('Development mode: Using demo data for unknown error');
        loadDemoBikes('Development mode: API connection failed, showing demo data.');
      } else {
        console.log('Production error: Using demo data');
        loadDemoBikes('Unable to connect to API. Please contact support.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadDemoBikes = (warningMessage) => {
    setBikes([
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
        // Update existing bike
        if (process.env.NODE_ENV === 'development' && editingBike.bikeId.startsWith('demo-')) {
          // Demo mode update
          setBikes(prev => prev.map(bike => 
            bike.bikeId === editingBike.bikeId 
              ? { ...bike, ...bikeData, updatedAt: new Date().toISOString() }
              : bike
          ));
          setMessage({ type: 'success', text: 'Demo: Bike updated successfully!' });
        } else {
          const response = await updateBike(editingBike.bikeId, bikeData);
          setBikes(prev => prev.map(bike => 
            bike.bikeId === editingBike.bikeId 
              ? { ...bike, ...response.bike }
              : bike
          ));
          setMessage({ type: 'success', text: 'Bike updated successfully!' });
        }
      } else {
        // Create new bike
        if (process.env.NODE_ENV === 'development') {
          // Demo mode create
          const newBike = {
            bikeId: `demo-${Date.now()}`,
            ...bikeData,
            status: 'available',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          setBikes(prev => [newBike, ...prev]);
          setMessage({ type: 'success', text: 'Demo: Bike created successfully!' });
        } 
        else {

          console.log('Creating bike with data:', bikeData);
          const response = await createBike(bikeData);
          setBikes(prev => [response.bike, ...prev]);
          setMessage({ type: 'success', text: 'Bike created successfully!' });
        }
      }
      
      setIsFormModalOpen(false);
      setEditingBike(null);
    } catch (error) {
      console.error('Error submitting bike:', error);
      setMessage({ 
        type: 'error', 
        text: error.message || 'Failed to save bike. Please try again.' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setIsSubmitting(true);
      
      if (process.env.NODE_ENV === 'development' && deletingBike.bikeId.startsWith('demo-')) {
        // Demo mode delete
        setBikes(prev => prev.filter(bike => bike.bikeId !== deletingBike.bikeId));
        setMessage({ type: 'success', text: 'Demo: Bike deleted successfully!' });
      } else {
        await deleteBike(deletingBike.bikeId);
        setBikes(prev => prev.filter(bike => bike.bikeId !== deletingBike.bikeId));
        setMessage({ type: 'success', text: 'Bike deleted successfully!' });
      }
      
      setIsConfirmModalOpen(false);
      setDeletingBike(null);
    } catch (error) {
      console.error('Error deleting bike:', error);
      setMessage({ 
        type: 'error', 
        text: error.message || 'Failed to delete bike. Please try again.' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'available': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'active': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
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
      case 'scooter': return '🛵';
      default: return '🚗';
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
          {isDevelopment && (
            <>
              <button
                onClick={async () => {
                  setMessage({ type: 'info', text: 'Testing API connection...' });
                  const result = await testApiConnection();
                  setMessage({ 
                    type: result.success ? 'success' : 'warning', 
                    text: result.message 
                  });
                }}
                className="bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-3 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-300 text-white flex items-center space-x-2"
              >
                <AlertCircle size={16} />
                <span>Test API</span>
              </button>
              <button
                onClick={async () => {
                  setMessage({ type: 'info', text: 'Testing authorization...' });
                  
                  // First debug the config
                  const configDebug = debugAmplifyConfig();
                  console.log('🔧 Config debug result:', configDebug);
                  
                  const result = await testBikeAuthorization();
                  setMessage({ 
                    type: result.success ? 'success' : 'error', 
                    text: result.message 
                  });
                  console.log('Full authorization test result:', result);
                }}
                className="bg-gradient-to-r from-orange-600 to-red-600 px-4 py-3 rounded-xl font-semibold hover:from-orange-700 hover:to-red-700 transition-all duration-300 text-white flex items-center space-x-2"
              >
                <CheckCircle size={16} />
                <span>Test Auth</span>
              </button>
            </>
          )}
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
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-white text-lg">Loading bikes...</p>
            </div>
          </div>
        ) : bikes.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🚲</div>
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
                          <div className="text-2xl">{getVehicleIcon(bike.type)}</div>
                          <div>
                            <div className="font-medium text-white">{bike.name}</div>
                            <div className="text-sm text-gray-400 capitalize">{bike.type}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(bike.status)}`}>
                          {bike.status}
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
