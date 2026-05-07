/**
 * verificationMiddleware.js
 * Guards that enforce the onboarding state machine.
 * Applied per-route so the error messages are precise.
 */
import User from "../models/User.model.js";

/**
 * requireStudentVerified
 * Blocks access until admin has approved the student ID.
 * Used on: POST /rides (book), POST /rides (create)
 */
export const requireStudentVerified = async (req, res, next) => {
  const user = await User.findById(req.user.userId).select(
    "verificationStatus isBanned isPaymentProfileComplete"
  );

  if (!user) return res.status(404).json({ message: "User not found" });
  if (user.isBanned)
    return res.status(403).json({ message: "Your account has been banned." });

  if (user.verificationStatus === "pending") {
    return res.status(403).json({
      code: "PENDING_VERIFICATION",
      message:
        "Your Student ID is under review. Core features unlock once an admin approves your account.",
    });
  }

  if (user.verificationStatus === "rejected") {
    return res.status(403).json({
      code: "VERIFICATION_REJECTED",
      message:
        "Your Student ID was rejected. Please re-upload a valid document from your Profile page.",
    });
  }

  if (!user.isPaymentProfileComplete) {
    return res.status(403).json({
      code: "PAYMENT_PROFILE_INCOMPLETE",
      message:
        "Please complete your payment profile (UPI ID or Cash) before booking or creating rides.",
    });
  }

  next();
};

/**
 * requireVehicleDocs
 * Blocks ride creation until driving licence + vehicle details are uploaded.
 * Applied on top of requireStudentVerified.
 */
export const requireVehicleDocs = async (req, res, next) => {
  const user = await User.findById(req.user.userId).select("hasValidVehicleDocs");

  if (!user) return res.status(404).json({ message: "User not found" });

  if (!user.hasValidVehicleDocs) {
    return res.status(403).json({
      code: "MISSING_VEHICLE_DOCS",
      message:
        "Upload your Driving License and vehicle details on the Vehicle Setup page to unlock ride creation.",
    });
  }

  next();
};
