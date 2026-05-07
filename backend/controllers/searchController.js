import asyncHandler from "express-async-handler";
import Ride from "../models/Ride.model.js";
import { autoCorrectLocation } from "../utils/autocorrect.js";
import { getRouteIndex } from "../utils/routeUtils.js";

export const searchRides = asyncHandler(async (req, res) => {
  const { origin, destination, date, time } = req.query;

  if (!origin || !destination || !date || !time) {
    res.status(400);
    throw new Error("origin, destination, date, and time are required");
  }

  // Auto-correct inputs
  const fixedOrigin = autoCorrectLocation(origin);
  const fixedDestination = autoCorrectLocation(destination);

  // Convert locations to route indices
  const originIdx = getRouteIndex(fixedOrigin);
  const destIdx = getRouteIndex(fixedDestination);

  if (originIdx === -1 || destIdx === -1) {
    res.status(400);
    throw new Error("Invalid route locations");
  }

  if (originIdx >= destIdx) {
    res.status(400);
    throw new Error("Origin must come BEFORE destination on route");
  }

  // Convert date+time into datetime
  const [hour, minute] = time.split(":").map(Number);
  const searchDate = new Date(date);
  searchDate.setHours(hour, minute, 0, 0);

  const lowerTime = new Date(searchDate.getTime() - 30 * 60000);
  const upperTime = new Date(searchDate.getTime() + 30 * 60000);

  const candidates = await Ride.find({
    startTime: { $gte: lowerTime, $lte: upperTime },
    status: { $in: ["open", "matched"] },
    seatsAvailable: { $gt: 0 },
  }).populate("creator", "name email");

  const filtered = candidates.filter((ride) => {
    const rStart = getRouteIndex(ride.route.originName);
    const rEnd = getRouteIndex(ride.route.destinationName);

    // Ride must go in same direction
    if (rStart === -1 || rEnd === -1) return false;
    if (rStart >= rEnd) return false;

    // User's origin must lie BETWEEN ride origin and ride destination
    const originMatch = rStart <= originIdx && originIdx < rEnd;

    // User's destination must lie BETWEEN ride origin and ride destination
    const destMatch = rStart < destIdx && destIdx <= rEnd;

    return originMatch && destMatch;
  });

  res.json({
    success: true,
    origin: fixedOrigin,
    destination: fixedDestination,
    requestedTime: time,
    count: filtered.length,
    rides: filtered,
  });
});
