import api from "../utils/api";

// PAYMENT APIs
export const verifyPayment = (paymentData) => api.post("/payment/verify", paymentData);
