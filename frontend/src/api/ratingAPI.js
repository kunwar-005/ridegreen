import api from "../utils/api";

// RATING APIs
export const getUserRatings = (userId) => api.get(`/ratings/user/${userId}`);
export const getMyRatingForRide = (rideId) => api.get(`/ratings/ride/${rideId}/my`);
export const submitRating = (rideId, ratingData) => api.post(`/ratings/ride/${rideId}`, ratingData);
