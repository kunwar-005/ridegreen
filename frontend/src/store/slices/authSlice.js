import { createSlice } from "@reduxjs/toolkit";
import { login, register, fetchUserProfile, updateUserProfile, refreshTokenThunk } from "../thunks/authThunks";
import tokenRefreshService from "../../services/tokenRefreshService";
import decodeJwt from "../../utils/decodeJwt";

// Helper function to decode token and get user info
const getUserFromToken = (token) => {
  if (!token) return null;

  const tokenPayload = decodeJwt(token);
  if (!tokenPayload) return null;

  return {
    userId: tokenPayload.userId,
    id: tokenPayload.userId,
    role: tokenPayload.role || "student",
    // Basic info from token - full profile will be fetched
  };
};

const token = localStorage.getItem("token");
const refreshToken = localStorage.getItem("refreshToken");
const initialUser = getUserFromToken(token);

const initialState = {
  user: initialUser,
  token: token,
  refreshToken: refreshToken,
  isAuthenticated: !!token,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setCredentials: (state, action) => {
      const { user, token, refreshToken } = action.payload;
      state.user = user;
      state.token = token;
      state.refreshToken = refreshToken;
      state.isAuthenticated = true;
      state.error = null;
      if (token) {
        localStorage.setItem("token", token);
      }
      if (refreshToken) {
        localStorage.setItem("refreshToken", refreshToken);
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.error = null;
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");

      // Stop automatic token refresh
      tokenRefreshService.stopTokenCheck();
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    clearError: (state) => {
      state.error = null;
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken;
        state.isAuthenticated = true;
        state.error = null;
        localStorage.setItem("token", action.payload.token);
        localStorage.setItem("refreshToken", action.payload.refreshToken);

        // Start automatic token refresh
        tokenRefreshService.startTokenCheck();
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Register
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch User Profile
      .addCase(fetchUserProfile.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.loading = false;
        // Merge with existing user data or set new
        state.user = state.user 
          ? { ...state.user, ...action.payload }
          : action.payload;
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        state.loading = false;
        // If profile fetch fails, user might not be authenticated
        if (action.payload?.includes("401") || action.payload?.includes("Unauthorized")) {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
          localStorage.removeItem("token");
        }
      })
      // Update User Profile
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.user = { ...state.user, ...action.payload };
      })
      // Refresh Token
      .addCase(refreshTokenThunk.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken;
        state.error = null;
        localStorage.setItem("token", action.payload.token);
        localStorage.setItem("refreshToken", action.payload.refreshToken);
      })
      .addCase(refreshTokenThunk.rejected, (state, action) => {
        // If refresh fails, logout the user
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.error = action.payload;
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");

        // Stop automatic token refresh
        tokenRefreshService.stopTokenCheck();
      });
  },
});

export const {
  setLoading,
  setCredentials,
  logout,
  setError,
  clearError,
  updateUser,
} = authSlice.actions;

export default authSlice.reducer;

