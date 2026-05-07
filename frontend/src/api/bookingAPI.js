import api from "../utils/api";

// BOOKING APIs
export const getMyBookings = () => api.get("/bookings/my");
