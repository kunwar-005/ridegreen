import express from "express";
import { findMatches } from "../controllers/matchController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/:rideId", authMiddleware, findMatches);

export default router;
