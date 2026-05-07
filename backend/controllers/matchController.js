import asyncHandler from "express-async-handler";
import Ride from "../models/Ride.model.js";
import { getRouteIndex, normalizeName } from "../utils/routeMap.js";
import { isSimilar } from "../utils/nameSimilarity.js";

export const findMatches = asyncHandler(async (req, res) => {
  const { rideId } = req.params;

  const ride = await Ride.findById(rideId);
  if (!ride) {
    res.status(404);
    throw new Error("Ride not found");
  }

  const rideTime = new Date(ride.startTime);
  const lower = new Date(rideTime.getTime() - 30 * 60000);
  const upper = new Date(rideTime.getTime() + 30 * 60000);

  const oppositeType = ride.type === "offer" ? "request" : "offer";

  // Convert names to route indices
  const rideOriginIdx = getRouteIndex(ride.route.originName);
  const rideDestIdx = getRouteIndex(ride.route.destinationName);

  // Fetch possible rides based on time + type
  const candidates = await Ride.find({
    _id: { $ne: ride._id },
    type: oppositeType,
    startTime: { $gte: lower, $lte: upper },
  });

  // Filter using route-overlap logic
  const matches = candidates.filter((r) => {
    const cOriginIdx = getRouteIndex(r.route.originName);
    const cDestIdx = getRouteIndex(r.route.destinationName);

    if (cOriginIdx === -1 || cDestIdx === -1) return false;

    const originMatch =
      normalizeName(ride.route.originName) ===
        normalizeName(r.route.originName) ||
      isSimilar(ride.route.originName, r.route.originName) ||
      rideOriginIdx <= cOriginIdx; // ride covers candidate origin

    const destinationMatch =
      normalizeName(ride.route.destinationName) ===
        normalizeName(r.route.destinationName) ||
      isSimilar(ride.route.destinationName, r.route.destinationName) ||
      rideDestIdx >= cDestIdx; // ride covers candidate destination

    const seatOK =
      ride.type === "request" || r.seatsAvailable >= ride.seatsRequested;

    return originMatch && destinationMatch && seatOK;
  });

  res.json({
    message: "Matches found",
    count: matches.length,
    matches,
  });
});
