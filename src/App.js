import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Common/Header';
import Footer from './components/Common/Footer';
import Home from './pages/Home';
import ScooterCatalog from './pages/ScooterCatalog';
import Profile from './pages/Profile';
import Login from './components/Authentication/Login';
import Register from './components/Authentication/Register';
import GuestDashboard from './components/Dashboard/GuestDashboard';
import CustomerDashboard from './components/Dashboard/CustomerDashboard';
import FranchiseDashboard from './components/Dashboard/FranchiseDashboard';
import ForgotPassword from './components/Authentication/ForgotPassword';
import ResetPassword from './components/Authentication/ResetPassword';
import ChatWidget from './components/Chatbot/ChatWidget';
import Contact from './pages/Contact';
import './App.css'

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    const token = localStorage.getItem('dalscooter_token');
    const userData = localStorage.getItem('dalscooter_user');
    
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('dalscooter_token', userData.token);
    localStorage.setItem('dalscooter_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('dalscooter_token');
    localStorage.removeItem('dalscooter_user');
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
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/register" element={<Register />} />
            
            <Route 
              path="/dashboard" 
              element={
                user?.userType === 'franchise' ? <FranchiseDashboard user={user} /> :
                user?.userType === 'customer' ? <CustomerDashboard user={user} /> :
                <GuestDashboard />
              } 
            />
          </Routes>
        </main>

        <Footer />
        <ChatWidget user={user} />
      </div>
    </Router>
  );
}

export default App;