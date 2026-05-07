import express from "express";
import { createServer } from "http";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import cron from "node-cron";
import { autoCancelUnbookedRides } from "./controllers/rideController.js";
import { initializeSocket } from "./socket/socketServer.js";

// Load env variables
dotenv.config();

const app = express();
const server = createServer(app);

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Security headers
app.use((req, res, next) => {
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  next();
});

// Connect MongoDB
mongoose.connect(process.env.MONGO_URI, {
  dbName: process.env.DB_NAME || "Ridegreen",
});

// Import Routes
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import rideRoutes from "./routes/rideRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import locationRoutes from "./routes/locationRoutes.js";
import ratingRoutes from "./routes/ratingRoutes.js";
import co2Routes from "./routes/co2Routes.js";
import onboardingRoutes from "./routes/onboardingRoutes.js";
import UserModel from "./models/User.model.js";

// Health Check
app.get("/", (req, res) => {
  res.send("Eco Ride Sharing API is running...");
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/rides", rideRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/location", locationRoutes);
app.use("/api/ratings", ratingRoutes);
app.use("/api/co2", co2Routes);
app.use("/api/onboarding", onboardingRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Error:", err.stack);
  res.status(err.statusCode || 500).json({
    message: err.message || "Internal Server Error",
  });
});

// Create Admin if not exists
const adminDefault = async () => {
  try {
    const adminExists = await UserModel.findOne({ role: "admin" });

    if (adminExists) {
      return;
    }

    const hashedPw = await bcrypt.hash("Admin@123", 10);

    await UserModel.create({
      name: { first: "Super", last: "Admin" },
      email: "admin@ridegreen.com",
      passwordHash: hashedPw,
      role: "admin",
      isVerified: true,
    });
  } catch (err) {
    console.error("❌ Failed to create default admin:", err.message);
  }
};

const PORT = process.env.PORT || 5000;

// Initialize Socket.IO
initializeSocket(server);

/* ----------------------------------------------------
   🕒 CRON JOB — Auto Cancel Rides After 30 Min
---------------------------------------------------- */
cron.schedule("*/5 * * * *", async () => {
  try {
    await autoCancelUnbookedRides();
  } catch (err) {
    console.error("❌ CRON ERROR:", err.message);
  }
});

/* ----------------------------------------------------
   START SERVER
---------------------------------------------------- */
server.listen(PORT, async () => {
  await adminDefault();
});
