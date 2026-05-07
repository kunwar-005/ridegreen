import crypto from "crypto";
import Booking from "../models/Booking.model.js";
import Ride from "../models/Ride.model.js";
import asyncHandler from "express-async-handler";
import { emitRideBooked } from "../socket/socketServer.js";

export const verifyPayment = asyncHandler(async (req, res) => {
  const {
    razorpay_payment_id,
    razorpay_order_id,
    razorpay_signature,
    bookingId,
  } = req.body;

  // STEP 1: Validate signature
  const sign = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSign = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(sign)
    .digest("hex");

  if (expectedSign !== razorpay_signature) {
    res.status(400);
    throw new Error("Payment signature mismatch");
  }

  // STEP 2: Mark booking as PAID
  const booking = await Booking.findById(bookingId).populate("ride");

  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  booking.status = "confirmed";
  booking.providerPaymentId = razorpay_payment_id;

  await booking.save();

  // Update ride status if needed
  const ride = await Ride.findById(booking.ride._id).populate("creator", "name email");
  if (ride && ride.status === "open") {
    ride.status = "matched";
    await ride.save();
  }

  // Populate booking for socket emission
  await booking.populate("passengers", "name email");

  // Emit WebSocket event
  // Note: isOwner flag in emitRideBooked will be set correctly for each recipient
  emitRideBooked(ride, booking, false);

  res.json({
    success: true,
    message: "Payment successful",
    booking,
  });
});
