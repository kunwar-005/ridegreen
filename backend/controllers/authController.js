import asyncHandler from "express-async-handler";
import User from "../models/User.model.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import {
  generateToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";
import { sendEmail } from "../utils/sendEmail.js";
import crypto from "crypto";

// Allowed institutional email domains for GNDEC closed community
const ALLOWED_DOMAINS = (process.env.ALLOWED_EMAIL_DOMAINS || "gndec.ac.in,gndu.ac.in")
  .split(",")
  .map((d) => d.trim().toLowerCase());

const isInstitutionalEmail = (email) => {
  const domain = email.split("@")[1]?.toLowerCase();
  return ALLOWED_DOMAINS.includes(domain);
};

/**
 * REGISTER USER
 */
export const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, role = "student" } = req.body;

  if (!firstName || !email || !password) {
    res.status(400);
    throw new Error("Missing required fields");
  }

  // Institutional email gate — keeps CampusRide a closed community
  if (!isInstitutionalEmail(email)) {
    res.status(403);
    throw new Error(
      `Only institutional email addresses are allowed (e.g. @gndec.ac.in). Got: ${email.split("@")[1]}`
    );
  }

  const existing = await User.findOne({ email });
  if (existing) {
    res.status(409);
    throw new Error("Email already registered");
  }

  const passwordHash = await hashPassword(password);

  // Generate email verification token
  const emailVerificationToken = crypto.randomBytes(32).toString("hex");
  const emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

  const user = await User.create({
    name: { first: firstName, last: lastName },
    email,
    passwordHash,
    role: role || "student",
    emailVerificationToken,
    emailVerificationExpires,
  });

  // Send verification email
  const verificationUrl = `${
    process.env.FRONTEND_URL || "http://localhost:5173"
  }/verify-email?token=${emailVerificationToken}`;
  const message = `
    <h2>Welcome to RideGreen! 🎉</h2>
    <p>Hi ${firstName},</p>
    <p>Thank you for registering with RideGreen. To complete your registration and start sharing rides, please verify your email address.</p>
    <p><a href="${verificationUrl}" style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">Verify Email Address</a></p>
    <p>If the button doesn't work, copy and paste this link into your browser:</p>
    <p>${verificationUrl}</p>
    <p>This link will expire in 24 hours.</p>
    <p>Happy riding! 🚗</p>
    <p>The RideGreen Team</p>
  `;

  try {
    await sendEmail(
      user.email,
      "Welcome to RideGreen - Verify Your Email",
      message
    );
  } catch (error) {
    console.error("Failed to send verification email:", error);
    // Don't fail registration if email fails, just log it
  }

  res.status(201).json({
    message:
      "User registered successfully. Please check your email to verify your account.",
    user: {
      id: user._id,
      name: user.name.first,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    },
  });
});

/**
 * LOGIN USER
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user
  const user = await User.findOne({ email });
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Allow only students
  if (user.role !== "student") {
    res.status(403);
    throw new Error("Access denied. Only students can login.");
  }

  // Check if email is verified
  if (!user.isEmailVerified) {
    res.status(403);
    throw new Error(
      "Please verify your email address before logging in. Check your email for the verification link."
    );
  }

  // Check if user is banned
  if (user.isBanned) {
    res.status(403);
    throw new Error("Your account has been banned. Please contact support.");
  }

  // Check password
  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    res.status(401);
    throw new Error("Invalid password");
  }

  const token = generateToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id, user.role);

  const canBookRide  = user.verificationStatus === "verified" && user.isPaymentProfileComplete;
  const canCreateRide = canBookRide && user.hasValidVehicleDocs;

  res.json({
    message: "Login successful",
    token,
    refreshToken,
    user: {
      id: user._id,
      userId: user._id,
      name: { first: user.name.first, last: user.name.last },
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      isVerified: user.isVerified,
      verificationStatus: user.verificationStatus,
      isPaymentProfileComplete: user.isPaymentProfileComplete,
      hasValidVehicleDocs: user.hasValidVehicleDocs,
      canBookRide,
      canCreateRide,
      avatarUrl: user.avatarUrl || null,
    },
  });
});

/**
 * CHECK AUTH / TOKEN VALIDATION
 */
