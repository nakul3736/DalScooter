import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, CheckCircle, AlertCircle, ArrowLeft, RotateCcw, Timer } from 'lucide-react';
import { confirmUserRegistration, resendVerificationCode } from '../../services/authService';

const EmailVerification = () => {
  const [verificationCode, setVerificationCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');
  const [countdown, setCountdown] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();
  
  // Get email from registration or redirect to register
  const email = location.state?.email;

  useEffect(() => {
    if (!email) {
      navigate('/register');
    }
  }, [email, navigate]);

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleInputChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').substring(0, 6); // Only digits, max 6
    setVerificationCode(value);
    
    if (errors.verificationCode) {
      setErrors({});
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!verificationCode.trim()) {
      newErrors.verificationCode = 'Verification code is required';
    } else if (verificationCode.length !== 6) {
      newErrors.verificationCode = 'Verification code must be 6 digits';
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
      const result = await confirmUserRegistration(email, verificationCode);
      
      if (result.success) {
        setSuccessMessage(result.message);
        
        // Redirect to login after 2 seconds
        setTimeout(() => {
          navigate('/login', { 
            state: { 
              message: 'Email verified successfully! Please sign in.',
              email: email 
            } 
          });
        }, 2000);
      }
      
    } catch (error) {
      console.error('Email verification error:', error);
      setErrors({ submit: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (countdown > 0) return;

    setIsResending(true);
    setErrors({});
    
    try {
      const result = await resendVerificationCode(email);
      
      if (result.success) {
        setSuccessMessage('Verification code sent! Please check your email.');
        setCountdown(60); // 60 second cooldown
        
        // Clear success message after 5 seconds
        setTimeout(() => setSuccessMessage(''), 5000);
      }
      
    } catch (error) {
      console.error('Resend verification error:', error);
      setErrors({ resend: error.message });
    } finally {
      setIsResending(false);
    }
  };

  if (!email) {
    return null; // Will redirect to register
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
          
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Mail className="text-white" size={32} />
          </div>
          
          <h1 className="text-3xl font-bold text-white mb-2">
            Verify Your Email
          </h1>
          <p className="text-gray-400 mb-4">
            We've sent a verification code to
          </p>
          <p className="text-purple-400 font-semibold">
            {email}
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

        {/* Verification Card */}
        <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-600/20">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Verification Code Input */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Verification Code
              </label>
              <input
                type="text"
                value={verificationCode}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 bg-slate-800/50 border rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400 text-center text-2xl font-mono tracking-widest ${
                  errors.verificationCode ? 'border-red-500' : 'border-slate-600'
                }`}
                placeholder="000000"
                maxLength="6"
                autoFocus
              />
              {errors.verificationCode && (
                <p className="mt-2 text-sm text-red-400 flex items-center">
                  <AlertCircle size={16} className="mr-1" />
                  {errors.verificationCode}
                </p>
              )}
            </div>

            {/* Submit Error */}
            {errors.submit && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                <p className="text-red-400 flex items-center">
                  <AlertCircle size={16} className="mr-2" />
                  {errors.submit}
                </p>
              </div>
            )}

            {/* Resend Error */}
            {errors.resend && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                <p className="text-red-400 flex items-center">
                  <AlertCircle size={16} className="mr-2" />
                  {errors.resend}
                </p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || verificationCode.length !== 6}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-white flex items-center justify-center"
            >
              {isSubmitting ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  Verify Email
                  <CheckCircle className="ml-2" size={20} />
                </>
              )}
            </button>
          </form>

          {/* Resend Code */}
          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm mb-3">
              Didn't receive the code?
            </p>
            <button
              onClick={handleResendCode}
              disabled={isResending || countdown > 0}
              className="text-purple-400 hover:text-purple-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 mx-auto"
            >
              {isResending ? (
                <div className="w-4 h-4 border-2 border-purple-400 border-t-transparent rounded-full animate-spin"></div>
              ) : countdown > 0 ? (
                <>
                  <Timer size={16} />
                  <span>Resend in {countdown}s</span>
                </>
              ) : (
                <>
                  <RotateCcw size={16} />
                  <span>Resend Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Back to Register */}
        <div className="flex justify-between items-center mt-8">
          <Link
            to="/register"
            className="flex items-center space-x-2 text-gray-400 hover:text-gray-300 transition-colors"
          >
            <ArrowLeft size={20} />
            <span>Back to Register</span>
          </Link>
          
          <Link
            to="/login"
            className="text-purple-400 hover:text-purple-300 transition-colors"
          >
            Already have an account?
          </Link>
        </div>

        {/* Help Text */}
        <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
          <div className="flex items-start space-x-3">
            <Mail className="text-blue-400 mt-0.5" size={20} />
            <div>
              <h4 className="text-sm font-medium text-blue-400 mb-1">
                Check your email
              </h4>
              <p className="text-xs text-gray-400">
                The verification code may take a few minutes to arrive. 
                Don't forget to check your spam folder.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification; 