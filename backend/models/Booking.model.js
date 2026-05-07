import mongoose from "mongoose";
const { Schema, model } = mongoose;

const GeoPoint = {
  type: { type: String, enum: ["Point"], default: "Point" },
  coordinates: { type: [Number], required: true },
};

const BookingSchema = new Schema(
  {
    ride: { type: Schema.Types.ObjectId, ref: "Ride", required: true },
    offerer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    passengers: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],

    seatsBooked: { type: Number, default: 1 },

    totalPrice: { type: Number, default: 0 },
    currency: { type: String, default: "INR" },

    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "completed"],
      default: "pending",
    },

    actualStartTime: Date,
    actualEndTime: Date,
    actualStartLocation: GeoPoint,
    actualEndLocation: GeoPoint,

    co2SavedKg: { type: Number, default: 0 },

    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    paymentRef: { type: String },
  },
  { timestamps: true }
);

export default model("Booking", BookingSchema);
