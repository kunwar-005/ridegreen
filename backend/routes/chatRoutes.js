import express from "express";
import {
  getRideMessages,
  sendMessage,
  getUnreadCount,
} from "../controllers/chatController.js";
import { auth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(auth);

router.get("/ride/:rideId", getRideMessages);
router.post("/ride/:rideId", sendMessage);
router.get("/unread", getUnreadCount);

export default router;

