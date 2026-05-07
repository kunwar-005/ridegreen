import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "supersecretkey";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "superrefreshsecretkey";
const ACCESS_EXPIRES_IN = "15m"; // Short-lived access token
const REFRESH_EXPIRES_IN = "7d"; // Long-lived refresh token

export const generateToken = (userId, role) => {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: ACCESS_EXPIRES_IN });
};

export const generateRefreshToken = (userId, role) => {
  return jwt.sign({ userId, role, type: "refresh" }, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES_IN });
};

export const verifyToken = (token) => {
  return jwt.verify(token, JWT_SECRET);
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, REFRESH_SECRET);
};
