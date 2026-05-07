import express from "express";
import {
  adminLogin,
  refreshAdminToken,
  getStats,
  listUsers,
  banUser,
  adminVerifyUser,
  listRides,
  updateRide,
  getCo2Stats,
} from "../controllers/adminController.js";

import { adminAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

// public admin routes
router.post("/login", adminLogin);
router.post("/refresh", refreshAdminToken);

// protected admin endpoints
router.get("/stats", adminAuth, getStats);
router.get("/users", adminAuth, listUsers);
router.put("/users/:id/verify", adminAuth, adminVerifyUser);
router.put("/users/:id/ban", adminAuth, banUser);
router.get("/co2", adminAuth, getCo2Stats);

router.get("/rides", adminAuth, listRides);
router.put("/rides/:id", adminAuth, updateRide);

export default router;
