/**
 * MapDashboard.jsx — The Uber-style map-first home screen.
 *
 * Layout:
 *   • Full-screen Leaflet map (GNDEC corridor)
 *   • Top bar: wordmark + profile avatar
 *   • Bottom sheet: "Where to?" search + Ride / Drive CTAs
 *   • If not verified → locked overlay on Ride/Drive buttons
 *   • If pending admin → "Verification in Progress" sheet
 */
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Search, Car, Users, ChevronUp, ChevronDown,
  Shield, Clock, Leaf, Settings, LogOut, User, TrendingUp,
} from "lucide-react";
import { getOnboardingStatus } from "../api/onboardingAPI";
import { logout as logoutAction } from "../store/slices/authSlice";
import { useDispatch } from "react-redux";

/* ── Leaflet icon fix ──────────────────────────────────────────────────────── */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:       "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:     "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

/* ── GNDEC corridor data ───────────────────────────────────────────────────── */
const STOPS = [
  { name: "Govindgarh",      coords: [30.5012, 76.5200] },
  { name: "Chawapail",       coords: [30.5580, 76.6100] },
  { name: "Samrala",         coords: [30.8400, 76.1900] },
  { name: "Fatehgarh Sahib", coords: [30.6480, 76.3900] },
  { name: "Khanna",          coords: [30.7050, 76.2200] },
  { name: "Sahnewal",        coords: [30.8600, 75.9500] },
  { name: "Ludhiana",        coords: [30.9010, 75.8573] },
  { name: "Jalandhar",       coords: [31.3260, 75.5762] },
];
const CORRIDOR = STOPS.map((s) => s.coords);
const MAP_CENTER = [30.75, 76.10];

