import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  getMyRides as getMyRidesAPI,
  getAllAvailableRides as getAllAvailableRidesAPI,
  getRide as getRideAPI,
  searchRides as searchRidesAPI,
  createRide as createRideAPI,
  updateRide as updateRideAPI,
  deleteRide as deleteRideAPI,
} from "../../api";

export const fetchMyRides = createAsyncThunk(
  "rides/fetchMyRides",
  async (_, { rejectWithValue }) => {
    try {
      const response = await getMyRidesAPI();
      return response.data.rides;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch rides"
      );
    }
  }
);

export const fetchAvailableRides = createAsyncThunk(
  "rides/fetchAvailableRides",
  async (_, { rejectWithValue }) => {
    try {
      const response = await getAllAvailableRidesAPI();
      return response.data.rides || response.data.data?.rides || [];
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch available rides"
      );
    }
  }
);

export const fetchRideDetails = createAsyncThunk(
  "rides/fetchRideDetails",
  async (rideId, { rejectWithValue }) => {
    try {
      const response = await getRideAPI(rideId);
      // Return both ride and driver stats
      return {
        ride: response.data.ride,
        driverStats: response.data.driverStats
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch ride details"
      );
    }
  }
);

export const searchRides = createAsyncThunk(
  "rides/searchRides",
  async (searchParams, { rejectWithValue }) => {
    try {
      const { origin, destination, date, seats } = searchParams;
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5);


      const response = await searchRidesAPI({
        origin,
        destination,
        date,
        time: currentTime,
        seats
      });

      const rides = response.data.rides || response.data.data?.rides || [];

      return rides;
    } catch (error) {
      console.error("Search error:", error);
      return rejectWithValue(
        error.response?.data?.message || error.message || "Search failed"
      );
    }
  }
);

export const createRide = createAsyncThunk(
  "rides/createRide",
  async (rideData, { rejectWithValue }) => {
    try {
      const response = await createRideAPI(rideData);
      return response.data.ride;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to create ride"
      );
    }
  }
);

export const updateRide = createAsyncThunk(
  "rides/updateRide",
  async ({ rideId, updates }, { rejectWithValue }) => {
    try {
      const response = await updateRideAPI(rideId, updates);
      return response.data.ride;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to update ride"
      );
    }
  }
);

export const deleteRide = createAsyncThunk(
  "rides/deleteRide",
  async (rideId, { rejectWithValue }) => {
    try {
      await deleteRideAPI(rideId);
      return rideId;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to delete ride"
      );
    }
  }
);

