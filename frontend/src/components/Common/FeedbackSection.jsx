import React, { useState, useEffect } from 'react';
import { MessageSquare, Users, TrendingUp, LogIn } from 'lucide-react';
import FeedbackList from './FeedbackList';
import FeedbackForm from './FeedbackForm';
import { getBikeReviews } from '../../services/apiService';

const FeedbackSection = ({ bikeId, bikeName, user, onLoginRequired, compact = false }) => {
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (bikeId) {
      loadReviews();
    }
  }, [bikeId]);

  const loadReviews = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      const response = await getBikeReviews(bikeId);
      
      const reviewsData = response.reviews || [];
      setReviews(reviewsData);
    } catch (error) {
      setError('Failed to load reviews. Please try again.');
      setReviews([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReviewSubmitted = () => {
    // Refresh reviews after submission
    loadReviews();
    setShowForm(false);
  };

  const handleWriteReview = () => {
    if (!user) {
      if (onLoginRequired) {
        onLoginRequired();
      } else {
        // Default behavior: redirect to login
        window.location.href = '/login';
      }
      return;
    }
    setShowForm(true);
  };

  const getSentimentStats = () => {
    if (!reviews || reviews.length === 0) return null;

    const sentimentCounts = reviews.reduce((acc, review) => {
      const sentiment = review.sentiment || 'NEUTRAL';
      acc[sentiment] = (acc[sentiment] || 0) + 1;
      return acc;
    }, {});

    const total = reviews.length;
    return {
      positive: ((sentimentCounts.POSITIVE || 0) / total * 100).toFixed(0),
      negative: ((sentimentCounts.NEGATIVE || 0) / total * 100).toFixed(0),
      neutral: ((sentimentCounts.NEUTRAL || 0) / total * 100).toFixed(0),
      mixed: ((sentimentCounts.MIXED || 0) / total * 100).toFixed(0),
      total
    };
  };

  const sentimentStats = getSentimentStats();


  // Compact version for vehicle cards
  if (compact) {
    return (
      <div className="space-y-3">
        {/* Compact Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MessageSquare className="text-purple-400" size={16} />
            <h4 className="text-white font-medium text-sm">
              Reviews {reviews.length > 0 && `(${reviews.length})`}
            </h4>
          </div>

          {/* Write Review Button */}
          {!showForm && (
            <button
              onClick={handleWriteReview}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-medium py-1 px-3 rounded-lg transition-all duration-300 flex items-center space-x-1 text-xs"
            >
              {user ? (
                <>
                  <MessageSquare size={12} />
                  <span>Review</span>
                </>
              ) : (
                <>
                  <LogIn size={12} />
                  <span>Login</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Compact Sentiment Stats */}
        {sentimentStats && sentimentStats.total > 0 && (
          <div className="bg-slate-700/30 rounded-lg p-2 border border-slate-600/20">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <div className="text-green-400 text-sm font-bold">{sentimentStats.positive}%</div>
                <div className="text-xs text-gray-400">Positive</div>
              </div>
              <div>
                <div className="text-gray-400 text-sm font-bold">{sentimentStats.neutral}%</div>
                <div className="text-xs text-gray-400">Neutral</div>
              </div>
              <div>
                <div className="text-red-400 text-sm font-bold">{sentimentStats.negative}%</div>
                <div className="text-xs text-gray-400">Negative</div>
              </div>
              <div>
                <div className="text-purple-400 text-sm font-bold">{sentimentStats.total}</div>
                <div className="text-xs text-gray-400">Total</div>
              </div>
            </div>
          </div>
        )}

        {/* Compact Reviews List - Show only first 2 reviews */}
        {reviews.length > 0 && (
          <div className="space-y-2">
            {reviews.slice(0, 2).map((review) => (
              <div
                key={review.reviewId}
                className="bg-slate-700/30 rounded-lg p-2 border border-slate-600/20"
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="text-white font-medium text-xs">
                    {review.username || 'Anonymous User'}
                  </div>
                  {review.sentiment && (
                    <div className={`px-1 py-0.5 rounded-full text-xs font-medium ${
                      review.sentiment === 'POSITIVE' ? 'bg-green-500/20 text-green-400' :
                      review.sentiment === 'NEGATIVE' ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {review.sentiment.toLowerCase()}
                    </div>
                  )}
                </div>
                <div className="text-gray-300 text-xs leading-relaxed line-clamp-2">
                  {review.review}
                </div>
              </div>
            ))}
            {reviews.length > 2 && (
              <div className="text-center">
                <button
                  onClick={() => setShowForm(false)}
                  className="text-purple-400 hover:text-purple-300 text-xs"
                >
                  View all {reviews.length} reviews
                </button>
              </div>
            )}
          </div>
        )}

        {/* Compact Review Form */}
        {showForm && user && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h5 className="text-white font-medium text-sm">Write Review</h5>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-white text-xs px-2 py-1 rounded border border-slate-600 hover:border-slate-500 transition-colors"
              >
                Cancel
              </button>
            </div>
            <FeedbackForm
              bikeId={bikeId}
              user={user}
              onReviewSubmitted={handleReviewSubmitted}
            />
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-2">
            <div className="flex items-center space-x-1 text-red-400">
              <MessageSquare size={12} />
              <span className="text-xs">{error}</span>
            </div>
          </div>
        )}

        {/* Login Prompt for Guests */}
        {!user && !showForm && reviews.length === 0 && (
          <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-lg p-2 text-center">
            <p className="text-gray-400 text-xs mb-2">
              Be the first to review this bike!
            </p>
            <button
              onClick={handleWriteReview}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-medium py-1 px-3 rounded-lg transition-all duration-300 text-xs"
            >
              Login to Review
            </button>
          </div>
        )}
      </div>
    );
  }

  // Full version (existing code)
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <MessageSquare className="text-purple-400" size={24} />
          <div>
            <h3 className="text-xl font-bold text-white">Reviews & Feedback</h3>
            <p className="text-gray-400 text-sm">
              {bikeName && `See what others say about ${bikeName}`}
            </p>
          </div>
        </div>

        {/* Write Review Button */}
        {!showForm && (
          <button
            onClick={handleWriteReview}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-medium py-2 px-4 rounded-lg transition-all duration-300 flex items-center space-x-2"
          >
            {user ? (
              <>
                <MessageSquare size={16} />
                <span>Write Review</span>
              </>
            ) : (
              <>
                <LogIn size={16} />
                <span>Login to Review</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Sentiment Statistics */}
      {sentimentStats && sentimentStats.total > 0 && (
        <div className="bg-slate-700/30 rounded-lg p-4 border border-slate-600/20">
          <div className="flex items-center space-x-2 mb-3">
            <TrendingUp className="text-purple-400" size={16} />
            <h4 className="text-white font-medium text-sm">Review Summary</h4>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-green-400 text-lg font-bold">{sentimentStats.positive}%</div>
              <div className="text-xs text-gray-400">Positive</div>
            </div>
            <div className="text-center">
              <div className="text-gray-400 text-lg font-bold">{sentimentStats.neutral}%</div>
              <div className="text-xs text-gray-400">Neutral</div>
            </div>
            <div className="text-center">
              <div className="text-red-400 text-lg font-bold">{sentimentStats.negative}%</div>
              <div className="text-xs text-gray-400">Negative</div>
            </div>
            <div className="text-center">
              <div className="text-purple-400 text-lg font-bold">{sentimentStats.total}</div>
              <div className="text-xs text-gray-400">Total Reviews</div>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4">
          <div className="flex items-center space-x-2 text-red-400">
            <MessageSquare size={16} />
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      {/* Review Form */}
      {showForm && user && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-white font-medium">Write Your Review</h4>
            <button
              onClick={() => setShowForm(false)}
              className="text-gray-400 hover:text-white text-sm px-3 py-1 rounded border border-slate-600 hover:border-slate-500 transition-colors"
            >
              Cancel
            </button>
          </div>
          <FeedbackForm
            bikeId={bikeId}
            user={user}
            onReviewSubmitted={handleReviewSubmitted}
          />
        </div>
      )}

      {/* Reviews List */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <Users className="text-purple-400" size={16} />
          <h4 className="text-white font-medium">
            User Reviews {reviews.length > 0 && `(${reviews.length})`}
          </h4>
        </div>
        
        <FeedbackList reviews={reviews} isLoading={isLoading} />
      </div>

      {/* Login Prompt for Guests */}
      {!user && !showForm && reviews.length > 0 && (
        <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-lg p-4 text-center">
          <MessageSquare className="text-purple-400 mx-auto mb-2" size={24} />
          <h4 className="text-white font-medium mb-2">Share Your Experience</h4>
          <p className="text-gray-400 text-sm mb-3">
            Have you used this bike? Help others by sharing your review!
          </p>
          <button
            onClick={handleWriteReview}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-medium py-2 px-6 rounded-lg transition-all duration-300"
          >
            Login to Write Review
          </button>
        </div>
      )}
    </div>
  );
};

export default FeedbackSection;