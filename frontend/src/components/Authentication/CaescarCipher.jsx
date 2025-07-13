import React, { useState, useEffect } from 'react';
import { ArrowLeft, CheckCircle, AlertCircle, Key, RotateCcw, HelpCircle } from 'lucide-react';
import { respondToCaesarChallenge } from '../../services/authService';

const CaesarCipher = ({ challengeSession, userEmail, onSuccess, onBack }) => {
  const [challenge, setChallenge] = useState('');
  const [shift, setShift] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    // Extract challenge data from the challenge session
    
    if (challengeSession) {
      let challengeText = '';
      let shiftValue = 0;
      
      // Extract from publicChallengeParameters (this is where Lambda puts the data)
      if (challengeSession.publicChallengeParameters) {
        challengeText = challengeSession.publicChallengeParameters.cipher_text || '';
        shiftValue = parseInt(challengeSession.publicChallengeParameters.shift) || 0;
      }
      
      // Fallback to other possible locations
      if (!challengeText) {
        challengeText = challengeSession.challenge || challengeSession.ciper_text || challengeSession.cipher_text || '';
        shiftValue = parseInt(challengeSession.shift) || 0;
      }
      
      if (challengeText && shiftValue > 0) {
        setChallenge(challengeText);
        setShift(shiftValue);
      } else {
        generateFallbackChallenge();
      }
    } else {
      generateFallbackChallenge();
    }
  }, [challengeSession]);

  const generateFallbackChallenge = () => {
    const phrases = [
      'HELLO WORLD',
      'SECURITY CHECK', 
      'DALSCOOTER ROCKS',
      'WELCOME ABOARD'
    ];
    
    const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
    const randomShift = Math.floor(Math.random() * 25) + 1;
    const encodedPhrase = caesarEncode(randomPhrase, randomShift);
    
    setChallenge(encodedPhrase);
    setShift(randomShift);
  };

  const caesarEncode = (text, shift) => {
    return text.split('').map(char => {
      if (char === ' ') return ' ';
      if (char >= 'A' && char <= 'Z') {
        return String.fromCharCode(((char.charCodeAt(0) - 65 + shift) % 26) + 65);
      }
      return char;
    }).join('');
  };

  const caesarDecode = (text, shift) => {
    return caesarEncode(text, 26 - shift);
  };

  const validateAnswer = () => {
    if (!userAnswer.trim()) {
      setErrors({ answer: 'Please enter your decoded message' });
      return false;
    }
    
    setErrors({});
    return true;
  };

  const handleSubmit = async () => {
    if (!validateAnswer()) return;

    setIsSubmitting(true);
    setErrors({});
    
    try {      
      // Send the user's decoded answer to Lambda for verification
      const result = await respondToCaesarChallenge(userAnswer.trim());
            
      if (result.success && result.isSignedIn) {
        // Authentication completed successfully
        onSuccess(result.user);
      } else {
        setErrors({ submit: 'Incorrect decoding. Please try again.' });
        setAttempts(prev => prev + 1);
      }
      
    } catch (error) {
      console.error('Caesar cipher challenge error:', error);
      setErrors({ submit: error.message });
      setAttempts(prev => prev + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAlphabetDisplay = () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const shiftedAlphabet = caesarEncode(alphabet, shift);
    
    return (
      <div className="grid grid-cols-13 gap-1 text-xs font-mono">
        {alphabet.split('').map((char, index) => (
          <div key={index} className="text-center">
            <div className="text-gray-400">{char}</div>
            <div className="text-purple-400">↓</div>
            <div className="text-white font-bold">{shiftedAlphabet[index]}</div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000"></div>
      </div>

      <div className="relative z-10 w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Key className="text-white" size={32} />
          </div>
          
          <h1 className="text-3xl font-bold text-white mb-2">
            Caesar Cipher Challenge
          </h1>
          <p className="text-gray-400">
            Final step: Decode the encrypted message
          </p>
        </div>

        {/* Challenge Card */}
        <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-600/20">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl flex items-center justify-center mx-auto mb-4">
              <Key className="text-white" size={24} />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Decode the Message
            </h2>
            <p className="text-gray-400">
              Use the Caesar cipher to decrypt the encoded text below
            </p>
          </div>

          {/* Challenge Loading State */}
          {!challenge && (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading your challenge...</p>
            </div>
          )}

          {/* Challenge Content */}
          {challenge && (
            <>
              {/* Encoded Message */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Encrypted Message:
                </label>
                <div className="bg-slate-900/50 rounded-xl p-6 border border-slate-600/20 text-center">
                  <p className="text-2xl font-mono font-bold text-purple-400 tracking-wider">
                    {challenge}
                  </p>
                </div>
              </div>

              {/* Shift Information */}
              {shift > 0 && (
                <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                  <div className="flex items-center space-x-2 mb-2">
                    <Key className="text-blue-400" size={20} />
                    <h3 className="font-semibold text-blue-400">Cipher Key</h3>
                  </div>
                  <p className="text-sm text-gray-300">
                    This message has been encoded using a Caesar cipher with a shift of{' '}
                    <span className="font-bold text-purple-400">{shift}</span> positions.
                  </p>
                </div>
              )}

              {/* Help Section */}
              <div className="mb-6">
                <button
                  onClick={() => setShowHint(!showHint)}
                  className="flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors"
                >
                  <HelpCircle size={16} />
                  <span className="text-sm">
                    {showHint ? 'Hide' : 'Show'} decoding help
                  </span>
                </button>
                
                {showHint && shift > 0 && (
                  <div className="mt-4 p-4 bg-slate-800/30 rounded-xl border border-slate-600/20">
                    <h4 className="font-semibold text-white mb-3">How to decode:</h4>
                    <ul className="text-sm text-gray-300 space-y-2 mb-4">
                      <li>• Each letter is shifted backward by {shift} positions in the alphabet</li>
                      <li>• For example: If A is shifted by {shift}, it becomes {caesarEncode('A', shift)}</li>
                      <li>• To decode, shift each letter forward by {shift} positions</li>
                      <li>• Spaces and punctuation remain unchanged</li>
                      <li>• Enter your decoded message in lowercase or uppercase</li>
                    </ul>
                    
                    {attempts >= 2 && (
                      <details className="mt-4">
                        <summary className="cursor-pointer text-purple-400 hover:text-purple-300">
                          Show alphabet mapping
                        </summary>
                        <div className="mt-3 p-3 bg-slate-900/50 rounded-lg overflow-x-auto">
                          {getAlphabetDisplay()}
                        </div>
                      </details>
                    )}
                  </div>
                )}
              </div>

              {/* Answer Input */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Decoded Message *
                  </label>
                  <input
                    type="text"
                    value={userAnswer}
                    onChange={(e) => {
                      setUserAnswer(e.target.value);
                      if (errors.answer) {
                        setErrors({});
                      }
                    }}
                    className={`w-full px-4 py-3 bg-slate-800/50 border rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400 font-mono text-center ${
                      errors.answer ? 'border-red-500' : 'border-slate-600'
                    }`}
                    placeholder="Enter the decoded message"
                    autoFocus
                    disabled={!challenge}
                  />
                  {errors.answer && (
                    <p className="mt-2 text-sm text-red-400 flex items-center">
                      <AlertCircle size={16} className="mr-1" />
                      {errors.answer}
                    </p>
                  )}
                  {attempts > 0 && (
                    <p className="mt-2 text-sm text-yellow-400">
                      Attempts: {attempts}/3 {attempts >= 2 && '(Additional help available above)'}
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

                {/* Action Buttons */}
                <div className="flex space-x-4">
                  <button
                    onClick={handleSubmit}
                    disabled={isSubmitting || !challenge || !userAnswer.trim()}
                    className="flex-1 bg-gradient-to-r from-green-600 to-teal-600 py-3 rounded-xl font-semibold hover:from-green-700 hover:to-teal-700 transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-white flex items-center justify-center"
                  >
                    {isSubmitting ? (
                      <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        Complete Authentication
                        <CheckCircle className="ml-2" size={20} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Back Button and User Info */}
        <div className="flex justify-between items-center mt-8">
          <button
            onClick={onBack}
            className="flex items-center space-x-2 text-gray-400 hover:text-gray-300 transition-colors"
          >
            <ArrowLeft size={20} />
            <span>Back to Security Question</span>
          </button>
          
          <div className="text-sm text-gray-400">
            {userEmail}
          </div>
        </div>

        {/* Final Step Info */}
        <div className="mt-6 p-4 bg-green-500/10 border border-green-500/20 rounded-xl">
          <div className="flex items-start space-x-3">
            <Key className="text-green-400 mt-0.5" size={20} />
            <div>
              <h4 className="text-sm font-medium text-green-400 mb-1">
                Final Authentication Step
              </h4>
              <p className="text-xs text-gray-400">
                This is the last step in your secure authentication process. Once you successfully decode this message, you'll have full access to your account.
              </p>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .grid-cols-13 {
          grid-template-columns: repeat(13, minmax(0, 1fr));
        }
      `}</style>
    </div>
  );
};

export default CaesarCipher;