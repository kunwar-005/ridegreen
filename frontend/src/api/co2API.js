import api from "../utils/api";

export const getMyCo2Total  = () => api.get("/co2/my-total");
export const getMyCo2Logs   = () => api.get("/co2/my-logs");
export const getCo2Monthly  = () => api.get("/co2/monthly");
