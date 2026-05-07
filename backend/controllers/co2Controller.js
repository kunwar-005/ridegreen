import asyncHandler from "express-async-handler";
import Co2Log from "../models/Co2Log.model.js";
import Ride from "../models/Ride.model.js";
import User from "../models/User.model.js";
import { getRouteIndex } from "../utils/routeMap.js";

// Average solo cab/auto rate in Punjab (₹/km)
const SOLO_RATE_PER_KM = 12;
// CO2 per km for a solo petrol car (kg)
const CO2_PER_KM = 0.12;

const calcCo2 = (ride) => {
  let distanceKm = 0;

  if (ride.route?.distanceMeters) {
    distanceKm = ride.route.distanceMeters / 1000;
  } else {
    const originIdx = getRouteIndex(ride.route.originName);
    const destIdx = getRouteIndex(ride.route.destinationName);
    const stops = Math.abs(destIdx - originIdx);
    distanceKm = stops * 5;
  }

  const co2SavedPerPerson = Number((distanceKm * CO2_PER_KM).toFixed(2));
  const moneySavedINR = Number((distanceKm * SOLO_RATE_PER_KM).toFixed(2));
  return { distanceKm, co2SavedPerPerson, moneySavedINR };
};

/**
 * Called internally after a ride completes.
 * Creates CO2 logs for all passengers and updates user totals.
 */
export const createCo2Logs = async (rideId) => {
  const ride = await Ride.findById(rideId).populate({
    path: "matches",
    populate: { path: "passengers" },
  });

  if (!ride) return;

  const passengers = ride.matches.flatMap((m) => m.passengers || []);
  const { distanceKm, co2SavedPerPerson, moneySavedINR } = calcCo2(ride);

  for (const p of passengers) {
    await Co2Log.create({
      user: p._id,
      ride: ride._id,
      kgSaved: co2SavedPerPerson,
      distanceKm,
      moneySavedINR,
      method: "route-based",
    });

    // Update cumulative CO2 on user profile
    await User.findByIdAndUpdate(p._id, {
      $inc: { co2SavedKg: co2SavedPerPerson },
    });
  }

  // Also credit the driver
  await User.findByIdAndUpdate(ride.creator, {
    $inc: { co2SavedKg: co2SavedPerPerson },
  });

  ride.estimatedCo2SavedKg = (passengers.length + 1) * co2SavedPerPerson;
  await ride.save();

  return {
    passengers: passengers.length,
    distanceKm,
    co2SavedPerPerson,
    totalCo2Saved: ride.estimatedCo2SavedKg,
  };
};

/**
 * GET /api/co2/my-logs
 * All CO2 logs for the current user
 */
export const getMyCo2Logs = asyncHandler(async (req, res) => {
  const logs = await Co2Log.find({ user: req.user.userId })
    .populate("ride", "route startTime")
    .sort({ createdAt: -1 });

  res.json({ count: logs.length, logs });
});

/**
 * GET /api/co2/my-total
 * Total CO2 saved + money saved + rides count
 */
export const getMyCo2Total = asyncHandler(async (req, res) => {
  const [agg, rideCount] = await Promise.all([
    Co2Log.aggregate([
      { $match: { user: req.user.userId } },
      {
        $group: {
          _id: "$user",
          totalKgSaved: { $sum: "$kgSaved" },
          totalMoneySaved: { $sum: "$moneySavedINR" },
          totalDistanceKm: { $sum: "$distanceKm" },
          totalRides: { $sum: 1 },
        },
      },
    ]),
    Co2Log.countDocuments({ user: req.user.userId }),
  ]);

  const stats = agg[0] || {
    totalKgSaved: 0,
    totalMoneySaved: 0,
    totalDistanceKm: 0,
    totalRides: 0,
  };

  // Trees equivalent: 1 tree absorbs ~21 kg CO2/year
  stats.treesEquivalent = Number((stats.totalKgSaved / 21).toFixed(2));

  res.json(stats);
});

/**
 * GET /api/co2/monthly
 * Monthly breakdown for charts
 */
export const getCo2StatsMonthly = asyncHandler(async (req, res) => {
  const stats = await Co2Log.aggregate([
    { $match: { user: req.user.userId } },
    {
      $group: {
        _id: {
          month: { $month: "$createdAt" },
          year: { $year: "$createdAt" },
        },
        kgSaved: { $sum: "$kgSaved" },
        moneySaved: { $sum: "$moneySavedINR" },
        rides: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": -1, "_id.month": -1 } },
    { $limit: 12 },
  ]);

  res.json(stats);
});
