import React from 'react';
import { User, Calendar, ThumbsUp, ThumbsDown, Meh, Star } from 'lucide-react';

const FeedbackList = ({ reviews, isLoading }) => {
  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case 'POSITIVE':
        return <ThumbsUp className="text-green-400" size={16} />;
      case 'NEGATIVE':
        return <ThumbsDown className="text-red-400" size={16} />;
      case 'MIXED':
        return <Star className="text-yellow-400" size={16} />;
      default:
        return <Meh className="text-gray-400" size={16} />;
    }
  };

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'POSITIVE':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'NEGATIVE':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'MIXED':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Unknown date';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, index) => (
          <div key={index} className="bg-slate-700/30 rounded-lg p-4 animate-pulse">
            <div className="flex items-center space-x-3 mb-3">
              <div className="w-8 h-8 bg-slate-600 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-slate-600 rounded w-24 mb-2"></div>
                <div className="h-3 bg-slate-600 rounded w-32"></div>
              </div>
              <div className="w-16 h-6 bg-slate-600 rounded"></div>
            </div>
            <div className="space-y-2">
              <div className="h-4 bg-slate-600 rounded w-full"></div>
              <div className="h-4 bg-slate-600 rounded w-3/4"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!reviews || reviews.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-4xl mb-4">💬</div>
        <h3 className="text-lg font-medium text-white mb-2">No reviews yet</h3>
        <p className="text-gray-400 text-sm">
          Be the first to share your experience with this bike!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <div
          key={review.reviewId}
          className="bg-slate-700/30 rounded-lg p-4 border border-slate-600/20 hover:border-slate-500/30 transition-colors"
        >
          {/* Review Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                <User className="text-white" size={14} />
              </div>
              <div>
                <div className="text-white font-medium text-sm">
                  {review.username || 'Anonymous User'}
                </div>
                <div className="flex items-center space-x-2 text-xs text-gray-400">
                  <Calendar size={12} />
                  <span>{formatDate(review.createdAt)}</span>
                </div>
              </div>
            </div>
            
            {/* Sentiment Badge */}
            {review.sentiment && (
              <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium border ${getSentimentColor(review.sentiment)}`}>
                {getSentimentIcon(review.sentiment)}
                <span className="capitalize">{review.sentiment.toLowerCase()}</span>
              </div>
            )}
          </div>

          {/* Review Content */}
          <div className="text-gray-300 text-sm leading-relaxed">
            {review.review}
          </div>
        </div>
      ))}
    </div>
  );
};

export default FeedbackList;