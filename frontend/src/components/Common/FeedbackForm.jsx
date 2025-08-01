import React, { useState } from 'react';
import { Send, MessageSquare, AlertCircle, User } from 'lucide-react';
import { submitBikeReview } from '../../services/apiService';
import { getCurrentUser } from 'aws-amplify/auth';

const FeedbackForm = ({ bikeId, onReviewSubmitted, user }) => {
  const [reviewText, setReviewText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!reviewText.trim()) {
      setError('Please write a review before submitting.');
      return;
    }

    if (reviewText.trim().length < 10) {
      setError('Review must be at least 10 characters long.');
      return;
    }

    if (reviewText.trim().length > 5000) {
      setError('Review cannot exceed 5000 characters.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      setSuccess('');

      // Get current user details
      const currentUser = await getCurrentUser();
      const username = currentUser.username || user?.email || 'Anonymous';

      const reviewData = {
        bikeId,
        username,
        review: reviewText.trim()
      };

      await submitBikeReview(reviewData);
      
      setSuccess('Review submitted successfully!');
      setReviewText('');
      
      // Notify parent component to refresh reviews
      if (onReviewSubmitted) {
        onReviewSubmitted();
      }

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);

    } catch (error) {
      console.error('Error submitting review:', error);
      
      if (error.status === 401) {
        setError('Please log in to submit a review.');
      } else if (error.status === 400) {
        setError(error.message || 'Invalid review data. Please check your input.');
      } else {
        setError(error.message || 'Failed to submit review. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const characterCount = reviewText.length;
  const maxCharacters = 5000;
  const isNearLimit = characterCount > maxCharacters * 0.9;

  return (
    <div className="bg-slate-700/30 rounded-lg p-4 border border-slate-600/20">
      <div className="flex items-center space-x-2 mb-4">
        <MessageSquare className="text-purple-400" size={20} />
        <h4 className="text-white font-medium">Share Your Experience</h4>
      </div>

      {/* Success Message */}
      {success && (
        <div className="mb-4 p-3 bg-green-500/20 border border-green-500/30 rounded-lg">
          <div className="flex items-center space-x-2 text-green-400">
            <AlertCircle size={16} />
            <span className="text-sm">{success}</span>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg">
          <div className="flex items-center space-x-2 text-red-400">
            <AlertCircle size={16} />
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* User Info */}
        <div className="flex items-center space-x-2 text-sm text-gray-400">
          <User size={16} />
          <span>Posting as: {user?.email || user?.username || 'User'}</span>
        </div>

        {/* Review Textarea */}
        <div className="relative">
          <textarea
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="Write your review here... Share your experience with this bike, its condition, performance, or any other feedback that would help future riders."
            disabled={isSubmitting}
            className="w-full h-32 px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 resize-none disabled:opacity-50"
            maxLength={maxCharacters}
          />
          
          {/* Character Count */}
          <div className={`absolute bottom-3 right-3 text-xs ${
            isNearLimit ? 'text-yellow-400' : 'text-gray-500'
          }`}>
            {characterCount}/{maxCharacters}
          </div>
        </div>

        {/* Tips */}
        <div className="text-xs text-gray-400 space-y-1">
          <p>💡 <strong>Tips for helpful reviews:</strong></p>
          <ul className="ml-4 space-y-1">
            <li>• Describe the bike's condition and performance</li>
            <li>• Mention ease of use and comfort</li>
            <li>• Share any issues or highlights</li>
            <li>• Be honest and constructive</li>
          </ul>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || !reviewText.trim() || reviewText.length < 10}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center space-x-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Submitting...</span>
            </>
          ) : (
            <>
              <Send size={16} />
              <span>Submit Review</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default FeedbackForm;