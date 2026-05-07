import mongoose from "mongoose";
const { Schema, model } = mongoose;

const Co2LogSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    ride: { type: Schema.Types.ObjectId, ref: "Ride", required: true },
    booking: { type: Schema.Types.ObjectId, ref: "Booking" },
    kgSaved: { type: Number, required: true, default: 0 },
    distanceKm: { type: Number, default: 0 },
    // moneySaved vs solo commute (auto-rickshaw/cab rate ₹12/km)
    moneySavedINR: { type: Number, default: 0 },
    method: {
      type: String,
      enum: ["route-based", "gps-based"],
      default: "route-based",
    },
  },
  { timestamps: true }
);

Co2LogSchema.index({ user: 1, createdAt: -1 });
Co2LogSchema.index({ ride: 1 });

export default model("Co2Log", Co2LogSchema);
