/**
 * DashboardLayout.jsx — Uber-style shell.
 * The root "/" of /app renders MapDashboard (full-screen map).
 * Sub-pages (create-ride, search, etc.) render inside a clean white shell.
 */
import { Outlet, useLocation } from "react-router-dom";
import MapDashboard from "../pages/MapDashboard";

// Routes that get the full-screen map treatment
const MAP_ROUTES = ["/app", "/app/dashboard"];

const DashboardLayout = () => {
  const { pathname } = useLocation();
  const isMapRoute = MAP_ROUTES.includes(pathname);

  // Map-first home — render directly, no chrome
  if (isMapRoute) return <MapDashboard />;

  // All other sub-pages — clean white container
  return (
    <div className="min-h-screen bg-white">
      <Outlet />
    </div>
  );
};

export default DashboardLayout;
