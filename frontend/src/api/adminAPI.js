import axios from "axios";
import tokenRefreshService from "../services/tokenRefreshService";

// Create admin API instance with admin token
const adminApi = axios.create({
  baseURL: import.meta.env.VITE_APP_API_BASEURL,
  withCredentials: false,
});

// Attach admin token automatically with refresh
adminApi.interceptors.request.use(async (config) => {
  try {
    // Allow opt-out for endpoints like /admin/refresh to avoid recursion
    if (config.headers?.["x-skip-admin-auth"]) {
      delete config.headers["x-skip-admin-auth"];
      return config;
    }

    // Check if this is an admin endpoint
    if (config.url?.includes("/admin/")) {
      // Get a valid admin token (refresh if needed)
      const adminToken = await tokenRefreshService.refreshAdminTokenIfNeeded();
      if (adminToken) {
        config.headers.Authorization = `Bearer ${adminToken}`;
      }
    }
  } catch (error) {
    console.error("Failed to get valid admin token:", error);
  }

  return config;
});

// Global error handler for admin API
adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle authentication errors
    if (error?.response?.status === 401 || error?.response?.status === 403) {
      // Clear invalid admin tokens
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminRefreshToken");
      localStorage.removeItem("adminData");

      // Redirect to admin login if not already there
      if (window.location.pathname !== "/admin/login") {
        window.location.href = "/admin/login";
      }
    }

    const message = error?.response?.data?.message || "Something went wrong";
    return Promise.reject(new Error(message));
  }
);

// ADMIN AUTHENTICATION
export const adminLogin = (credentials) => adminApi.post("/admin/login", credentials);
export const refreshAdminToken = (data) =>
  adminApi.post("/admin/refresh", data, {
    headers: { "x-skip-admin-auth": "true" },
  });

// ADMIN DASHBOARD
export const getAdminStats = () => adminApi.get("/admin/stats");
export const getAdminCO2Stats = () => adminApi.get("/admin/co2");

// USER MANAGEMENT
export const getAdminUsers = (params = {}) => adminApi.get("/admin/users", { params });
export const updateUserVerification = (userId, data) => adminApi.put(`/admin/users/${userId}/verify`, data);
export const updateUserStatus = (userId, data) => adminApi.put(`/admin/users/${userId}/ban`, data);

// RIDE MANAGEMENT
export const getAdminRides = (params = {}) => adminApi.get("/admin/rides", { params });
export const updateRideStatus = (rideId, data) => adminApi.put(`/admin/rides/${rideId}`, data);
