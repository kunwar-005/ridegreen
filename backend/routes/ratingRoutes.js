import express from "express";
import {
  submitRating,
  getUserRatings,
  getRideRatings,
  getMyRatingForRide,
  getMyRatings,
} from "../controllers/ratingController.js";
import { auth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(auth);

router.post("/ride/:rideId", submitRating);
router.get("/user/:userId", getUserRatings);
router.get("/ride/:rideId", getRideRatings);
router.get("/ride/:rideId/my", getMyRatingForRide);
router.get("/my", getMyRatings);

export default router;

