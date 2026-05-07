import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  loginUser,
  registerUser,
  refreshToken as refreshTokenAPI,
  getUserProfile,
  updateUserProfile as updateUserProfileAPI
} from "../../api/authAPI";

export const login = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await loginUser(credentials);
      const token = response.data.token;
      const refreshToken = response.data.refreshToken;
      const userData = response.data.user;
      
      // Use user data from backend response, fallback to token payload if needed
      return {
        token,
        refreshToken,
        user: {
          userId: userData?.userId || userData?.id,
          id: userData?.id || userData?.userId,
          name: userData?.name || { first: "", last: "" },
          email: userData?.email || "",
          role: userData?.role || "student",
          isEmailVerified: userData?.isEmailVerified ?? true,
          isVerified: userData?.isVerified || false,
          verificationStatus: userData?.verificationStatus || "pending",
          isPaymentProfileComplete: userData?.isPaymentProfileComplete || false,
          hasValidVehicleDocs: userData?.hasValidVehicleDocs || false,
          canBookRide: userData?.canBookRide || false,
          canCreateRide: userData?.canCreateRide || false,
        },
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Login failed"
      );
    }
  }
);

export const register = createAsyncThunk(
  "auth/register",
  async (userData, { rejectWithValue }) => {
    try {
      const response = await registerUser(userData);
      return {
        message: response.data.message,
        user: response.data.user,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Registration failed"
      );
    }
  }
);

export const fetchUserProfile = createAsyncThunk(
  "auth/fetchUserProfile",
  async (_, { rejectWithValue, getState }) => {
    try {
      const response = await getUserProfile();
      const userData = response.data.user;

      // Ensure userId is set
      return {
        ...userData,
        userId: userData._id || userData.id || getState().auth.user?.userId,
        id: userData._id || userData.id,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch profile"
      );
    }
  }
);

export const updateUserProfile = createAsyncThunk(
  "auth/updateUserProfile",
  async (profileData, { rejectWithValue }) => {
    try {
      const response = await updateUserProfileAPI(profileData);
      return response.data.user;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to update profile"
      );
    }
  }
);

export const refreshTokenThunk = createAsyncThunk(
  "auth/refreshToken",
  async (_, { rejectWithValue, getState }) => {
    try {
      const { refreshToken } = getState().auth;
      if (!refreshToken) {
        throw new Error("No refresh token available");
      }

      const response = await refreshTokenAPI({ refreshToken });
      return {
        token: response.data.token,
        refreshToken: response.data.refreshToken,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Token refresh failed"
      );
    }
  }
);

