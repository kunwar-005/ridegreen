import api from "../utils/api";

// RIDE MANAGEMENT APIs
export const createRide = (data) => api.post("/rides", data);
export const getRide = (rideId) => api.get(`/rides/${rideId}`);
export const getMyRides = () => api.get("/rides/my");
export const getAllAvailableRides = () => api.get("/rides/all-available");
export const updateRide = (rideId, data) => api.put(`/rides/${rideId}`, data);
export const deleteRide = (rideId) => api.delete(`/rides/${rideId}`);
export const startRide = (rideId) => api.put(`/rides/start/${rideId}`);
export const endRide = (rideId) => api.put(`/rides/end/${rideId}`);
export const completeRide = (rideId, data = {}) => api.put(`/rides/complete/${rideId}`, data);

// RIDE INTERACTION APIs
export const acceptRide = (rideId) => api.post(`/rides/accept/${rideId}`);
export const leaveRide = (rideId) => api.post(`/rides/leave/${rideId}`);
export const getSharedRide = (rideId) => api.get(`/rides/shared/${rideId}`);
export const getMyCompletedRides = () => api.get("/rides/me/completed");

// SEARCH APIs
export const searchRides = (params) => api.get("/search", { params });
