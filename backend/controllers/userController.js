import asyncHandler from "express-async-handler";
import User from "../models/User.model.js";
import bcrypt from "bcrypt";
import { comparePassword, hashPassword } from "../utils/hash.js";
import { cloudinary } from "../middleware/upload.js";

/**
 * GET USER PROFILE
 */
export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).select("-passwordHash");

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  res.json({ user });
});

/**
 * UPDATE REALTIME LOCATION
 */
export const updateLocation = asyncHandler(async (req, res) => {
  const { lat, lng } = req.body;

  if (!lat || !lng) {
    res.status(400);
    throw new Error("Latitude and longitude required");
  }

  const user = await User.findByIdAndUpdate(
    req.user.userId,
    {
      lastLocation: {
        type: "Point",
        coordinates: [lng, lat],
      },
    },
    { new: true }
  );

  res.json({
    message: "Location updated",
    location: user.lastLocation,
  });
});

/**
 * UPDATE USER RIDE PREFERENCES
 */
export const updatePreferences = asyncHandler(async (req, res) => {
  const { commuteTypes, maxDetourMinutes, seatsAvailableIfDriver } = req.body;

  const user = await User.findById(req.user.userId);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (commuteTypes) user.preferences.commuteTypes = commuteTypes;
  if (maxDetourMinutes) user.preferences.maxDetourMinutes = maxDetourMinutes;
  if (seatsAvailableIfDriver)
    user.preferences.seatsAvailableIfDriver = seatsAvailableIfDriver;

  await user.save();

  res.json({ message: "Preferences updated", preferences: user.preferences });
});

/**
 * ADMIN — VERIFY USER
 */
export const verifyUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  user.isVerified = true;
  await user.save();

  res.json({ message: "User verified", user });
});

/**
 * ADMIN — BAN USER
 */
export const banUser = asyncHandler(async (req, res) => {
  if (req.user.role !== "admin") {
    res.status(403);
    throw new Error("Access denied");
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  user.isBanned = true;
  await user.save();

  res.json({ message: "User banned", user });
});

export const getUserById = asyncHandler(async (req, res) => {
  const userId = req.params.id;

  const user = await User.findById(userId).select("-passwordHash");

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  res.json({
    success: true,
    user,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  const updateData = {};
  if (req.body.name) {
    updateData.name = req.body.name;
  }
  if (req.body.email) {
    updateData.email = req.body.email;
  }
  if (req.body.phone !== undefined) {
    updateData.phone = req.body.phone;
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    updateData,
    { new: true }
  ).select("-passwordHash");

  res.json({ success: true, user: updated });
});

export const changePassword = asyncHandler(async (req, res) => {
  const userId = req.user?.userId;

  if (!userId) {
    return res.status(400).json({ message: "User not authenticated" });
  }

  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Both passwords required" });
  }

  const user = await User.findById(userId).select("+passwordHash");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const isMatch = await comparePassword(currentPassword, user.passwordHash);
  if (!isMatch) {
    return res.status(400).json({ message: "Current password is incorrect" });
  }

  user.passwordHash = await hashPassword(newPassword);
  await user.save();

  res.json({ message: "Password updated successfully" });
});

/**
 * UPLOAD / UPDATE AVATAR
 */
export const uploadAvatarHandler = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error("No file uploaded. Send an image in the 'avatar' field.");
  }

  const user = await User.findById(req.user.userId);
  if (!user) { res.status(404); throw new Error("User not found"); }

  // Delete old avatar from Cloudinary
  if (user.avatarUrl) {
    try {
      const match = user.avatarUrl.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^.]+)?$/);
      const publicId = match ? match[1] : null;
      if (publicId) await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
    } catch { /* non-fatal */ }
  }

  user.avatarUrl = req.file.path;
  await user.save();

  res.json({ avatarUrl: user.avatarUrl });
});
