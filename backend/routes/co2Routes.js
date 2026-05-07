import express from "express";
import {
  getMyCo2Logs,
  getMyCo2Total,
  getCo2StatsMonthly,
} from "../controllers/co2Controller.js";
import { auth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/my-logs", auth, getMyCo2Logs);
router.get("/my-total", auth, getMyCo2Total);
router.get("/monthly", auth, getCo2StatsMonthly);

export default router;
