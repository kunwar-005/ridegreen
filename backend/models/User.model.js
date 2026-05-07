import mongoose from "mongoose";
const { Schema, model } = mongoose;

const UserSchema = new Schema(
  {
    name: {
      first: { type: String, required: true },
      last: { type: String },
    },

    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },

    role: { type: String, enum: ["admin", "student"], default: "student" },

    phone: String,
    organization: String,

    // Email verification
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: String,
    emailVerificationExpires: Date,

    // ── ONBOARDING STATE MACHINE ──────────────────────────────────────
    // Step 1: Student ID uploaded at registration
    studentIdUrl: { type: String, default: null },

    // Step 2: Admin verification gate
    // pending → verified | rejected
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    verificationNote: { type: String, default: "" }, // admin rejection reason

    // Step 3: Payment profile (UPI or cash)
    paymentMethod: {
      type: String,
      enum: ["upi", "cash", null],
      default: null,
    },
    upiId: { type: String, default: null },
    isPaymentProfileComplete: { type: Boolean, default: false },

    // Step 4: Vehicle & driving licence (unlocks Create Ride)
    drivingLicenseUrl: { type: String, default: null },
    vehicleDetails: {
      make: { type: String, default: "" },
      model: { type: String, default: "" },
      plateNumber: { type: String, default: "" },
      color: { type: String, default: "" },
    },
    hasValidVehicleDocs: { type: Boolean, default: false },
    // ─────────────────────────────────────────────────────────────────

    // Legacy field kept for backward compat (mirrors verificationStatus === "verified")
    isVerified: { type: Boolean, default: false },
    isBanned: { type: Boolean, default: false },
    resetOtp: String,
    resetOtpExpires: Date,

    preferences: {
      commuteTypes: {
        type: [String],
        enum: ["bike", "carpool"],
        default: ["bike", "carpool"],
      },
      maxDetourMinutes: { type: Number, default: 10 },
      seatsAvailableIfDriver: { type: Number, default: 1 },
    },

    co2SavedKg: { type: Number, default: 0 },
    paymentAccountId: String,

    // Rating fields
    averageRating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },

    // Avatar
    avatarUrl: { type: String, default: null },
  },
  { timestamps: true }
);

// Virtual: can this user book rides?
UserSchema.virtual("canBookRide").get(function () {
  return this.verificationStatus === "verified" && this.isPaymentProfileComplete;
});

// Virtual: can this user create rides?
UserSchema.virtual("canCreateRide").get(function () {
  return (
    this.verificationStatus === "verified" &&
    this.isPaymentProfileComplete &&
    this.hasValidVehicleDocs
  );
});

export default model("User", UserSchema);
