import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';

const BikeFormModal = ({ isOpen, onClose, onSubmit, bike = null, isLoading = false }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'gyroscooter',
    description: '',
    location: '',
    pricePerHour: ''
  });
  const [errors, setErrors] = useState({});

  const bikeTypes = [
    { value: 'gyroscooter', label: 'Gyroscooter' },
    { value: 'ebike', label: 'E-Bike' },
    { value: 'segway', label: 'Segway' },
    { value: 'scooter', label: 'Electric Scooter' }
  ];

  useEffect(() => {
    if (bike) {
      // Edit mode - populate form with existing bike data
      setFormData({
        name: bike.name || '',
        type: bike.type || 'gyroscooter',
        description: bike.description || '',
        location: bike.location || '',
        pricePerHour: bike.pricePerHour || ''
      });
    } else {
      // Create mode - reset form
      setFormData({
        name: '',
        type: 'gyroscooter',
        description: '',
        location: '',
        pricePerHour: ''
      });
    }
    setErrors({});
  }, [bike, isOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Bike name is required';
    }

    if (!formData.type) {
      newErrors.type = 'Bike type is required';
    }

    if (!formData.pricePerHour || isNaN(formData.pricePerHour) || parseFloat(formData.pricePerHour) <= 0) {
      newErrors.pricePerHour = 'Valid price per hour is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const submitData = {
      ...formData,
      pricePerHour: parseFloat(formData.pricePerHour)
    };

    onSubmit(submitData);
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-r from-slate-800/95 to-slate-700/95 backdrop-blur-sm rounded-2xl border border-slate-600/20 w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-600/20">
          <h2 className="text-xl font-bold text-white">
            {bike ? 'Edit Bike' : 'Add New Bike'}
          </h2>
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="p-2 hover:bg-slate-600/20 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="text-gray-400" size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Bike Name */}
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              Bike Name *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              disabled={isLoading}
              className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 ${
                errors.name ? 'border-red-500' : 'border-slate-600'
              }`}
              placeholder="Enter bike name"
            />
            {errors.name && (
              <div className="flex items-center space-x-2 mt-2 text-red-400 text-sm">
                <AlertCircle size={16} />
                <span>{errors.name}</span>
              </div>
            )}
          </div>

          {/* Bike Type */}
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              Bike Type *
            </label>
            <select
              name="type"
              value={formData.type}
              onChange={handleInputChange}
              disabled={isLoading}
              className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 ${
                errors.type ? 'border-red-500' : 'border-slate-600'
              }`}
            >
              {bikeTypes.map((type) => (
                <option key={type.value} value={type.value} className="bg-slate-700">
                  {type.label}
                </option>
              ))}
            </select>
            {errors.type && (
              <div className="flex items-center space-x-2 mt-2 text-red-400 text-sm">
                <AlertCircle size={16} />
                <span>{errors.type}</span>
              </div>
            )}
          </div>

          {/* Price per Hour */}
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              Price per Hour ($) *
            </label>
            <input
              type="number"
              name="pricePerHour"
              value={formData.pricePerHour}
              onChange={handleInputChange}
              disabled={isLoading}
              min="0"
              step="0.01"
              className={`w-full px-4 py-3 bg-slate-700/50 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 ${
                errors.pricePerHour ? 'border-red-500' : 'border-slate-600'
              }`}
              placeholder="Enter price per hour"
            />
            {errors.pricePerHour && (
              <div className="flex items-center space-x-2 mt-2 text-red-400 text-sm">
                <AlertCircle size={16} />
                <span>{errors.pricePerHour}</span>
              </div>
            )}
          </div>

          {/* Location */}
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              Location
            </label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              disabled={isLoading}
              className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
              placeholder="Enter bike location"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              disabled={isLoading}
              rows={3}
              className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 resize-none"
              placeholder="Enter bike description"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="flex-1 px-4 py-3 border border-slate-600 text-gray-300 rounded-xl hover:bg-slate-600/20 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-gradient-to-r from-green-600 to-teal-600 px-4 py-3 rounded-xl font-semibold hover:from-green-700 hover:to-teal-700 transition-all duration-300 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>{bike ? 'Update Bike' : 'Create Bike'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BikeFormModal;
