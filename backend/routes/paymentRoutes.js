import express from "express";
import { verifyPayment } from "../controllers/paymentController.js";
import { auth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/verify", auth, verifyPayment);

export default router;
