import mongoose from "mongoose";
const { Schema, model } = mongoose;

const ChatSchema = new Schema(
  {
    ride: {
      type: Schema.Types.ObjectId,
      ref: "Ride",
      required: true,
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiver: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    message: {
      type: String,
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
    messageType: {
      type: String,
      enum: ["text", "system", "location"],
      default: "text",
    },
  },
  { timestamps: true }
);

ChatSchema.index({ ride: 1, createdAt: -1 });
ChatSchema.index({ sender: 1, receiver: 1 });

export default model("Chat", ChatSchema);

