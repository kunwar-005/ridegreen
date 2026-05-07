/**
 * onboardingController.js
 * Sequential onboarding pipeline backed by Cloudinary storage.
 *
 *   GET  /onboarding/status         — current step state + capability flags
 *   POST /onboarding/student-id     — upload Student ID (multipart)
 *   POST /onboarding/payment-profile — save UPI / cash preference
 *   POST /onboarding/vehicle-setup  — upload Driving Licence + vehicle details
 */
import asyncHandler from "express-async-handler";
import User from "../models/User.model.js";
import { cloudinary } from "../middleware/upload.js";

// ── helpers ───────────────────────────────────────────────────────────────────

/**
 * Extract the Cloudinary public_id from a stored URL or public_id string.
 * Cloudinary public_ids look like "campusride/student-ids/filename_123456"
 */
const extractPublicId = (urlOrId) => {
  if (!urlOrId) return null;
  // If it's already a public_id (no "http"), return as-is
  if (!urlOrId.startsWith("http")) return urlOrId;
  // Parse from URL: …/upload/v123456/campusride/student-ids/name.jpg
  const match = urlOrId.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^.]+)?$/);
  return match ? match[1] : null;
};

const destroyCloudinaryAsset = async (publicIdOrUrl) => {
  const publicId = extractPublicId(publicIdOrUrl);
  if (!publicId) return;
  try {
    // Try image first, then raw (for PDFs)
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
    if (result.result === "not found") {
      await cloudinary.uploader.destroy(publicId, { resource_type: "raw" });
    }
  } catch (err) {
    console.warn("Cloudinary destroy failed (non-fatal):", err.message);
  }
};

// ── GET /onboarding/status ────────────────────────────────────────────────────

export const getOnboardingStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).select(
    "verificationStatus verificationNote studentIdUrl isPaymentProfileComplete " +
    "paymentMethod upiId hasValidVehicleDocs vehicleDetails drivingLicenseUrl name email"
  );

  if (!user) { res.status(404); throw new Error("User not found"); }

  const steps = {
    studentIdUploaded:      !!user.studentIdUrl,
    verificationStatus:     user.verificationStatus,
    verificationNote:       user.verificationNote || "",
    paymentProfileComplete: user.isPaymentProfileComplete,
    paymentMethod:          user.paymentMethod,
    upiId:                  user.upiId,
    vehicleDocsComplete:    user.hasValidVehicleDocs,
    vehicleDetails:         user.vehicleDetails,
    drivingLicenseUploaded: !!user.drivingLicenseUrl,
  };

  const canBookRide   = user.verificationStatus === "verified" && user.isPaymentProfileComplete;
  const canCreateRide = canBookRide && user.hasValidVehicleDocs;

  res.json({ steps, canBookRide, canCreateRide });
});

// ── POST /onboarding/student-id ───────────────────────────────────────────────

export const uploadStudentId = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error("No file uploaded. Send a file in the 'studentId' field.");
  }

  const user = await User.findById(req.user.userId);
  if (!user) { res.status(404); throw new Error("User not found"); }

  // Delete previous Cloudinary asset if one exists
  if (user.studentIdUrl) {
    await destroyCloudinaryAsset(user.studentIdUrl);
  }

  // req.file.path  = secure Cloudinary URL  (e.g. https://res.cloudinary.com/…)
  // req.file.filename = public_id
  user.studentIdUrl = req.file.path;

  if (user.verificationStatus === "rejected") {
    user.verificationStatus = "pending";
    user.verificationNote   = "";
  }

  await user.save();

  res.json({
    message:            "Student ID uploaded. Awaiting admin verification.",
    studentIdUrl:       user.studentIdUrl,
    verificationStatus: user.verificationStatus,
  });
});

// ── POST /onboarding/payment-profile ─────────────────────────────────────────

export const savePaymentProfile = asyncHandler(async (req, res) => {
  const { paymentMethod, upiId } = req.body;

  if (!["upi", "cash"].includes(paymentMethod)) {
    res.status(400);
    throw new Error("paymentMethod must be 'upi' or 'cash'");
  }
  if (paymentMethod === "upi" && (!upiId || !upiId.includes("@"))) {
    res.status(400);
    throw new Error("A valid UPI ID (e.g. name@upi) is required.");
  }

  const user = await User.findById(req.user.userId);
  if (!user) { res.status(404); throw new Error("User not found"); }

  user.paymentMethod            = paymentMethod;
  user.upiId                    = paymentMethod === "upi" ? upiId.trim() : null;
  user.isPaymentProfileComplete = true;

  await user.save();

  res.json({
    message:                  "Payment profile saved.",
    paymentMethod:            user.paymentMethod,
    upiId:                    user.upiId,
    isPaymentProfileComplete: true,
  });
});

// ── POST /onboarding/vehicle-setup ───────────────────────────────────────────

export const setupVehicle = asyncHandler(async (req, res) => {
  const { make, model, plateNumber, color } = req.body;

  if (!make || !model || !plateNumber || !color) {
    res.status(400);
    throw new Error("All vehicle fields (make, model, plateNumber, color) are required.");
  }

  const user = await User.findById(req.user.userId);
  if (!user) { res.status(404); throw new Error("User not found"); }

  if (!req.file && !user.drivingLicenseUrl) {
    res.status(400);
    throw new Error("Driving License is required. Send it in the 'drivingLicense' field.");
  }

  // Delete previous licence asset and update only if new file uploaded
  if (req.file) {
    if (user.drivingLicenseUrl) {
      await destroyCloudinaryAsset(user.drivingLicenseUrl);
    }
    user.drivingLicenseUrl = req.file.path;
  }

  user.vehicleDetails      = { make, model, plateNumber, color };
  user.hasValidVehicleDocs = true;

  await user.save();

  res.json({
    message:             "Vehicle setup complete. You can now create rides.",
    drivingLicenseUrl:   user.drivingLicenseUrl,
    vehicleDetails:      user.vehicleDetails,
    hasValidVehicleDocs: true,
  });
});
