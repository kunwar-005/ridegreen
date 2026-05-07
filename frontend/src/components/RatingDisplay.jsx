import { useState, useEffect } from "react";
import { Star, MessageCircle, User } from "lucide-react";
import { getUserRatings } from "../api/ratingAPI";

const RatingDisplay = ({ userId, showAll = false, limit = 5 }) => {
  const [ratings, setRatings] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalRatings, setTotalRatings] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      fetchRatings();
    } else {
      setLoading(false);
    }
  }, [userId]);

  // Listen for rating submissions to refresh ratings in real-time
  useEffect(() => {
    const handleRatingSubmitted = (event) => {
      const { ratedUserId } = event.detail;
      // If this rating display is for the user who was rated, refresh the ratings
      if (String(ratedUserId) === String(userId)) {
        fetchRatings();
      }
    };

    window.addEventListener("ratingSubmitted", handleRatingSubmitted);

    return () => {
      window.removeEventListener("ratingSubmitted", handleRatingSubmitted);
    };
  }, [userId]);

  const fetchRatings = async () => {
    try {
      const res = await getUserRatings(userId);
      setRatings(res.data.ratings || []);
      setAverageRating(res.data.averageRating || 0);
      setTotalRatings(res.data.totalRatings || 0);
    } catch (error) {
      console.error("Failed to fetch ratings:", error);
      setRatings([]);
      setAverageRating(0);
      setTotalRatings(0);
    } finally {
      setLoading(false);
    }
  };

  const displayRatings = showAll ? ratings : ratings.slice(0, limit);

  const renderStars = (rating) => {
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300"
            }`}
          />
        ))}
      </div>
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="text-center py-4 text-gray-500">Loading ratings...</div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Average Rating Summary */}
      {totalRatings > 0 && (
        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg p-4 border border-yellow-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Star className="w-6 h-6 fill-yellow-400 text-yellow-400" />
                <span className="text-2xl font-bold text-gray-900">
                  {averageRating.toFixed(1)}
                </span>
                <span className="text-gray-600">/ 5.0</span>
              </div>
              <p className="text-sm text-gray-600">
                Based on {totalRatings}{" "}
                {totalRatings === 1 ? "rating" : "ratings"}
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-yellow-600">
                {Math.round(averageRating * 20)}%
              </div>
              <p className="text-xs text-gray-600">Satisfaction</p>
            </div>
          </div>
        </div>
      )}

      {/* Ratings List */}
      {displayRatings.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Star className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>No ratings yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayRatings.map((rating) => {
            const raterName =
              rating.rater?.name?.first || rating.rater?.name || "Anonymous";
            const rideRoute = rating.ride?.route;

            return (
              <div
                key={rating._id}
                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{raterName}</p>
                      {rideRoute && (
                        <p className="text-xs text-gray-500">
                          {rideRoute.originName} → {rideRoute.destinationName}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    {renderStars(rating.rating)}
                    <p className="text-xs text-gray-500 mt-1">
                      {formatDate(rating.createdAt)}
                    </p>
                  </div>
                </div>

                {rating.comment && (
                  <div className="mt-3 pl-13">
                    <div className="flex items-start gap-2">
                      <MessageCircle className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-gray-700">{rating.comment}</p>
                    </div>
                  </div>
                )}

                <div className="mt-2">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {rating.role === "driver" ? "Driver" : "Passenger"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Show More Button */}
      {!showAll && ratings.length > limit && (
        <button className="w-full py-2 text-center text-green-600 hover:text-green-700 font-medium">
          View All {totalRatings} Ratings
        </button>
      )}
    </div>
  );
};

export default RatingDisplay;
