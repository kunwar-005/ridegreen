import mongoose from "mongoose";
const { Schema, model } = mongoose;

const LocationSchema = new Schema(
  {
    ride: {
      type: Schema.Types.ObjectId,
      ref: "Ride",
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
    accuracy: {
      type: Number,
    },
    heading: {
      type: Number, // Direction in degrees (0-360)
    },
    speed: {
      type: Number, // Speed in m/s
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

LocationSchema.index({ ride: 1, timestamp: -1 });
LocationSchema.index({ user: 1, timestamp: -1 });

export default model("Location", LocationSchema);

