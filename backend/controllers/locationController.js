import asyncHandler from "express-async-handler";
import Location from "../models/Location.model.js";
import Ride from "../models/Ride.model.js";
import Booking from "../models/Booking.model.js";
import { emitLocationUpdate } from "../socket/socketServer.js";
import User from "../models/User.model.js";

// Update user location for a ride
export const updateLocation = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const { latitude, longitude, accuracy, heading, speed } = req.body;
  const userId = req.user.userId;

  if (!latitude || !longitude) {
    res.status(400);
    throw new Error("Latitude and longitude are required");
  }

  // Verify user is part of the ride
  const ride = await Ride.findById(rideId);
  if (!ride) {
    res.status(404);
    throw new Error("Ride not found");
  }

  const isCreator = String(ride.creator) === String(userId);
  const booking = await Booking.findOne({
    ride: rideId,
    passengers: userId,
  });
  const isPassenger = !!booking;

  if (!isCreator && !isPassenger) {
    res.status(403);
    throw new Error("You are not part of this ride");
  }

  // Only allow location updates for active rides
  if (ride.status !== "in_progress" && ride.status !== "matched") {
    res.status(400);
    throw new Error("Location tracking is only available for active rides");
  }

  // Save location
  const location = await Location.create({
    ride: rideId,
    user: userId,
    latitude,
    longitude,
    accuracy,
    heading,
    speed,
    timestamp: new Date(),
  });

  // Get user info for socket emission
  const user = await User.findById(userId).select("name email");

  // Emit WebSocket event for real-time location tracking
  emitLocationUpdate(rideId, {
    userId,
    latitude,
    longitude,
    accuracy,
    heading,
    speed,
  }, {
    _id: user._id,
    name: user.name,
    email: user.email,
  });

  res.json({ location });
});

// Get latest location for all participants in a ride
export const getRideLocations = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const userId = req.user.userId;

  // Verify user is part of the ride
  const ride = await Ride.findById(rideId);
  if (!ride) {
    res.status(404);
    throw new Error("Ride not found");
  }

  const isCreator = String(ride.creator) === String(userId);
  const booking = await Booking.findOne({
    ride: rideId,
    passengers: userId,
  });
  const isPassenger = !!booking;

  if (!isCreator && !isPassenger) {
    res.status(403);
    throw new Error("You are not part of this ride");
  }

  // Get latest location for each user in the ride
  const locations = await Location.aggregate([
    {
      $match: { ride: ride._id },
    },
    {
      $sort: { timestamp: -1 },
    },
    {
      $group: {
        _id: "$user",
        latitude: { $first: "$latitude" },
        longitude: { $first: "$longitude" },
        accuracy: { $first: "$accuracy" },
        heading: { $first: "$heading" },
        speed: { $first: "$speed" },
        timestamp: { $first: "$timestamp" },
      },
    },
  ]);

  // Populate user info
  const LocationModel = Location;
  const populatedLocations = await LocationModel.populate(locations, {
    path: "_id",
    select: "name email",
  });

  res.json({ locations: populatedLocations });
});

// Get location history for a ride
export const getLocationHistory = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const { userId: targetUserId } = req.query;
  const userId = req.user.userId;

  // Verify user is part of the ride
  const ride = await Ride.findById(rideId);
  if (!ride) {
    res.status(404);
    throw new Error("Ride not found");
  }

  const isCreator = String(ride.creator) === String(userId);
  const booking = await Booking.findOne({
    ride: rideId,
    passengers: userId,
  });
  const isPassenger = !!booking;

  if (!isCreator && !isPassenger) {
    res.status(403);
    throw new Error("You are not part of this ride");
  }

  const query = { ride: rideId };
  if (targetUserId) {
    query.user = targetUserId;
  }

  const locations = await Location.find(query)
    .populate("user", "name email")
    .sort({ timestamp: 1 })
    .limit(1000);

  res.json({ locations });
});

