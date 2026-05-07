import asyncHandler from "express-async-handler";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import User from "../models/User.model.js";
import Ride from "../models/Ride.model.js";
import { generateToken, generateRefreshToken, verifyRefreshToken } from "../utils/jwt.js";

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ message: "Invalid creds" });
  if (user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) return res.status(401).json({ message: "Invalid creds" });

  // Generate tokens for admin
  const token = generateToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id, user.role);

  res.json({
    token,
    refreshToken,
    admin: user
  });
});

export const refreshAdminToken = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    res.status(401);
    throw new Error("Refresh token not provided");
  }

  // Verify refresh token
  const decoded = verifyRefreshToken(token);

  // Check if user still exists and is admin
  const user = await User.findById(decoded.userId);
  if (!user) {
    res.status(404);
    throw new Error("Admin not found");
  }

  if (user.role !== "admin") {
    res.status(403);
    throw new Error("Not authorized as admin");
  }

  // Generate new tokens
  const newToken = generateToken(user._id, user.role);
  const newRefreshToken = generateRefreshToken(user._id, user.role);

  res.json({
    message: "Token refreshed successfully",
    token: newToken,
    refreshToken: newRefreshToken,
  });
});

// GET /admin/stats
export const getStats = asyncHandler(async (req, res) => {
  const users = await User.countDocuments();
  const rides = await Ride.countDocuments();
  const completed = await Ride.countDocuments({ status: "completed" });

  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const dStart = new Date();
    dStart.setHours(0, 0, 0, 0);
    dStart.setDate(dStart.getDate() - i);

    const dEnd = new Date(dStart);
    dEnd.setDate(dStart.getDate() + 1);

    const ridesCount = await Ride.countDocuments({
      createdAt: { $gte: dStart, $lt: dEnd },
    });

    const usersCount = await User.countDocuments({
      createdAt: { $gte: dStart, $lt: dEnd },
    });

    last7.push({
      day: dStart.toLocaleDateString("en-US", { weekday: "short" }),
      rides: ridesCount,
      users: usersCount,
    });
  }

  res.json({ users, rides, completed, weekly: last7 });
});

// GET /admin/users
export const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("-password").sort({ createdAt: -1 });

  res.json({ users });
});

// PUT /admin/users/:id/ban
export const banUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { ban } = req.body;

  const user = await User.findById(id);
  if (!user) return res.status(404).json({ message: "User not found" });

  user.isBanned = !!ban;
  await user.save();

  res.json({ success: true });
});

// PUT /admin/users/:id/verify  — approve or reject student ID
export const adminVerifyUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action, note } = req.body; // action: "approve" | "reject"

  if (!["approve", "reject"].includes(action)) {
    return res.status(400).json({ message: "action must be 'approve' or 'reject'" });
  }

  const user = await User.findById(id);
  if (!user) return res.status(404).json({ message: "User not found" });

  if (action === "approve") {
    user.verificationStatus = "verified";
    user.isVerified = true;          // keep legacy field in sync
    user.verificationNote = "";
  } else {
    user.verificationStatus = "rejected";
    user.isVerified = false;
    user.verificationNote = note || "Document rejected by admin.";
  }

  await user.save();
  res.json({ success: true, verificationStatus: user.verificationStatus });
});

// GET /admin/rides
export const listRides = asyncHandler(async (req, res) => {
  const rides = await Ride.find()
    .populate("creator", "name email")
    .sort({ createdAt: -1 });

  res.json({ rides });
});

// PUT /admin/rides/:id (actions: cancel | force_complete)
export const updateRide = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action } = req.body;

  const ride = await Ride.findById(id);
  if (!ride) return res.status(404).json({ message: "Ride not found" });

  if (action === "cancel") {
    ride.status = "cancelled";
    ride.hasStarted = false;
  } else if (action === "force_complete") {
    ride.status = "completed";
    ride.hasStarted = false;
  } else {
    return res.status(400).json({ message: "Invalid action" });
  }

  await ride.save();
  res.json({ success: true });
});

export const getCo2Stats = asyncHandler(async (req, res) => {
  // 1️⃣ Total CO2 from all completed rides
  const total = await Ride.aggregate([
    { $match: { status: "completed" } },
    {
      $group: {
        _id: null,
        totalCo2: { $sum: "$estimatedCo2SavedKg" },
      },
    },
  ]);

  const totalCo2 = total[0]?.totalCo2 || 0;

  // 2️⃣ Weekly CO2
  const today = new Date();
  const last7 = new Date(today);
  last7.setDate(last7.getDate() - 6); // last 7 days

  const weeklyData = await Ride.aggregate([
    {
      $match: {
        status: "completed",
        updatedAt: { $gte: last7 },
      },
    },
    {
      $group: {
        _id: { $dayOfWeek: "$updatedAt" },
        co2: { $sum: "$estimatedCo2SavedKg" },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Convert Mongo DayOfWeek (1=Sun) → Labels
  const dayMap = {
    1: "Sun",
    2: "Mon",
    3: "Tue",
    4: "Wed",
    5: "Thu",
    6: "Fri",
    7: "Sat",
  };

  const weekly = weeklyData.map((d) => ({
    day: dayMap[d._id],
    co2: d.co2,
  }));

  res.json({
    totalCo2,
    weekly,
  });
});
