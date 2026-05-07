/**
 * ProtectedRoute.jsx
 * Three-layer guard:
 *   1. Not authenticated → /login
 *   2. Email not verified → /verify-email  (Phase 1 barrier)
 *   3. Authenticated + verified → render children
 *
 * The email-verified flag comes from the user object in Redux store,
 * which is populated by the login response (isEmailVerified field).
 */
import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, user } = useSelector((s) => s.auth);
  const token = localStorage.getItem("token");

  // Layer 1 — no token at all
  if (!token || !isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Layer 2 — email not verified
  // user.isEmailVerified is set from the login API response
  if (user && user.isEmailVerified === false) {
    return <Navigate to="/verify-email" replace />;
  }

  return children;
};

export default ProtectedRoute;
