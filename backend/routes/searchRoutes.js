import express from "express";
import { searchRides } from "../controllers/searchController.js";
import { auth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", auth, searchRides);

export default router;
