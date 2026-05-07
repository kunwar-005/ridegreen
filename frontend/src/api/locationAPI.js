import api from "../utils/api";

// LOCATION APIs
export const getRideLocation = (rideId) => api.get(`/location/ride/${rideId}`);
