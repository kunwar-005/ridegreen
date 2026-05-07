import { createSlice } from "@reduxjs/toolkit";
import {
  fetchMyRides,
  fetchAvailableRides,
  fetchRideDetails,
  searchRides,
  createRide,
  updateRide as updateRideThunk,
  deleteRide,
} from "../thunks/ridesThunks";

const initialState = {
  // rides: [], // Removed - not used anywhere in the app
  myRides: [],
  availableRides: [],
  searchResults: [],
  currentRide: null,
  loading: false,
  error: null,
  filters: {
    origin: "",
    destination: "",
    date: "",
    seats: 1,
  },
};

const ridesSlice = createSlice({
  name: "rides",
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setMyRides: (state, action) => {
      state.myRides = action.payload;
      state.error = null;
    },
    setAvailableRides: (state, action) => {
      state.availableRides = action.payload;
      state.error = null;
    },
    setSearchResults: (state, action) => {
      state.searchResults = action.payload;
      state.error = null;
    },
    setCurrentRide: (state, action) => {
      state.currentRide = action.payload;
      state.error = null;
    },
    addRide: (state, action) => {
      state.myRides.push(action.payload);
    },
    updateRide: (state, action) => {
      const { rideId, updates } = action.payload;

      const updateInArray = (array) => {
        const index = array.findIndex((r) => r._id === rideId);
        if (index !== -1) {
          array[index] = { ...array[index], ...updates };
        }
      };
      updateInArray(state.myRides);
      updateInArray(state.availableRides);
      updateInArray(state.searchResults);
      if (state.currentRide?.ride?._id === rideId) {
        state.currentRide.ride = { ...state.currentRide.ride, ...updates };
      }
    },
    removeRide: (state, action) => {
      const rideId = action.payload;
      state.myRides = state.myRides.filter((r) => r._id !== rideId);
      state.availableRides = state.availableRides.filter(
        (r) => r._id !== rideId
      );
      state.searchResults = state.searchResults.filter((r) => r._id !== rideId);
      if (state.currentRide?.ride?._id === rideId) {
        state.currentRide = null;
      }
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = initialState.filters;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch My Rides
      .addCase(fetchMyRides.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyRides.fulfilled, (state, action) => {
        state.loading = false;
        state.myRides = action.payload;
      })
      .addCase(fetchMyRides.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Available Rides
      .addCase(fetchAvailableRides.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAvailableRides.fulfilled, (state, action) => {
        state.loading = false;
        state.availableRides = action.payload;
      })
      .addCase(fetchAvailableRides.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Ride Details
      .addCase(fetchRideDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRideDetails.fulfilled, (state, action) => {
        state.loading = false;
        // Store ride details with proper structure
        state.currentRide = action.payload;
      })
      .addCase(fetchRideDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Search Rides
      .addCase(searchRides.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.searchResults = []; // Clear previous results
      })
      .addCase(searchRides.fulfilled, (state, action) => {
        state.loading = false;
        state.searchResults = action.payload;
      })
      .addCase(searchRides.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Create Ride
      .addCase(createRide.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createRide.fulfilled, (state, action) => {
        state.loading = false;
        state.myRides.unshift(action.payload);
        state.availableRides.unshift(action.payload);
      })
      .addCase(createRide.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update Ride
      .addCase(updateRideThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateRideThunk.fulfilled, (state, action) => {
        state.loading = false;
        const updatedRide = action.payload;
        const updateInArray = (array) => {
          const index = array.findIndex((r) => r._id === updatedRide._id);
          if (index !== -1) {
            array[index] = updatedRide;
          }
        };
        updateInArray(state.myRides);
        updateInArray(state.availableRides);
        updateInArray(state.searchResults);
        if (state.currentRide?._id === updatedRide._id) {
          state.currentRide = updatedRide;
        }
      })
      .addCase(updateRideThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Delete Ride
      .addCase(deleteRide.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteRide.fulfilled, (state, action) => {
        state.loading = false;
        const rideId = action.payload;
        state.myRides = state.myRides.filter((r) => r._id !== rideId);
        state.availableRides = state.availableRides.filter(
          (r) => r._id !== rideId
        );
        state.searchResults = state.searchResults.filter(
          (r) => r._id !== rideId
        );
        if (state.currentRide?._id === rideId) {
          state.currentRide = null;
        }
      })
      .addCase(deleteRide.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setLoading,
  setMyRides,
  setAvailableRides,
  setSearchResults,
  setCurrentRide,
  addRide,
  updateRide,
  removeRide,
  setFilters,
  clearFilters,
  setError,
  clearError,
} = ridesSlice.actions;

export default ridesSlice.reducer;
