import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Common/Header';
import Footer from './components/Common/Footer';
import Home from './pages/Home';
import ScooterCatalog from './pages/ScooterCatalog';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import Login from './components/Authentication/Login';
import Register from './components/Authentication/Register';
import EmailVerification from './components/Authentication/EmailVerification';
import GuestDashboard from './components/Dashboard/GuestDashboard';
import CustomerDashboard from './components/Dashboard/CustomerDashboard';
import CustomerBookings from './components/Dashboard/CustomerBookings';
import CustomerSupport from './components/Dashboard/CustomerSupport';
import FranchiseDashboard from './components/Dashboard/FranchiseDashboard';
import FranchiseSupport from './components/Dashboard/FranchiseSupport';
import ForgotPassword from './components/Authentication/ForgotPassword';
import ResetPassword from './components/Authentication/ResetPassword';
import ChatWidget from './components/Chatbot/ChatWidget';
import Contact from './pages/Contact';
import { getCurrentAuthenticatedUser, logoutUser, getStoredUserData, clearStoredUserData } from './services/authService';
import './App.css'

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      // First check if there's stored user data
      const storedUser = getStoredUserData();
      if (storedUser) {
        // Verify the user is still authenticated with Amplify
        const authResult = await getCurrentAuthenticatedUser();
        if (authResult.isAuthenticated) {
          // Update user data with latest info from Amplify if available
          const updatedUser = {
            ...storedUser,
            ...authResult.user?.attributes && {
              email: authResult.tokens.idToken.payload.email,
              firstName: authResult.tokens.idToken.payload.given_name || storedUser.firstName,
              lastName: authResult.tokens.idToken.payload.family_name || storedUser.lastName,
              userType: authResult.tokens.idToken.payload["custom:user_type"] || storedUser.userType,
              userId: authResult.user.userId
            }
          };
          setUser(updatedUser);
        } else {
          // Clear invalid session
          clearStoredUserData();
        }
      }
    } catch (error) {
      console.log('No authenticated user found:', error);
      // Clear any invalid stored data
      clearStoredUserData();
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
      // Clear user state even if logout fails
      setUser(null);
      clearStoredUserData();
    }
  };

  const getUserType = (user) => {
    // Determine user type based on stored userType or email
    if (!user) return 'guest';
    
    // Check both possible property names for user type
    if (user.user_type) {
      return user.user_type;
    }
    
    if (user.userType) {
      return user.userType;
    }
    
    // Fallback logic - default to customer for authenticated users
    if (user.email && user.isAuthenticated) {
      return 'customer';
    }
    
    return 'guest';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading DALScooter...</p>
        </div>
      </div>
    );
  }

  const userType = getUserType(user);

  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <Header user={user} onLogout={handleLogout} />
        
        <main className="min-h-screen">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/catalog" element={<ScooterCatalog />} />
            <Route path="/profile" element={<Profile user={user} />} />
            <Route path="/login" element={<Login onLogin={handleLogin} />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<EmailVerification />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/bookings" element={<CustomerBookings user={user} />} />
            <Route path="/support" element={<CustomerSupport user={user} />} />
            <Route path="/admin" element={<AdminDashboard />} />
            
            <Route 
              path="/dashboard" 
              element={
                userType === 'franchise' ? <FranchiseDashboard user={user} /> :
                userType === 'customer' ? <CustomerDashboard user={user} /> :
                <GuestDashboard />
              } 
            />
            <Route path="/franchise-support" element={<FranchiseSupport user={user} />} />
          </Routes>
        </main>

        <Footer />
        <ChatWidget user={user} />
      </div>
    </Router>
  );
}

export default App;