export const checkAuth = asyncHandler(async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    res.status(401);
    throw new Error("No token provided");
  }

  const decoded = verifyToken(token);

  res.json({
    message: "Token valid",
    user: decoded,
  });
});

/**
 * REFRESH TOKEN
 */
export const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    res.status(401);
    throw new Error("Refresh token not provided");
  }

  // Verify refresh token
  const decoded = verifyRefreshToken(token);

  // Check if user still exists and is not banned
  const user = await User.findById(decoded.userId);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (user.isBanned) {
    res.status(403);
    throw new Error("Account is banned");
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

/**
 * VERIFY EMAIL
 */
export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;

  if (!token) {
    res.status(400);
    throw new Error("Verification token is required");
  }

  // Find user with matching verification token
  const user = await User.findOne({
    emailVerificationToken: token,
    emailVerificationExpires: { $gt: Date.now() },
  });

  if (!user) {
    res.status(400);
    throw new Error("Invalid or expired verification token");
  }

  // Mark email as verified
  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  res.json({
    message: "Email verified successfully! You can now log in to your account.",
    user: {
      id: user._id,
      name: user.name.first,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    },
  });
});

/**
 * RESEND VERIFICATION EMAIL
 */
export const resendVerificationEmail = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    res.status(400);
    throw new Error("Email is required");
  }

  const user = await User.findOne({ email });
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (user.isEmailVerified) {
    res.status(400);
    throw new Error("Email is already verified");
  }

  // Generate new verification token
  const emailVerificationToken = crypto.randomBytes(32).toString("hex");
  const emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

  user.emailVerificationToken = emailVerificationToken;
  user.emailVerificationExpires = emailVerificationExpires;
  await user.save();

  // Send verification email
  const verificationUrl = `${
    process.env.FRONTEND_URL || "http://localhost:5173"
  }/verify-email?token=${emailVerificationToken}`;
  const message = `
    <h2>RideGreen Email Verification</h2>
    <p>Hi ${user.name.first},</p>
    <p>Please verify your email address to complete your RideGreen registration.</p>
    <p><a href="${verificationUrl}" style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">Verify Email Address</a></p>
    <p>If the button doesn't work, copy and paste this link into your browser:</p>
    <p>${verificationUrl}</p>
    <p>This link will expire in 24 hours.</p>
    <p>The RideGreen Team</p>
  `;

  try {
    await sendEmail(user.email, "RideGreen - Verify Your Email", message);
  } catch (error) {
    console.error("Failed to send verification email:", error);
    res.status(500);
    throw new Error("Failed to send verification email");
  }

  res.json({
    message: "Verification email sent successfully. Please check your email.",
  });
});

/**
 * LOGOUT
 * frontend deletes token
 */
export const logout = asyncHandler(async (req, res) => {
  res.json({ message: "Logout successful" });
});

// ----------------------
// FORGOT PASSWORD
// ----------------------
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ message: "Email not found" });

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  user.resetOtp = otp;
  user.resetOtpExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  await user.save();

  // Email content
  const message = `
      <h2>Your Ridegreen OTP</h2>
      <p>Your password reset OTP is:</p>
      <h1 style="letter-spacing:4px">${otp}</h1>
      <p>This OTP is valid for 10 minutes.</p>
    `;

  await sendEmail(user.email, "Ridegreen Password Reset OTP", message);

  res.json({ message: "OTP sent to your email" });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ message: "User not found" });

  // Check OTP
  if (
    !user.resetOtp ||
    user.resetOtp !== otp ||
    user.resetOtpExpires < Date.now()
  ) {
    return res.status(400).json({ message: "Invalid or expired OTP" });
  }

  // Update password
  const hashed = await hashPassword(newPassword, 10);
  user.passwordHash = hashed;

  // Clear OTP
  user.resetOtp = undefined;
  user.resetOtpExpires = undefined;

  await user.save();

  res.json({ message: "Password reset successfully" });
});
