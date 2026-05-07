import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Ride from "../models/Ride.model.js";
import Booking from "../models/Booking.model.js";
import {
  calculateFixedRouteDistance,
  getRouteIndex,
} from "../utils/routeUtils.js";
import { razorpay } from "../utils/razorpay.js";
import { createCo2Logs } from "./co2Controller.js";
import {
  emitRideCreated,
  emitRideUpdated,
  emitRideCancelled,
  emitRideStatusChanged,
  emitRideBooked,
} from "../socket/socketServer.js";

const calculateRidePrice = (ride, seats = 1) => {
  const { distanceMeters } = calculateFixedRouteDistance(
    ride.route.originName,
    ride.route.destinationName
  );

  const distanceKm = distanceMeters / 1000;

  switch (ride.priceType) {
    case "per_seat":
      return seats * ride.pricePerSeat;

    case "total_cost":
      return ride.totalRideCost;

    case "distance_based":
      return distanceKm * ride.costPerKm;

    default:
      return 0;
  }
};

export const createRide = asyncHandler(async (req, res) => {
  const {
    type,
    startTime,
    route,
    seatsAvailable,
    seatsRequested,
    priceType,
    pricePerSeat,
    totalRideCost,
    costPerKm,
    vehicle,
  } = req.body;

  if (!type || !startTime || !route?.originName || !route?.destinationName) {
    res.status(400);
    throw new Error("Missing required fields");
  }

  const { distanceMeters, durationSeconds } = calculateFixedRouteDistance(
    route.originName,
    route.destinationName
  );

  // Attach auto-calculated values
  route.distanceMeters = distanceMeters;
  route.durationSeconds = durationSeconds;
  route.polyline = "";

  // Auto-generated END TIME
  const endTime = new Date(
    new Date(startTime).getTime() + durationSeconds * 1000
  );

  // Create ride
  const ride = await Ride.create({
    creator: req.user.userId,
    type,
    startTime,
    endTime,
    route,
    seatsAvailable,
    seatsRequested,
    priceType,
    pricePerSeat,
    totalRideCost,
    costPerKm,
    vehicle,
    hasStarted: false,
  });

  // Fare Calculation
  let fare = 0;
  const distanceKm = distanceMeters / 1000;

  if (priceType === "per_seat") fare = seatsAvailable * pricePerSeat;
  if (priceType === "total_cost") fare = totalRideCost;
  if (priceType === "distance_based") fare = distanceKm * costPerKm;

  // Calculate CO2 saved (example: 0.12 kg per km)
  ride.estimatedCo2SavedKg = Number((distanceKm * 0.12).toFixed(2));
  await ride.save();

  // Populate creator for socket emission
  await ride.populate("creator", "name email");

  // Emit WebSocket event
  emitRideCreated(ride);

  res.status(201).json({
    message: "Ride created successfully",
    ride,
    fare,
  });
});

/* ----------------------------------------------------
   ACCEPT RIDE — atomic seat decrement via findOneAndUpdate
   Prevents over-booking under concurrent requests.
---------------------------------------------------- */
export const acceptRide = asyncHandler(async (req, res) => {
  // Atomic check-and-decrement: only succeeds if seatsAvailable >= 1
  const ride = await Ride.findOneAndUpdate(
    {
      _id: req.params.id,
      seatsAvailable: { $gte: 1 },
      hasStarted: false,
      status: { $in: ["open", "matched"] },
    },
    { $inc: { seatsAvailable: -1 } },
    { new: true }
  );

  if (!ride) {
    res.status(400);
    throw new Error("No seats available or ride already started");
  }

  if (String(ride.creator) === req.user.userId) {
    // Rollback the decrement
    await Ride.findByIdAndUpdate(ride._id, { $inc: { seatsAvailable: 1 } });
    res.status(400);
    throw new Error("You cannot join your own ride");
  }

  const alreadyJoined = await Booking.findOne({
    ride: ride._id,
    passengers: req.user.userId,
    status: { $ne: "cancelled" },
  });

  if (alreadyJoined) {
    await Ride.findByIdAndUpdate(ride._id, { $inc: { seatsAvailable: 1 } });
    res.status(400);
    throw new Error("You already joined this ride");
  }

  // Dynamic fare sharing: for total_cost rides, split among all confirmed passengers
  let fare = calculateRidePrice(ride, 1);
  if (ride.priceType === "total_cost") {
    const confirmedBookings = await Booking.countDocuments({
      ride: ride._id,
      status: { $in: ["pending", "confirmed"] },
    });
    const totalPassengers = confirmedBookings + 1; // +1 for this new booking
    fare = Number((ride.totalRideCost / totalPassengers).toFixed(2));
  }

  const booking = await Booking.create({
    ride: ride._id,
    offerer: ride.creator,
    passengers: [req.user.userId],
    seatsBooked: 1,
    totalPrice: fare,
    currency: "INR",
    status: "pending",
    createdBy: req.user.userId,
  });

  const order = await razorpay.orders.create({
    amount: Math.round(fare * 100),
    currency: "INR",
    receipt: `booking_${booking._id}`,
  });

  booking.paymentRef = order.id;
  await booking.save();

  // Update ride status and add booking ref
  await Ride.findByIdAndUpdate(ride._id, {
    status: "matched",
    $push: { matches: booking._id },
  });

  await ride.populate("creator", "name email");
  emitRideStatusChanged(ride._id, "matched", ride);
  emitRideUpdated(ride);

  res.json({
    message: "Seat reserved. Complete payment to confirm booking.",
    bookingId: booking._id,
    orderId: order.id,
    amount: fare,
    key: process.env.RAZORPAY_KEY_ID,
  });
});

