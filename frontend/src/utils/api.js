import axios from "axios";
import tokenRefreshService from "../services/tokenRefreshService";

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_API_BASEURL, // backend prefix
  withCredentials: false,
});

// Attach JWT token automatically with refresh
api.interceptors.request.use(async (config) => {
  // Allow certain requests (login/refresh) to skip auth handling
  if (config.headers?.["x-skip-auth"]) {
    delete config.headers["x-skip-auth"];
    return config;
  }

  try {
    // Get a valid token (refresh if needed)
    const token = await tokenRefreshService.getValidToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.error("Failed to get valid token:", error);
    // If token refresh fails, the user will be logged out automatically
  }

  return config;
});

// Global error handler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error?.response?.data?.message || "Something went wrong";
    return Promise.reject(new Error(message));
  }
);

export default api;
