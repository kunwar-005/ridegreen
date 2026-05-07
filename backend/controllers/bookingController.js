import asyncHandler from "express-async-handler";
import Booking from "../models/Booking.model.js";

/**
 * GET ALL BOOKINGS FOR A USER
 * User is a passenger
 */
export const getMyBookings = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  const bookings = await Booking.find({
    passengers: userId,
    status: { $ne: "pending" }, // ignore unpaid bookings
  })
    .populate("ride") // populate ride details
    .sort({ createdAt: -1 });

  res.json({ bookings });
});
