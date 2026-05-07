import express from "express";
import {
  createRide,
  updateRide,
  deleteRide,
  getRide,
  getMyRides,
  acceptRide,
  leaveRide,
  getSharedRide,
  startRide,
  endRide,
  completeRide,
  getAllAvailableRides,
  getMyCompletedRides,
} from "../controllers/rideController.js";

import { auth } from "../middleware/authMiddleware.js";
import {
  requireStudentVerified,
  requireVehicleDocs,
} from "../middleware/verificationMiddleware.js";

const router = express.Router();

// Create ride: must be verified + payment complete + vehicle docs
router.post("/", auth, requireStudentVerified, requireVehicleDocs, createRide);
router.put("/:id", auth, updateRide);
router.delete("/:id", auth, deleteRide);

router.get("/my", auth, getMyRides);
router.get("/me/completed", auth, getMyCompletedRides);
router.get("/all-available", auth, getAllAvailableRides);

// Book ride: must be verified + payment complete
router.post("/accept/:id", auth, requireStudentVerified, acceptRide);
router.post("/leave/:id", auth, leaveRide);

router.put("/start/:id", auth, startRide);
router.put("/end/:id", auth, endRide);
router.put("/complete/:id", auth, completeRide);

router.get("/shared/:id", auth, getSharedRide);

// MUST BE LAST
router.get("/:id", auth, getRide);

export default router;