/* ----------------------------------------------------
   GET RIDE DETAILS
---------------------------------------------------- */
export const getRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id)
    .populate("creator", "-passwordHash")
    .populate({
      path: "matches",
      populate: {
        path: "passengers",
        select: "name email _id",
      },
    });

  if (!ride) throw new Error("Ride not found");

  // Get driver's completed rides count
  let driverStats = null;
  if (ride.creator?._id) {
    const [offeredCompleted, joinedCompleted] = await Promise.all([
      Ride.countDocuments({ creator: ride.creator._id, status: "completed" }),
      Booking.countDocuments({
        passengers: ride.creator._id,
        status: { $in: ["paid", "completed"] }
      })
    ]);
    driverStats = {
      ridesCompleted: offeredCompleted + joinedCompleted
    };
  }

  res.json({ ride, driverStats });
});

/* ----------------------------------------------------
   UPDATE RIDE (Only creator, only before start)
---------------------------------------------------- */
export const updateRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) throw new Error("Ride not found");

  if (String(ride.creator) !== req.user.userId)
    throw new Error("Not authorized");

  if (ride.hasStarted) throw new Error("Cannot edit after ride start");

  const updatable = [
    "startTime",
    "route",
    "seatsAvailable",
    "seatsRequested",
    "priceType",
    "pricePerSeat",
    "totalRideCost",
    "costPerKm",
    "vehicle",
  ];

  updatable.forEach((f) => {
    if (req.body[f] !== undefined) ride[f] = req.body[f];
  });

  // Recalculate distance/duration when route changes
  if (req.body.route) {
    const { distanceMeters, durationSeconds } = calculateFixedRouteDistance(
      req.body.route.originName,
      req.body.route.destinationName
    );

    ride.route.distanceMeters = distanceMeters;
    ride.route.durationSeconds = durationSeconds;
  }

  // Auto update end time
  if (req.body.startTime) {
    ride.endTime = new Date(
      new Date(req.body.startTime).getTime() + ride.route.durationSeconds * 1000
    );
  }

  await ride.save();

  // Populate creator for socket emission
  await ride.populate("creator", "name email");

  // Emit WebSocket event
  emitRideUpdated(ride);

  const fare = calculateRidePrice(ride);

  res.json({ message: "Ride updated", ride, fare });
});

/* ----------------------------------------------------
   DELETE RIDE
---------------------------------------------------- */
export const deleteRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) throw new Error("Ride not found");

  if (String(ride.creator) !== req.user.userId) throw new Error("Unauthorized");

  if (ride.hasStarted) throw new Error("Cannot delete after ride starts");

  // Populate creator before deletion for socket emission
  await ride.populate("creator", "name email");

  // Emit WebSocket event before deletion
  emitRideCancelled(ride);

  await ride.deleteOne();

  res.json({ message: "Ride deleted successfully" });
});

/* ----------------------------------------------------
   MY RIDES (Offered)
---------------------------------------------------- */
export const getMyRides = asyncHandler(async (req, res) => {
  const rides = await Ride.find({ creator: req.user.userId }).sort({
    createdAt: -1,
  });
  res.json({ rides });
});

/* ----------------------------------------------------
   LEAVE RIDE (Passenger)
---------------------------------------------------- */
export const leaveRide = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({
    ride: req.params.id,
    passengers: req.user.userId,
  });

  if (!booking) throw new Error("You are not part of this ride");

  const ride = await Ride.findById(req.params.id);
  if (!ride) throw new Error("Ride not found");

  if (ride.hasStarted) throw new Error("Ride already started, cannot leave");

  // Seat restore
  ride.seatsAvailable += 1;
  ride.matches = ride.matches.filter(
    (id) => String(id) !== String(booking._id)
  );
  
  // Update status if no more bookings
  if (ride.matches.length === 0 && ride.status === "matched") {
    ride.status = "open";
  }
  
  await ride.save();

  // Populate for socket emission
  await ride.populate("creator", "name email");

  // Emit WebSocket event
  emitRideUpdated(ride);

  await booking.deleteOne();

  res.json({ message: "You left the ride", ride });
});

/* ----------------------------------------------------
   START RIDE
---------------------------------------------------- */
export const startRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id);

  if (!ride) throw new Error("Ride not found");

  if (String(ride.creator) !== req.user.userId)
    throw new Error("Only creator can start ride");

  if (ride.hasStarted) throw new Error("Ride already started");

  ride.hasStarted = true;
  ride.status = "in_progress";
  await ride.save();

  // Populate creator for socket emission
  await ride.populate("creator", "name email");

  // Emit WebSocket event
  emitRideStatusChanged(ride._id, "in_progress", ride);

  res.json({ message: "Ride started", ride });
});

