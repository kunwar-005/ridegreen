import express from "express";
import {
  updateLocation,
  getRideLocations,
  getLocationHistory,
} from "../controllers/locationController.js";
import { auth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(auth);

router.post("/ride/:rideId", updateLocation);
router.get("/ride/:rideId", getRideLocations);
router.get("/ride/:rideId/history", getLocationHistory);

export default router;

