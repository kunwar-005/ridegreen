import api from "../utils/api";

export const getOnboardingStatus = () => api.get("/onboarding/status");

export const uploadStudentId = (file) => {
  const fd = new FormData();
  fd.append("studentId", file);
  return api.post("/onboarding/student-id", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const savePaymentProfile = (data) =>
  api.post("/onboarding/payment-profile", data);

export const setupVehicle = (data, licenseFile) => {
  const fd = new FormData();
  if (licenseFile) fd.append("drivingLicense", licenseFile);
  Object.entries(data).forEach(([k, v]) => fd.append(k, v));
  return api.post("/onboarding/vehicle-setup", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const updatePaymentProfile = (data) =>
  api.post("/onboarding/payment-profile", data);

export const updateVehicleDetails = (data, licenseFile) => {
  const fd = new FormData();
  if (licenseFile) fd.append("drivingLicense", licenseFile);
  Object.entries(data).forEach(([k, v]) => fd.append(k, v));
  return api.post("/onboarding/vehicle-setup", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};