/* ----------------------------------------------------
   END RIDE — triggers CO2 log creation
---------------------------------------------------- */
export const endRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) throw new Error("Ride not found");

  if (String(ride.creator) !== req.user.userId)
    throw new Error("Only creator can end ride");

  if (ride.status === "completed") throw new Error("Ride already completed");

  const { distanceMeters } = ride.route;
  const distanceKm = distanceMeters / 1000;

  ride.hasStarted = false;
  ride.status = "completed";
  ride.estimatedCo2SavedKg = Number((distanceKm * 0.12).toFixed(2));

  await ride.save();

  // Async CO2 log creation — don't block the response
  createCo2Logs(ride._id).catch((err) =>
    console.error("CO2 log creation failed:", err)
  );

  await ride.populate("creator", "name email");
  emitRideStatusChanged(ride._id, "completed", ride);

  res.json({
    message: "Ride ended successfully",
    ride,
    co2Saved: ride.estimatedCo2SavedKg,
  });
});

/* ----------------------------------------------------
   AUTO COMPLETE (Cron)
---------------------------------------------------- */
export const autoComplete = asyncHandler(async () => {
  const now = new Date();

  const rides = await Ride.find({
    endTime: { $lte: now },
    status: { $ne: "completed" },
  });

  for (let ride of rides) {
    const originIdx = getRouteIndex(ride.route.originName);
    const destIdx = getRouteIndex(ride.route.destinationName);
    const stops = Math.abs(destIdx - originIdx);

    const distanceKm = stops * 5;
    const CO2_PER_KM = 0.12;

    ride.estimatedCo2SavedKg = distanceKm * CO2_PER_KM;
    ride.status = "completed";
    ride.hasStarted = false;
    await ride.save();
    
    // Populate for socket emission
    await ride.populate("creator", "name email");
    
    // Emit WebSocket event for auto-completed rides
    emitRideStatusChanged(ride._id, "completed", ride);
  }
});

export const completeRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id);

  if (!ride) {
    res.status(404);
    throw new Error("Ride not found");
  }

  if (String(ride.creator) !== req.user.userId) {
    res.status(403);
    throw new Error("Only ride creator can mark as completed");
  }

  ride.status = "completed";
  await ride.save();

  // Populate creator for socket emission
  await ride.populate("creator", "name email");

  // Emit WebSocket event
  emitRideStatusChanged(ride._id, "completed", ride);

  res.json({
    message: "Ride marked as completed",
    ride,
  });
});

export const getSharedRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id)
    .populate("creator", "name email")
    .populate({
      path: "matches",
      populate: { path: "passengers", select: "name email" },
    });

  if (!ride) {
    res.status(404);
    throw new Error("Ride not found");
  }

  const passengers = ride.matches.flatMap((m) => m.passengers);

  res.json({
    ride,
    passengers,
    seatsTotal: ride.seatsAvailable + passengers.length,
    seatsAvailable: ride.seatsAvailable,
  });
});

export const getAllAvailableRides = asyncHandler(async (req, res) => {
  const now = new Date();

  const rides = await Ride.find({
    status: { $in: ["open", "matched"] },
    seatsAvailable: { $gt: 0 },
  }).sort({ startTime: 1 });

  const filteredRides = [];
  for (let ride of rides) {
    const bookingCount = await Booking.countDocuments({ ride: ride._id });
    const rideStartPlus30 = new Date(ride.startTime.getTime() + 30 * 60 * 1000);

    if (rideStartPlus30 >= now || bookingCount > 0) {
      filteredRides.push(ride);
    }
  }

  res.json({ success: true, rides: filteredRides });
});
/* ----------------------------------------------------
   AUTO CANCEL RIDES (No booking 30 min after start)
---------------------------------------------------- */
export const autoCancelUnbookedRides = asyncHandler(async () => {
  const now = new Date();

  const rides = await Ride.find({
    startTime: { $lte: new Date(now.getTime() - 30 * 60 * 1000) },
    matches: { $size: 0 },
    status: { $nin: ["cancelled", "completed"] },
    hasStarted: false,
  });

  for (let ride of rides) {
    ride.status = "cancelled";
    await ride.save();
    
    // Populate for socket emission
    await ride.populate("creator", "name email");
    
    // Emit WebSocket event for cancelled rides
    emitRideCancelled(ride);
  }
});

export const getMyCompletedRides = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  // 1️⃣ Rides OFFERED by user
  const offered = await Ride.find({
    creator: userId,
    status: "completed",
  }).sort({ endTime: -1 });

  // 2️⃣ Rides where user JOINED
  const bookings = await Booking.find({
    passengers: userId,
    status: { $in: ["paid", "completed"] },
  }).populate("ride");

  const joined = bookings
    .filter((b) => b.ride?.status === "completed")
    .map((b) => b.ride);

  res.json({
    success: true,
    offered,
    joined,
  });
});
