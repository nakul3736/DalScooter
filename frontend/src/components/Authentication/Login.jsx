import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, AlertCircle, CheckCircle, ArrowRight } from 'lucide-react';
import { authenticateUser, getCurrentAuthenticatedUser, storeUserData } from '../../services/authService';
import MFAChallenge from './MFAChallenge';

const Login = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1); // 1: Basic Login, 2: MFA Flow
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authSession, setAuthSession] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Check for success message from email verification
  const successMessage = location.state?.message;
  const prefilledEmail = location.state?.email;

  React.useEffect(() => {
    if (prefilledEmail) {
      setFormData(prev => ({ ...prev, email: prefilledEmail }));
    }
  }, [prefilledEmail]);

  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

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

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setErrors({});
    
    try {
      
      const result = await authenticateUser(formData.email, formData.password);
      
      if (result.success) {
        if (result.isSignedIn) {
          // User is fully authenticated (shouldn't happen with custom auth)
          await handleLoginSuccess(result.user);
        } else if (result.nextStep) {
          // Move to MFA challenges
          setAuthSession(result);
          setCurrentStep(2);
        }
      }
      
    } catch (error) {
      console.error('Login error:', error);
      setErrors({ submit: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSuccess = async (userData = null) => {
    try {
      // Get current user data if not provided
      
        const currentUser = await getCurrentAuthenticatedUser();
        userData = currentUser;
      

      // Prepare user data for the app
      const completeUserData = {
        id: userData?.user?.userId,
        email: userData.tokens.idToken.payload?.email || formData.email,
        firstName: userData.tokens.idToken.payload?.given_name || '',
        lastName: userData.tokens.idToken.payload?.family_name || '',
        userType: userData.tokens.idToken.payload?.['custom:user_type'] || 'customer',
        isAuthenticated: true,
        mfaCompleted: true,
        authenticatedAt: new Date().toISOString()
      };

      // Store user data
      storeUserData(completeUserData);

      // Call parent login handler if provided
      if (onLogin) {
        onLogin(completeUserData);
      }

      if(completeUserData.usertupe === 'franchise') {
      // Navigate to dashboard
      navigate('/dashboard');
      }
      else {
        // Navigate to user profile or home
        navigate('/profile');
      }
      
    } catch (error) {
      console.error('Login success handling error:', error);
      setErrors({ submit: 'Authentication completed but failed to load user data.' });
    }
  };

  const handleMFABack = () => {
    setCurrentStep(1);
    setAuthSession(null);
  };

  // If we're in MFA step, show the MFA component
  if (currentStep === 2 && authSession) {
    return (
      <MFAChallenge
        authSession={authSession}
        userEmail={formData.email}
        onSuccess={handleLoginSuccess}
        onBack={handleMFABack}
      />
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000"></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center space-x-2 mb-6">
            <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
              <span className="text-2xl font-bold text-white">D</span>
            </div>
            <span className="text-2xl py-8 font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              DALScooter
            </span>
          </Link>
          
          <h1 className="text-3xl font-bold text-white mb-2">
            Welcome Back
          </h1>
          <p className="text-gray-400">
            Sign in to your account to continue your journey
          </p>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 bg-green-500/10 border border-green-500/20 rounded-xl p-4">
            <p className="text-green-400 flex items-center">
              <CheckCircle size={16} className="mr-2" />
              {successMessage}
            </p>
          </div>
        )}

        {/* Login Card */}
        <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-600/20">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={20} />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`w-full pl-12 pr-4 py-3 bg-slate-800/50 border rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400 ${
                    errors.email ? 'border-red-500' : 'border-slate-600'
                  }`}
                  placeholder="Enter your email address"
                  autoComplete="email"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-sm text-red-400 flex items-center">
                  <AlertCircle size={16} className="mr-1" />
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={20} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className={`w-full pl-12 pr-12 py-3 bg-slate-800/50 border rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400 ${
                    errors.password ? 'border-red-500' : 'border-slate-600'
                  }`}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-400 flex items-center">
                  <AlertCircle size={16} className="mr-1" />
                  {errors.password}
                </p>
              )}
            </div>

            {/* Remember Me & Forgot Password
            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="w-4 h-4 text-purple-600 bg-slate-700 border-slate-600 rounded focus:ring-purple-500 focus:ring-2"
                />
                <span className="ml-2 text-sm text-gray-300">Remember me</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
              >
                Forgot password?
              </Link>
            </div> */}

            {/* Submit Error */}
            {errors.submit && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                <p className="text-red-400 flex items-center">
                  <AlertCircle size={16} className="mr-2" />
                  {errors.submit}
                </p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-white flex items-center justify-center"
            >
              {isSubmitting ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="ml-2" size={20} />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Register Link */}
        <div className="text-center mt-8">
          <p className="text-gray-400">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="text-purple-400 hover:text-purple-300 transition-colors font-semibold"
            >
              Create one here
            </Link>
          </p>
        </div>

        {/* MFA Info */}
        <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
          <div className="flex items-start space-x-3">
            <CheckCircle className="text-blue-400 mt-0.5" size={20} />
            <div>
              <h4 className="text-sm font-medium text-blue-400 mb-1">
                Enhanced Security
              </h4>
              <p className="text-xs text-gray-400">
                This account uses multi-factor authentication including security questions and Caesar cipher challenges for your protection.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;