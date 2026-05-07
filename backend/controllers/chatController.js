import asyncHandler from "express-async-handler";
import Chat from "../models/Chat.model.js";
import Ride from "../models/Ride.model.js";
import Booking from "../models/Booking.model.js";
import { emitChatMessage } from "../socket/socketServer.js";

// Get all messages for a ride
export const getRideMessages = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const userId = req.user.userId;

  // Verify user is part of the ride
  const ride = await Ride.findById(rideId);
  if (!ride) {
    res.status(404);
    throw new Error("Ride not found");
  }

  // Check if user is creator or passenger
  const isCreator = String(ride.creator) === String(userId);
  const booking = await Booking.findOne({
    ride: rideId,
    passengers: userId,
  });
  const isPassenger = !!booking;

  if (!isCreator && !isPassenger) {
    res.status(403);
    throw new Error("You are not part of this ride");
  }

  const messages = await Chat.find({ ride: rideId })
    .populate("sender", "name email")
    .populate("receiver", "name email")
    .sort({ createdAt: 1 })
    .limit(100);

  // Mark messages as read
  await Chat.updateMany(
    {
      ride: rideId,
      receiver: userId,
      read: false,
    },
    { read: true }
  );

  res.json({ messages });
});

// Send a message
export const sendMessage = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const { message, receiverId, messageType = "text" } = req.body;
  const userId = req.user.userId;

  if (!message || !message.trim()) {
    res.status(400);
    throw new Error("Message cannot be empty");
  }

  // Verify user is part of the ride
  const ride = await Ride.findById(rideId);
  if (!ride) {
    res.status(404);
    throw new Error("Ride not found");
  }

  const isCreator = String(ride.creator) === String(userId);
  const booking = await Booking.findOne({
    ride: rideId,
    passengers: userId,
  });
  const isPassenger = !!booking;

  if (!isCreator && !isPassenger) {
    res.status(403);
    throw new Error("You are not part of this ride");
  }

  // Create message
  const chatMessage = await Chat.create({
    ride: rideId,
    sender: userId,
    receiver: receiverId || null,
    message: message.trim(),
    messageType,
    read: false,
  });

  const populatedMessage = await Chat.findById(chatMessage._id)
    .populate("sender", "name email")
    .populate("receiver", "name email");

  // Emit WebSocket event for real-time chat
  emitChatMessage(
    rideId,
    {
      _id: populatedMessage._id,
      message: populatedMessage.message,
      sender: populatedMessage.sender,
      receiver: populatedMessage.receiver,
      messageType: populatedMessage.messageType,
      createdAt: populatedMessage.createdAt,
      read: populatedMessage.read,
    },
    {
      _id: populatedMessage.sender._id,
      name: populatedMessage.sender.name,
      email: populatedMessage.sender.email,
    }
  );

  res.status(201).json({ message: populatedMessage });
});

// Get unread message count
export const getUnreadCount = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  const count = await Chat.countDocuments({
    receiver: userId,
    read: false,
  });

  res.json({ unreadCount: count });
});

