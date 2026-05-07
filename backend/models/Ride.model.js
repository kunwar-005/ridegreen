import mongoose from "mongoose";
const { Schema, model } = mongoose;

const RouteSchema = new Schema(
  {
    originName: { type: String, required: true },
    destinationName: { type: String, required: true },

    distanceMeters: Number,
    durationSeconds: Number,
    polyline: String,
  },
  { _id: false }
);

const RideSchema = new Schema(
  {
    creator: { type: Schema.Types.ObjectId, ref: "User", required: true },

    type: { type: String, enum: ["offer", "request"], required: true },

    route: { type: RouteSchema, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date },

    maxPassengers: { type: Number, default: 1 },
    seatsAvailable: { type: Number, default: 1 },
    seatsRequested: { type: Number, default: 1 },

    priceType: {
      type: String,
      enum: ["per_seat", "total_cost", "distance_based"],
      default: "per_seat",
    },

    pricePerSeat: { type: Number, default: 0 },
    totalRideCost: { type: Number, default: 0 },
    costPerKm: { type: Number, default: 0 },

    currency: { type: String, default: "INR" },

    status: {
      type: String,
      enum: ["open", "matched", "in_progress", "completed", "cancelled"],
      default: "open",
    },

    hasStarted: { type: Boolean, default: false },

    matches: [{ type: Schema.Types.ObjectId, ref: "Booking" }],

    vehicle: {
      make: String,
      model: String,
      plateNumber: String,
      color: String,
    },

    estimatedCo2SavedKg: { type: Number, default: 0 },
  },
  { timestamps: true }
);

RideSchema.index({ startTime: 1 });

export default model("Ride", RideSchema);
