import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Car, Search, List, ArrowRight, Sparkles,
  Users, Leaf, Calendar, Settings,
} from "lucide-react";
import { getMyRides } from "../api/rideAPI";
import { getMyBookings } from "../api/bookingAPI";
import { getOnboardingStatus } from "../api/onboardingAPI";
import LockedFeature from "../components/LockedFeature";

// Derive the lock reason from onboarding status
const getLockReason = (steps) => {
  if (!steps) return "pending";
  if (steps.verificationStatus === "rejected") return "rejected";
  if (steps.verificationStatus === "pending")  return "pending";
  if (!steps.paymentProfileComplete)           return "no_payment";
  return null;
};

const getCreateRideLockReason = (steps) => {
  const base = getLockReason(steps);
  if (base) return base;
  if (!steps.vehicleDocsComplete) return "no_vehicle";
  return null;
};

const DashboardHome = () => {
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);

  const [stats, setStats]       = useState({ created: 0, booked: 0, co2: 0 });
  const [onboarding, setOnboarding] = useState(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [r1, r2, ob] = await Promise.all([
          getMyRides(),
          getMyBookings(),
          getOnboardingStatus(),
        ]);

        const createdRides = r1.data.rides;
        const bookedRides  = r2.data.bookings;
        const co2 = createdRides
          .filter((r) => r.status === "completed")
          .reduce((s, r) => s + (r.estimatedCo2SavedKg || 0), 0);

        setStats({ created: createdRides.length, booked: bookedRides.length, co2: co2.toFixed(1) });
        setOnboarding(ob.data);
      } catch (e) {
        console.error(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <p className="text-center mt-10 text-gray-700">Loading dashboard...</p>;
  }

  const steps = onboarding?.steps;
  const canBook   = onboarding?.canBookRide;
  const canCreate = onboarding?.canCreateRide;

  const bookLockReason   = getLockReason(steps);
  const createLockReason = getCreateRideLockReason(steps);

  const statsList = [
    { label: "Rides Created", value: stats.created, icon: Car,   color: "text-blue-500" },
    { label: "Rides Booked",  value: stats.booked,  icon: Users, color: "text-green-500" },
    { label: "CO₂ Saved",     value: `${stats.co2} kg`, icon: Leaf, color: "text-emerald-500" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 p-6">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">
              Welcome back, {user?.name?.first || "Student"} 👋
            </h1>
            <p className="text-gray-500 text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white/80 px-4 py-2 rounded-full shadow-sm border">
            <Sparkles className="w-5 h-5 text-yellow-500" />
            <span className="text-sm font-medium text-gray-700">Eco Hero</span>
          </div>
        </div>

        {/* Onboarding banner — shown until fully complete */}
        {!canCreate && (
          <div className="mb-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl p-5 flex items-center justify-between shadow-lg">
            <div>
              <p className="font-bold text-lg">Complete your account setup</p>
              <p className="text-blue-100 text-sm mt-0.5">
                {!steps?.studentIdUploaded
                  ? "Upload your Student ID to get started"
                  : steps?.verificationStatus === "pending"
                  ? "Your ID is under review — hang tight!"
                  : steps?.verificationStatus === "rejected"
                  ? "ID rejected — re-upload from Account Setup"
                  : !steps?.paymentProfileComplete
                  ? "Set up your payment profile to book rides"
                  : "Add vehicle details to unlock ride creation"}
              </p>
            </div>
            <button
              onClick={() => navigate("/app/onboarding")}
              className="bg-white text-blue-700 font-semibold px-5 py-2 rounded-xl text-sm hover:bg-blue-50 transition flex items-center gap-2 flex-shrink-0"
            >
              <Settings className="w-4 h-4" /> Setup
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {statsList.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="bg-white/80 rounded-2xl p-6 shadow-sm border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                    <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl bg-white shadow-sm ${stat.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">

          {/* Create Ride */}
          <LockedFeature locked={!canCreate} reason={createLockReason}>
            <Link
              to="/app/create-ride"
              className="group relative bg-gradient-to-br from-blue-600 to-blue-700 text-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden block"
            >
              <div className="absolute top-4 right-4 opacity-10"><Car className="w-16 h-16" /></div>
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-white/20 rounded-lg"><Car className="w-6 h-6" /></div>
                  <h2 className="text-xl font-semibold">Create Ride</h2>
                </div>
                <p className="text-blue-100 mb-6">Offer your ride and reduce CO₂ emissions.</p>
                <div className="flex items-center text-blue-200 group-hover:text-white transition-colors">
                  <span className="font-medium">Get Started</span>
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          </LockedFeature>

          {/* Search / Book Ride */}
          <LockedFeature locked={!canBook} reason={bookLockReason}>
            <Link
              to="/app/request-ride"
              className="group relative bg-gradient-to-br from-green-600 to-emerald-700 text-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden block"
            >
              <div className="absolute top-4 right-4 opacity-10"><Search className="w-16 h-16" /></div>
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-white/20 rounded-lg"><Search className="w-6 h-6" /></div>
                  <h2 className="text-xl font-semibold">Search Ride</h2>
                </div>
                <p className="text-emerald-100 mb-6">Find the perfect ride for your route.</p>
                <div className="flex items-center text-emerald-200 group-hover:text-white transition-colors">
                  <span className="font-medium">Find Rides</span>
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          </LockedFeature>

          {/* My Rides — always accessible */}
          <Link
            to="/app/ride-history"
            className="group relative bg-gradient-to-br from-gray-800 to-gray-900 text-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 overflow-hidden block"
          >
            <div className="absolute top-4 right-4 opacity-10"><List className="w-16 h-16" /></div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-white/20 rounded-lg"><List className="w-6 h-6" /></div>
                <h2 className="text-xl font-semibold">My Rides</h2>
              </div>
              <p className="text-gray-300 mb-6">Manage your rides and bookings.</p>
              <div className="flex items-center text-gray-400 group-hover:text-white transition-colors">
                <span className="font-medium">View All</span>
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
