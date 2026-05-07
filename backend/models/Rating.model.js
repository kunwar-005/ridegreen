import mongoose from "mongoose";
const { Schema, model } = mongoose;

const RatingSchema = new Schema(
  {
    ride: {
      type: Schema.Types.ObjectId,
      ref: "Ride",
      required: true,
      index: true,
    },
    rater: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    ratedUser: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      maxlength: 500,
    },
    role: {
      type: String,
      enum: ["driver", "passenger"],
      required: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate ratings (one user can rate another user only once per ride)
RatingSchema.index({ ride: 1, rater: 1, ratedUser: 1 }, { unique: true });

export default model("Rating", RatingSchema);

