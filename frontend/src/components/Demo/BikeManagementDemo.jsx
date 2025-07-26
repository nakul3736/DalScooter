import React, { useState } from 'react';
import BikeManagement from '../Dashboard/BikeManagement';
import BikeFormModal from '../Dashboard/BikeFormModal';
import ConfirmationModal from '../Dashboard/ConfirmationModal';

// Demo component to showcase bike management features
const BikeManagementDemo = () => {
  const [showFormModal, setShowFormModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isFormLoading, setIsFormLoading] = useState(false);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  // Mock user data
  const mockUser = {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@franchise.com',
    userType: 'franchise'
  };

  // Demo functions
  const handleFormSubmit = (bikeData) => {
    setIsFormLoading(true);
    // Simulate API call
    setTimeout(() => {
      console.log('Demo: Bike saved:', bikeData);
      setIsFormLoading(false);
      setShowFormModal(false);
      alert('Demo: Bike saved successfully!');
    }, 2000);
  };

  const handleConfirmAction = () => {
    setIsConfirmLoading(true);
    // Simulate API call
    setTimeout(() => {
      console.log('Demo: Bike deleted');
      setIsConfirmLoading(false);
      setShowConfirmModal(false);
      alert('Demo: Bike deleted successfully!');
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
      <div className="container mx-auto px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
            Bike Management Demo
          </h1>
          <p className="text-gray-400">
            Demonstration of the new bike management features for franchise owners
          </p>
        </div>

        {/* Demo Controls
        <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl border border-slate-600/20 p-6 mb-8">
          <h2 className="text-xl font-bold text-white mb-4">Demo Controls</h2>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => setShowFormModal(true)}
              className="bg-gradient-to-r from-green-600 to-teal-600 px-6 py-3 rounded-xl font-semibold hover:from-green-700 hover:to-teal-700 transition-all duration-300 text-white"
            >
              Demo: Add Bike Modal
            </button>
            <button
              onClick={() => setShowConfirmModal(true)}
              className="bg-gradient-to-r from-red-600 to-red-700 px-6 py-3 rounded-xl font-semibold hover:from-red-700 hover:to-red-800 transition-all duration-300 text-white"
            >
              Demo: Delete Confirmation
            </button>
          </div>
          <p className="text-gray-400 text-sm mt-4">
            Note: This is a demo. The BikeManagement component below will show mock data since API endpoints may not be available.
          </p>
        </div> */}

        {/* Bike Management Component */}
        <BikeManagement user={mockUser} />

        {/* Demo Modals */}
        <BikeFormModal
          isOpen={showFormModal}
          onClose={() => setShowFormModal(false)}
          onSubmit={handleFormSubmit}
          bike={null}
          isLoading={isFormLoading}
        />

        <ConfirmationModal
          isOpen={showConfirmModal}
          onClose={() => setShowConfirmModal(false)}
          onConfirm={handleConfirmAction}
          title="Delete Bike Demo"
          message="This is a demonstration of the delete confirmation dialog. In the real application, this would permanently delete the selected bike."
          confirmText="Delete"
          isDestructive={true}
          isLoading={isConfirmLoading}
        />
      </div>
    </div>
  );
};

export default BikeManagementDemo;
