import React, { useState, useEffect } from 'react';
import { ArrowLeft, CheckCircle, AlertCircle, Shield, Key, Lock } from 'lucide-react';
import { respondToSecurityChallenge } from '../../services/authService';
import CaesarCipher from './CaescarCipher';

const MFAChallenge = ({ authSession, userEmail, onSuccess, onBack }) => {
  const [currentFactor, setCurrentFactor] = useState(2); // Start with 2nd factor (security question)
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [factorStatus, setFactorStatus] = useState({
    1: 'completed', // Password already validated
    2: 'pending',   // Security question
    3: 'pending'    // Caesar cipher
  });
  const [securityQuestion, setSecurityQuestion] = useState('');
  const [challengeSession, setChallengeSession] = useState(null);

  useEffect(() => {
    // Extract security question from challenge parameters
    if (authSession?.nextStep) {
      const nextStep = authSession.nextStep;
            
      // Try to get security question from different possible locations
      let question = null;
      
      // Check public challenge parameters first (this is where Lambda puts the question)
      if (nextStep.additionalInfo?.publicChallengeParameters?.question) {
        question = nextStep.additionalInfo.publicChallengeParameters.question;
      } else if (nextStep.additionalInfo?.question) {
        question = nextStep.additionalInfo.question;
      } else if (nextStep.additionalInfo?.challengeParameters?.question) {
        question = nextStep.additionalInfo.challengeParameters.question;
      }
      
      if (question) {
        setSecurityQuestion(question);
      } else {
        setSecurityQuestion('Loading your security question...');
      }
      
      setChallengeSession(nextStep.additionalInfo);
    }
  }, [authSession]);

  const validateSecurityAnswer = () => {
    if (!securityAnswer.trim()) {
      setErrors({ securityAnswer: 'Security answer is required' });
      return false;
    }
    setErrors({});
    return true;
  };

  const handleSecurityQuestionSubmit = async () => {
    if (!validateSecurityAnswer()) return;

    setIsSubmitting(true);
    setErrors({});
    
    try {
      const result = await respondToSecurityChallenge(securityAnswer);
      
      if (result.success) {
        if (result.isSignedIn) {
          // User is fully authenticated after security question
          setFactorStatus(prev => ({ ...prev, 2: 'completed', 3: 'completed' }));
          onSuccess(result.user);
        } else if (result.nextStep) {
          // Move to Caesar cipher challenge          
          setFactorStatus(prev => ({ ...prev, 2: 'completed' }));
          
          // Pass the complete challenge information to Caesar cipher
          const challengeData = result.challengeParameters || result.nextStep.additionalInfo;
          setChallengeSession(challengeData);
          setCurrentFactor(3);
        }
      }
      
    } catch (error) {
      console.error('Security question error:', error);
      setErrors({ securityAnswer: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCaesarCipherSuccess = (user) => {
    setFactorStatus(prev => ({ ...prev, 3: 'completed' }));
    
    // Authentication completed successfully
    onSuccess(user);
  };

  const handleCaesarCipherBack = () => {
    setCurrentFactor(2);
  };

  const handleFactorBack = () => {
    onBack();
  };

  const getFactorIcon = (factor) => {
    switch (factor) {
      case 1: return Lock;
      case 2: return Shield;
      case 3: return Key;
      default: return CheckCircle;
    }
  };

  const getFactorLabel = (factor) => {
    switch (factor) {
      case 1: return 'Password';
      case 2: return 'Security Question';
      case 3: return 'Caesar Cipher';
      default: return '';
    }
  };

  const getFactorColor = (factor) => {
    const status = factorStatus[factor];
    const isActive = factor === currentFactor;
    
    switch (status) {
      case 'completed': return 'text-green-400 border-green-400 bg-green-400/10';
      case 'pending': 
        return isActive 
          ? 'text-purple-400 border-purple-400 bg-purple-400/10' 
          : 'text-gray-400 border-gray-600 bg-gray-600/10';
      default: return 'text-gray-400 border-gray-600 bg-gray-600/10';
    }
  };

  // Show Caesar cipher component if we're on that step
  if (currentFactor === 3) {
    return (
      <CaesarCipher
        challengeSession={challengeSession}
        userEmail={userEmail}
        onSuccess={handleCaesarCipherSuccess}
        onBack={handleCaesarCipherBack}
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
          <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Shield className="text-white" size={32} />
          </div>
          
          <h1 className="text-3xl font-bold text-white mb-2">
            Multi-Factor Authentication
          </h1>
          <p className="text-gray-400">
            Additional security verification required
          </p>
        </div>

        {/* MFA Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            {[1, 2, 3].map((factor) => {
              const Icon = getFactorIcon(factor);
              const isActive = factor === currentFactor;
              const status = factorStatus[factor];
              
              return (
                <React.Fragment key={factor}>
                  <div className={`relative w-12 h-12 rounded-xl border-2 flex items-center justify-center transition-all duration-300 ${
                    getFactorColor(factor)
                  } ${isActive ? 'scale-110' : ''}`}>
                    {status === 'completed' ? (
                      <CheckCircle size={24} />
                    ) : (
                      <Icon size={24} />
                    )}
                    {isActive && (
                      <div className="absolute inset-0 rounded-xl bg-purple-400/20 animate-pulse"></div>
                    )}
                  </div>
                  {factor < 3 && (
                    <div className={`w-8 h-1 transition-all duration-300 ${
                      factorStatus[factor] === 'completed' ? 'bg-gradient-to-r from-green-400 to-green-500' : 'bg-gray-600'
                    }`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
          
          <div className="text-center mt-4">
            <p className="text-sm text-gray-400">
              Factor {currentFactor} of 3: {getFactorLabel(currentFactor)}
            </p>
          </div>
        </div>

        {/* Security Question Card */}
        {currentFactor === 2 && (
          <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-600/20">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Shield className="text-white" size={24} />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                Security Question
              </h2>
              <p className="text-gray-400">
                Please answer your security question to continue
              </p>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Security Question:
                </label>
                <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-600/20">
                  <p className="text-white font-medium">
                    {securityQuestion || 'Loading your security question...'}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Your Answer *
                </label>
                <input
                  type="text"
                  value={securityAnswer}
                  onChange={(e) => {
                    setSecurityAnswer(e.target.value);
                    if (errors.securityAnswer) {
                      setErrors({});
                    }
                  }}
                  className={`w-full px-4 py-3 bg-slate-800/50 border rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400 ${
                    errors.securityAnswer ? 'border-red-500' : 'border-slate-600'
                  }`}
                  placeholder="Enter your answer"
                  autoFocus
                  disabled={!securityQuestion}
                />
                {errors.securityAnswer && (
                  <p className="mt-2 text-sm text-red-400 flex items-center">
                    <AlertCircle size={16} className="mr-1" />
                    {errors.securityAnswer}
                  </p>
                )}
              </div>

              <button
                onClick={handleSecurityQuestionSubmit}
                disabled={isSubmitting || !securityQuestion || !securityAnswer.trim()}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-white flex items-center justify-center"
              >
                {isSubmitting ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    Verify Answer
                    <CheckCircle className="ml-2" size={20} />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Back Button */}
        <div className="flex justify-between items-center mt-8">
          <button
            onClick={handleFactorBack}
            className="flex items-center space-x-2 text-gray-400 hover:text-gray-300 transition-colors"
          >
            <ArrowLeft size={20} />
            <span>Back to Login</span>
          </button>
          
          <div className="text-sm text-gray-400">
            {userEmail}
          </div>
        </div>

        {/* Security Info */}
        <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
          <div className="flex items-start space-x-3">
            <Shield className="text-blue-400 mt-0.5" size={20} />
            <div>
              <h4 className="text-sm font-medium text-blue-400 mb-1">
                Enhanced Security
              </h4>
              <p className="text-xs text-gray-400">
                This multi-factor authentication ensures that only you can access your account, even if someone knows your password.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MFAChallenge;