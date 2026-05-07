import asyncHandler from "express-async-handler";
import Rating from "../models/Rating.model.js";
import Ride from "../models/Ride.model.js";
import Booking from "../models/Booking.model.js";
import User from "../models/User.model.js";
import { emitRatingSubmitted } from "../socket/socketServer.js";

// Submit a rating
export const submitRating = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const { ratedUserId, rating, comment, role } = req.body;
  const raterId = req.user.userId;

  if (!ratedUserId || !rating || !role) {
    res.status(400);
    throw new Error("Missing required fields: ratedUserId, rating, role");
  }

  if (rating < 1 || rating > 5) {
    res.status(400);
    throw new Error("Rating must be between 1 and 5");
  }

  if (raterId === ratedUserId) {
    res.status(400);
    throw new Error("You cannot rate yourself");
  }

  // Verify ride exists and is completed
  const ride = await Ride.findById(rideId);
  if (!ride) {
    res.status(404);
    throw new Error("Ride not found");
  }

  if (ride.status !== "completed") {
    res.status(400);
    throw new Error("You can only rate users after the ride is completed");
  }

  // Verify rater is part of the ride
  const isCreator = String(ride.creator) === String(raterId);
  const booking = await Booking.findOne({
    ride: rideId,
    passengers: raterId,
  });
  const isPassenger = !!booking;

  if (!isCreator && !isPassenger) {
    res.status(403);
    throw new Error("You are not part of this ride");
  }

  // Verify rated user is part of the ride
  const isRatedUserCreator = String(ride.creator) === String(ratedUserId);
  const ratedUserBooking = await Booking.findOne({
    ride: rideId,
    passengers: ratedUserId,
  });
  const isRatedUserPassenger = !!ratedUserBooking;

  if (!isRatedUserCreator && !isRatedUserPassenger) {
    res.status(403);
    throw new Error("The user you are rating is not part of this ride");
  }

  // Check if rating already exists
  const existingRating = await Rating.findOne({
    ride: rideId,
    rater: raterId,
    ratedUser: ratedUserId,
  });

  let ratingDoc;
  if (existingRating) {
    // Update existing rating
    existingRating.rating = rating;
    existingRating.comment = comment || existingRating.comment;
    existingRating.role = role;
    await existingRating.save();
    ratingDoc = existingRating;
  } else {
    // Create new rating
    ratingDoc = await Rating.create({
      ride: rideId,
      rater: raterId,
      ratedUser: ratedUserId,
      rating,
      comment: comment || "",
      role,
    });
  }

  // Update rated user's average rating
  await updateUserAverageRating(ratedUserId);

  const populatedRating = await Rating.findById(ratingDoc._id)
    .populate("rater", "name email")
    .populate("ratedUser", "name email");

  // Emit WebSocket event for real-time rating updates
  emitRatingSubmitted(rideId, populatedRating);

  res.status(existingRating ? 200 : 201).json({
    message: existingRating ? "Rating updated" : "Rating submitted successfully",
    rating: populatedRating,
  });
});

// Get ratings for a user
export const getUserRatings = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const ratings = await Rating.find({ ratedUser: userId })
    .populate("rater", "name email")
    .populate("ride", "route startTime")
    .sort({ createdAt: -1 })
    .limit(50);

  // Calculate average rating
  const averageRating =
    ratings.length > 0
      ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
      : 0;

  res.json({
    ratings,
    averageRating: Number(averageRating.toFixed(2)),
    totalRatings: ratings.length,
  });
});

// Get ratings for a ride
export const getRideRatings = asyncHandler(async (req, res) => {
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

  const ratings = await Rating.find({ ride: rideId })
    .populate("rater", "name email")
    .populate("ratedUser", "name email")
    .sort({ createdAt: -1 });

  res.json({ ratings });
});

// Get rating given by user for a specific ride
export const getMyRatingForRide = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const userId = req.user.userId;

  const rating = await Rating.findOne({
    ride: rideId,
    rater: userId,
  })
    .populate("rater", "name email")
    .populate("ratedUser", "name email");

  res.json({ rating });
});

// Helper function to update user's average rating
const updateUserAverageRating = async (userId) => {
  const ratings = await Rating.find({ ratedUser: userId });
  const averageRating =
    ratings.length > 0
      ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
      : 0;

  await User.findByIdAndUpdate(userId, {
    averageRating: Number(averageRating.toFixed(2)),
    totalRatings: ratings.length,
  });
};

// Get my ratings (ratings I've given)
export const getMyRatings = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  const ratings = await Rating.find({ rater: userId })
    .populate("ratedUser", "name email")
    .populate("ride", "route startTime")
    .sort({ createdAt: -1 });

  res.json({ ratings });
});

