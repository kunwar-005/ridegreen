import api from "../utils/api";

// Authentication APIs
export const registerUser = (data) => api.post("/auth/register", data);
export const loginUser = (data) => api.post("/auth/login", data);
export const refreshToken = (data) =>
  api.post("/auth/refresh", data, {
    headers: { "x-skip-auth": "true" },
  });
export const verifyEmail = (data) => api.post("/auth/verify-email", data);
export const resendVerificationEmail = (data) => api.post("/auth/resend-verification", data);
export const forgotPassword = (data) => api.post("/auth/forgot-password", data);
export const resetPassword = (data) => api.post("/auth/reset-password", data);

// User Profile APIs
export const getUserProfile = () => api.get("/users/me");
export const updateUserProfile = (data) => api.put("/users/update-profile", data);
export const changePassword = (data) => api.put("/users/change-password", data);
export const getUserById = (userId) => api.get(`/users/${userId}`);

export const uploadAvatar = (file) => {
  const fd = new FormData();
  fd.append("avatar", file);
  return api.post("/users/avatar", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};
