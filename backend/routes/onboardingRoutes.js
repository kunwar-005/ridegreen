import express from "express";
import { auth } from "../middleware/authMiddleware.js";
import { uploadStudentId, uploadLicense } from "../middleware/upload.js";
import {
  getOnboardingStatus,
  uploadStudentId as uploadStudentIdCtrl,
  savePaymentProfile,
  setupVehicle,
} from "../controllers/onboardingController.js";

const router = express.Router();

// All routes require a valid JWT
router.get("/status", auth, getOnboardingStatus);

// Step 1 — upload student ID card
router.post("/student-id", auth, uploadStudentId, uploadStudentIdCtrl);

// Step 2 — save payment profile (UPI or cash)
router.post("/payment-profile", auth, savePaymentProfile);

// Step 3 — upload driving licence + vehicle details
router.post("/vehicle-setup", auth, uploadLicense, setupVehicle);

export default router;
