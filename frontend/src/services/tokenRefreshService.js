import { refreshTokenThunk } from "../store/thunks/authThunks";
import { store } from "../store/store";
import decodeJwt from "../utils/decodeJwt";

class TokenRefreshService {
  constructor() {
    this.refreshPromise = null;
    this.adminRefreshPromise = null;
    this.checkInterval = null;
    this.adminCheckInterval = null;
  }

  // Decode JWT token to get expiration time
  decodeToken(token) {
    const payload = decodeJwt(token);
    if (!payload) return null;

    return {
      exp: payload.exp,
      iat: payload.iat,
      userId: payload.userId,
      role: payload.role,
    };
  }

  // Check if token is expired or will expire soon
  isTokenExpiringSoon(token, thresholdMinutes = 2) {
    if (!token) return true;

    const decoded = this.decodeToken(token);
    if (!decoded || !decoded.exp) return true;

    const now = Math.floor(Date.now() / 1000);
    const timeUntilExpiry = decoded.exp - now;
    const thresholdSeconds = thresholdMinutes * 60;

    return timeUntilExpiry <= thresholdSeconds;
  }

  // Refresh token if needed
  async refreshTokenIfNeeded() {
    const state = store.getState();
    const { token, refreshToken, isAuthenticated } = state.auth;

    if (!isAuthenticated || !token || !refreshToken) {
      return null;
    }

    // Check if token needs refresh
    if (!this.isTokenExpiringSoon(token)) {
      return token;
    }

    // If already refreshing, wait for it
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    try {
      this.refreshPromise = store.dispatch(refreshTokenThunk()).unwrap();
      const result = await this.refreshPromise;

      this.refreshPromise = null;

      return result.token;
    } catch (error) {
      this.refreshPromise = null;
      throw error;
    }
  }

  // Refresh admin token if needed
  async refreshAdminTokenIfNeeded() {
    const adminToken = localStorage.getItem("adminToken");
    const adminRefreshToken = localStorage.getItem("adminRefreshToken");

    if (!adminToken || !adminRefreshToken) {
      return null;
    }

    // Check if admin token needs refresh
    if (!this.isTokenExpiringSoon(adminToken)) {
      return adminToken;
    }

    // If already refreshing admin token, wait for it
    if (this.adminRefreshPromise) {
      return this.adminRefreshPromise;
    }

    try {
      this.adminRefreshPromise = this.performAdminTokenRefresh();
      const result = await this.adminRefreshPromise;

      this.adminRefreshPromise = null;

      return result.token;
    } catch (error) {
      this.adminRefreshPromise = null;
      throw error;
    }
  }

  // Perform admin token refresh
  async performAdminTokenRefresh() {
    const { refreshAdminToken } = await import("../api/adminAPI");
    const adminRefreshToken = localStorage.getItem("adminRefreshToken");

    const response = await refreshAdminToken({
      refreshToken: adminRefreshToken,
    });
    const { token, refreshToken: newRefreshToken } = response.data;

    // Update localStorage
    localStorage.setItem("adminToken", token);
    localStorage.setItem("adminRefreshToken", newRefreshToken);

    return { token, refreshToken: newRefreshToken };
  }

  // Start automatic token checking
  startTokenCheck() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    // Check every minute
    this.checkInterval = setInterval(async () => {
      try {
        await this.refreshTokenIfNeeded();
      } catch (error) {
        console.error("Automatic token refresh failed:", error);
      }
    }, 60000); // Check every minute
  }

  // Stop automatic token checking
  stopTokenCheck() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  // Start automatic admin token checking
  startAdminTokenCheck() {
    if (this.adminCheckInterval) {
      clearInterval(this.adminCheckInterval);
    }

    // Check every minute
    this.adminCheckInterval = setInterval(async () => {
      try {
        await this.refreshAdminTokenIfNeeded();
      } catch (error) {
        console.error("Automatic admin token refresh failed:", error);
      }
    }, 60000); // Check every minute
  }

  // Stop automatic admin token checking
  stopAdminTokenCheck() {
    if (this.adminCheckInterval) {
      clearInterval(this.adminCheckInterval);
      this.adminCheckInterval = null;
    }
  }

  // Get current valid token (refresh if needed)
  async getValidToken() {
    return await this.refreshTokenIfNeeded();
  }
}

// Create singleton instance
const tokenRefreshService = new TokenRefreshService();

export default tokenRefreshService;
