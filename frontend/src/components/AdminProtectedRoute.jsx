import React, { useEffect } from "react";
import { Navigate } from "react-router-dom";
import tokenRefreshService from "../services/tokenRefreshService";
import decodeJwt from "../utils/decodeJwt";

const AdminProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("adminToken");

  useEffect(() => {
    if (token) {
      // Start admin token refresh service
      tokenRefreshService.startAdminTokenCheck();
    }

    return () => {
      // Stop admin token refresh when component unmounts
      tokenRefreshService.stopAdminTokenCheck();
    };
  }, [token]);

  if (!token) return <Navigate to="/admin/login" replace />;

  const decoded = decodeJwt(token);
  if (!decoded || decoded.role !== "admin") {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
};

export default AdminProtectedRoute;
