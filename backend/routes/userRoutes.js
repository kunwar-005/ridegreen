import express from "express";
import {
  getProfile,
  updateProfile,
  updateLocation,
  updatePreferences,
  getUserById,
  changePassword,
  uploadAvatarHandler,
} from "../controllers/userController.js";

import { auth } from "../middleware/authMiddleware.js";
import { uploadAvatar } from "../middleware/upload.js";

const router = express.Router();

router.get("/me", auth, getProfile);
router.put("/update", auth, updateProfile);
router.put("/location", auth, updateLocation);
router.put("/preferences", auth, updatePreferences);
router.get("/:id", auth, getUserById);
router.put("/update-profile", auth, updateProfile);
router.put("/change-password", auth, changePassword);
router.post("/avatar", auth, uploadAvatar, uploadAvatarHandler);

export default router;
