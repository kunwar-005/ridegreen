import express from "express";
import { getMyBookings } from "../controllers/bookingController.js";
import { auth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/my", auth, getMyBookings);

export default router;
