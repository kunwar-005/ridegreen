/**
 * upload.js — Multer + Cloudinary storage.
 * Files are streamed directly to Cloudinary; nothing is written to disk.
 *
 * Folders:
 *   campusride/student-ids   — Student ID cards
 *   campusride/licenses      — Driving licences
 *
 * Each upload returns req.file.path  (secure Cloudinary URL)
 *                  and req.file.filename (public_id)
 */
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import multer from "multer";

// ── Configure Cloudinary ──────────────────────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export { cloudinary };

// ── Allowed formats ───────────────────────────────────────────────────────────
const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "pdf"];

const imageFilter = (_req, file, cb) => {
  const ext = file.originalname.split(".").pop().toLowerCase();
  if (ALLOWED_FORMATS.includes(ext)) return cb(null, true);
  cb(new Error("Only JPG, PNG, or PDF files are allowed."));
};

// ── Storage factory ───────────────────────────────────────────────────────────
const makeStorage = (folder) =>
  new CloudinaryStorage({
    cloudinary,
    params: {
      folder,
      allowed_formats: ALLOWED_FORMATS,
      // PDFs are uploaded as raw resources; images as auto
      resource_type: "auto",
      // Unique public_id per upload
      public_id: (_req, file) => {
        const stem = file.originalname.replace(/\.[^.]+$/, "").replace(/\s+/g, "_");
        return `${stem}_${Date.now()}`;
      },
    },
  });

// ── Exported multer instances ─────────────────────────────────────────────────
export const uploadStudentId = multer({
  storage: makeStorage("campusride/student-ids"),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
}).single("studentId");

export const uploadLicense = multer({
  storage: makeStorage("campusride/licenses"),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
}).single("drivingLicense");

export const uploadAvatar = multer({
  storage: makeStorage("campusride/avatars"),
  fileFilter: imageFilter,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3 MB
}).single("avatar");
