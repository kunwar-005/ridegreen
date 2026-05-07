import api from "../utils/api";

// CHAT APIs
export const getRideChat = (rideId) => api.get(`/chat/ride/${rideId}`);
export const sendChatMessage = (rideId, message) => api.post(`/chat/ride/${rideId}`, { message });
