import { BrowserRouter, Routes, Route } from "react-router-dom";

// AUTH
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// STUDENT DASHBOARD
import DashboardLayout from "./layouts/DashboardLayout";
import DashboardHome from "./pages/DashboardHome";
import SearchRide from "./pages/SearchRide";
import CreateRide from "./pages/CreateRide";
import RideDetails from "./pages/RideDetails";
import EditRide from "./pages/EditRide";
import SharedRideDetails from "./pages/SharedRideDetails";
import MyRides from "./pages/MyRides";
import Profile from "./pages/Profile";
import ChangePassword from "./pages/ChangePassword";
import CarbonDashboard from "./pages/CarbonDashboard";
import Onboarding from "./pages/Onboarding";
import RateAndPay from "./pages/RateAndPay";
import EarningHistory from "./pages/EarningHistory";
import UpdateVehicle from "./pages/UpdateVehicle";
import UpdatePayment from "./pages/UpdatePayment";

// ADMIN
import AdminLayout from "./layouts/AdminLayout";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageUsers from "./pages/admin/ManageUsers.jsx";
import ManageRides from "./pages/admin/ManageRides";

// PROTECTED ROUTES
import ProtectedRoute from "./components/ProtectedRoute";
import AdminProtectedRoute from "./components/AdminProtectedRoute";
import WebSocketProvider from "./components/WebSocketProvider";
import AuthInitializer from "./components/AuthInitializer";
import ErrorBoundary from "./components/ErrorBoundary";

import { ToastContainer } from "react-toastify";
import HomePage from "./pages/HomePage.jsx";
import AllAvailableRides from "./pages/AllAvailableRides.jsx";

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthInitializer>
          <WebSocketProvider>
            <ToastContainer position="top-center" theme="dark" />

      <Routes>
        {/* PUBLIC */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* ADMIN LOGIN */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* ADMIN PROTECTED */}
        <Route
          path="/admin"
          element={
            <AdminProtectedRoute>
              <AdminLayout />
            </AdminProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="rides" element={<ManageRides />} />
        </Route>

        {/* STUDENT PROTECTED DASHBOARD */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardHome />} />

          <Route path="dashboard" element={<DashboardHome />} />
          <Route path="request-ride" element={<SearchRide />} />
          <Route path="create-ride" element={<CreateRide />} />
          <Route path="ride/:id" element={<RideDetails />} />
          <Route path="edit-ride/:id" element={<EditRide />} />
          <Route path="ride-history" element={<MyRides />} />
          <Route path="ride/shared/:id" element={<SharedRideDetails />} />
          <Route path="all-rides" element={<AllAvailableRides />} />

          {/* PROFILE */}
          <Route path="profile" element={<Profile />} />
          <Route path="change-password" element={<ChangePassword />} />
          <Route path="carbon" element={<CarbonDashboard />} />
          <Route path="onboarding" element={<Onboarding />} />
          <Route path="rate-and-pay/:id" element={<RateAndPay />} />
          <Route path="earning-history" element={<EarningHistory />} />
          <Route path="update-vehicle" element={<UpdateVehicle />} />
          <Route path="update-payment" element={<UpdatePayment />} />
        </Route>
      </Routes>
          </WebSocketProvider>
        </AuthInitializer>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