const dotIcon = (color) => L.divIcon({
  className: "",
  html: `<div style="background:${color};width:10px;height:10px;border-radius:50%;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
  iconSize: [10, 10], iconAnchor: [5, 5],
});

/* ── Locked button ─────────────────────────────────────────────────────────── */
const LockedBtn = ({ icon: Icon, label, sublabel, reason, onClick, locked }) => {
  const [tip, setTip] = useState(false);
  return (
    <div className="relative flex-1">
      <button
        onClick={locked ? () => setTip(!tip) : onClick}
        className={`w-full flex flex-col items-center gap-1.5 py-4 rounded-2xl border-2 transition-all
          ${locked
            ? "border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed"
            : "border-black bg-black text-white active:scale-95"}`}
      >
        <Icon className={`w-6 h-6 ${locked ? "text-gray-400" : "text-white"}`} />
        <span className={`font-bold text-sm ${locked ? "text-gray-500" : "text-white"}`}>{label}</span>
        {locked && <span className="text-[10px] text-gray-400">🔒 {sublabel}</span>}
      </button>
      {tip && locked && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-white border rounded-xl p-3 shadow-xl text-xs text-gray-700 z-50">
          {reason}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-white" />
        </div>
      )}
    </div>
  );
};

/* ── Main ──────────────────────────────────────────────────────────────────── */
const MapDashboard = () => {
  const navigate  = useNavigate();
  const dispatch  = useDispatch();
  const { user }  = useSelector((s) => s.auth);

  const [onboarding, setOnboarding] = useState(null);
  const [sheetOpen, setSheetOpen]   = useState(true);
  const [menuOpen, setMenuOpen]     = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    getOnboardingStatus().then((r) => setOnboarding(r.data)).catch(() => {});
  }, []);

  // Close menu on outside click
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const steps      = onboarding?.steps;
  const canBook    = onboarding?.canBookRide;
  const canCreate  = onboarding?.canCreateRide;
  const isPending  = steps?.verificationStatus === "pending";
  const isRejected = steps?.verificationStatus === "rejected";

  const bookReason = !steps?.studentIdUploaded
    ? "Upload your Student ID first"
    : isPending ? "Awaiting admin approval"
    : isRejected ? "ID rejected — re-upload"
    : !steps?.paymentProfileComplete ? "Set up payment profile"
    : null;

  const driveReason = bookReason || (!steps?.vehicleDocsComplete ? "Add vehicle & driving license" : null);

  const handleLogout = () => {
    dispatch(logoutAction());
    navigate("/login");
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gray-100">

      {/* ── Full-screen map ─────────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0">
        <MapContainer
          center={MAP_CENTER}
          zoom={9}
          style={{ height: "100%", width: "100%" }}
          zoomControl={false}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {/* Corridor polyline */}
          <Polyline positions={CORRIDOR} color="#000" weight={3} opacity={0.25} dashArray="6 4" />
          {/* Stop markers */}
          {STOPS.map((s) => (
            <Marker key={s.name} position={s.coords} icon={dotIcon("#000")}>
              <Popup><span className="font-semibold text-sm">{s.name}</span></Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <div className="absolute top-0 left-0 right-0 z-20 px-4 pt-safe pt-4 flex items-center justify-between">
        {/* Wordmark pill */}
        <div className="bg-white rounded-2xl px-4 py-2 shadow-card flex items-center gap-2">
          <Leaf className="w-4 h-4 text-green-600" />
          <span className="font-black text-black text-sm tracking-tight">CampusRide</span>
        </div>

        {/* Avatar menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="w-10 h-10 bg-black rounded-full overflow-hidden flex items-center justify-center shadow-card"
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="text-white font-bold text-sm">
                {user?.name?.first?.[0]?.toUpperCase() || "U"}
              </span>
            )}
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-12 w-52 bg-white rounded-2xl shadow-xl border z-50 overflow-hidden fade-in">
              <div className="px-4 py-3 border-b">
                <p className="font-bold text-black text-sm">{user?.name?.first} {user?.name?.last}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
              {[
                { icon: User,        label: "Profile",         path: "/app/profile",          show: true },
                { icon: Settings,    label: "Account Setup",   path: "/app/onboarding",       show: !( steps?.verificationStatus === "verified" && steps?.paymentProfileComplete && steps?.vehicleDocsComplete) },
                { icon: TrendingUp,  label: "Earning History", path: "/app/earning-history",  show: true },
                { icon: Leaf,        label: "Carbon Impact",   path: "/app/carbon",           show: true },
                { icon: Clock,       label: "Ride History",    path: "/app/ride-history",     show: true },
              ].filter((item) => item.show).map((item) => (
                <button
                  key={item.path}
                  onClick={() => { navigate(item.path); setMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-sm text-gray-700"
                >
                  <item.icon className="w-4 h-4" /> {item.label}
                </button>
              ))}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-50 text-red-600 text-sm border-t"
              >
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Pending verification banner ─────────────────────────────────────── */}
      {(isPending || isRejected) && (
        <div className="absolute top-20 left-4 right-4 z-20">
          <div className={`rounded-2xl px-4 py-3 flex items-center gap-3 shadow-card
            ${isRejected ? "bg-red-600" : "bg-yellow-500"}`}>
            <Shield className="w-5 h-5 text-white flex-shrink-0" />
            <div className="flex-1">
              <p className="text-white font-bold text-sm">
                {isRejected ? "ID Rejected" : "Verification in Progress"}
              </p>
              <p className="text-white/80 text-xs">
                {isRejected ? "Re-upload your document" : "Admin is reviewing your Student ID"}
              </p>
            </div>
            <button
              onClick={() => navigate("/app/onboarding")}
              className="bg-white/20 text-white text-xs font-semibold px-3 py-1.5 rounded-xl"
            >
              {isRejected ? "Fix" : "View"}
            </button>
          </div>
        </div>
      )}

      {/* ── Bottom sheet ────────────────────────────────────────────────────── */}
      <div className={`bottom-sheet z-30 transition-transform duration-300
        ${sheetOpen ? "translate-y-0" : "translate-y-[calc(100%-72px)]"}`}>

        {/* Handle + toggle */}
        <button
          onClick={() => setSheetOpen(!sheetOpen)}
          className="w-full flex flex-col items-center pt-2 pb-1"
          aria-label="Toggle sheet"
        >
          <div className="bottom-sheet-handle" />
          <div className="flex items-center gap-1 mt-1 text-gray-400">
            {sheetOpen
              ? <ChevronDown className="w-4 h-4" />
              : <ChevronUp className="w-4 h-4" />}
          </div>
        </button>

        <div className="px-5 pb-safe pb-6">
          {/* "Where to?" search bar */}
          <button
            onClick={() => canBook ? navigate("/app/request-ride") : navigate("/app/onboarding")}
            className="w-full flex items-center gap-3 bg-[#F6F6F6] rounded-2xl px-4 py-4 mb-5 text-left"
          >
            <Search className="w-5 h-5 text-gray-500 flex-shrink-0" />
            <span className="text-gray-500 font-medium text-sm">Where to?</span>
          </button>

          {/* Ride / Drive buttons */}
          <div className="flex gap-3">
            <LockedBtn
              icon={Users}
              label="Ride"
              sublabel={bookReason ? "Locked" : ""}
              reason={bookReason}
              locked={!canBook}
              onClick={() => navigate("/app/request-ride")}
            />
            <LockedBtn
              icon={Car}
              label="Drive"
              sublabel={driveReason ? "Locked" : ""}
              reason={driveReason}
              locked={!canCreate}
              onClick={() => navigate("/app/create-ride")}
            />
          </div>

          {/* Quick links */}
          <div className="flex gap-3 mt-4">
            {[
              { label: "My Rides",  path: "/app/ride-history" },
              { label: "All Rides", path: "/app/all-rides" },
              { label: "CO₂ Impact",path: "/app/carbon" },
            ].map((l) => (
              <button
                key={l.path}
                onClick={() => navigate(l.path)}
                className="flex-1 py-2.5 bg-[#F6F6F6] rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-200 transition-colors"
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapDashboard;
