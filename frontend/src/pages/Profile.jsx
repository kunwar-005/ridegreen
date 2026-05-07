/**
 * Profile.jsx — Uber-style profile screen.
 * Avatar initial, stats row, editable fields, eco impact.
 */
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getUserProfile, updateUserProfile, uploadAvatar } from "../api/authAPI";
import { getMyRides } from "../api/rideAPI";
import { getOnboardingStatus } from "../api/onboardingAPI";
import { useDispatch } from "react-redux";
import { updateUser } from "../store/slices/authSlice";
import { toast } from "react-toastify";
import RatingDisplay from "../components/RatingDisplay";
import {
  ArrowLeft, User, Mail, Phone, Shield, Lock, Leaf,
  CheckCircle, Edit3, Save, Loader2, Settings,
  IndianRupee, Car, TrendingUp, CreditCard, Camera,
} from "lucide-react";

const Row = ({ icon: Icon, label, value, edit, onChange, disabled }) => (
  <div className="flex items-center gap-4 py-4 border-b last:border-0">
    <div className="w-9 h-9 bg-[#F6F6F6] rounded-xl flex items-center justify-center flex-shrink-0">
      <Icon className="w-4 h-4 text-gray-500" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
      {edit
        ? <input value={value} onChange={onChange}
            className="w-full text-sm font-medium text-black bg-transparent outline-none border-b border-black pb-0.5 mt-0.5" />
        : <p className="text-sm font-medium text-black truncate">{value || "—"}</p>}
    </div>
  </div>
);

export default function Profile() {
  const navigate  = useNavigate();
  const dispatch  = useDispatch();
  const avatarInputRef = useRef(null);
  const [user, setUser]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [editing, setEditing]     = useState(false);
  const [saving, setSaving]       = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [onboarding, setOnboarding] = useState(null);
  const [form, setForm]           = useState({ first: "", last: "", email: "", phone: "" });

  const load = async () => {
    try {
      const [uRes, rRes, obRes] = await Promise.all([
        getUserProfile(),
        getMyRides(),
        getOnboardingStatus(),
      ]);
      const u = uRes.data.user;
      const co2 = rRes.data.rides.filter((r) => r.status === "completed")
        .reduce((s, r) => s + (r.estimatedCo2SavedKg || 0), 0);
      const completedRides = rRes.data.rides.filter((r) => r.status === "completed").length;
      setUser({ ...u, co2SavedKg: co2, completedRides });
      setOnboarding(obRes.data);
      setForm({ first: u.name.first, last: u.name.last || "", email: u.email, phone: u.phone || "" });
    } catch { toast.error("Failed to load profile"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    try {
      await updateUserProfile({ name: { first: form.first, last: form.last }, email: form.email, phone: form.phone });
      toast.success("Profile updated");
      setEditing(false);
      load();
    } catch (e) { toast.error(e.message || "Failed"); }
    finally { setSaving(false); }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarUploading(true);
    try {
      const res = await uploadAvatar(file);
      dispatch(updateUser({ avatarUrl: res.data.avatarUrl }));
      setUser((u) => ({ ...u, avatarUrl: res.data.avatarUrl }));
      toast.success("Avatar updated");
    } catch { toast.error("Failed to upload avatar"); }
    finally { setAvatarUploading(false); }
  };

  if (loading) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-black" />
    </div>
  );

  const co2 = user?.co2SavedKg || 0;
  const trees = Math.floor(co2 / 21);

  const steps = onboarding?.steps;
  const isOnboardingComplete =
    steps?.verificationStatus === "verified" &&
    steps?.paymentProfileComplete &&
    steps?.vehicleDocsComplete;

  const quickLinks = [
    { icon: Lock,          label: "Change password",    path: "/app/change-password",   always: true },
    { icon: Settings,      label: "Account setup",      path: "/app/onboarding",        always: !isOnboardingComplete },
    { icon: TrendingUp,    label: "Earning history",    path: "/app/earning-history",   always: true },
    { icon: CreditCard,    label: "Payment details",    path: "/app/update-payment",    always: true },
    { icon: Car,           label: "Vehicle details",    path: "/app/update-vehicle",    always: steps?.vehicleDocsComplete },
    { icon: Leaf,          label: "Carbon dashboard",   path: "/app/carbon",            always: true },
  ].filter((l) => l.always);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">Profile</h1>
        <button onClick={() => editing ? save() : setEditing(true)}
          disabled={saving}
          className="flex items-center gap-1.5 text-sm font-semibold text-black hover:opacity-70 transition-opacity">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editing ? <><Save className="w-4 h-4" /> Save</> : <><Edit3 className="w-4 h-4" /> Edit</>}
        </button>
      </div>

      <div className="flex-1 max-w-lg mx-auto w-full px-4 py-6 space-y-6">

        {/* Avatar + name */}
        <div className="flex flex-col items-center gap-3 py-4">
          <div className="relative">
            <button
              onClick={() => avatarInputRef.current?.click()}
              className="w-20 h-20 rounded-full overflow-hidden bg-black flex items-center justify-center shadow-md active:scale-95 transition-transform"
            >
              {avatarUploading ? (
                <Loader2 className="w-7 h-7 text-white animate-spin" />
              ) : user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-white text-3xl font-black">
                  {form.first?.[0]?.toUpperCase() || "U"}
                </span>
              )}
            </button>
            {/* Camera badge */}
            <button
              onClick={() => avatarInputRef.current?.click()}
              className="absolute bottom-0 right-0 w-6 h-6 bg-white border-2 border-white rounded-full flex items-center justify-center shadow-md"
            >
              <Camera className="w-3 h-3 text-black" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold text-black">{form.first} {form.last}</h2>
            <p className="text-sm text-gray-400">{form.email}</p>
          </div>

          {/* Verification badge */}
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold
            ${user?.isVerified ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
            {user?.isVerified ? <CheckCircle className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
            {user?.isVerified ? "Verified student" : "Pending verification"}
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Rides",     value: user?.completedRides || 0 },
            { label: "CO₂ saved", value: `${co2.toFixed(1)}kg` },
            { label: "Rating",    value: user?.totalRatings > 0 ? `${user.averageRating.toFixed(1)}★` : "—" },
          ].map((s) => (
            <div key={s.label} className="bg-[#F6F6F6] rounded-2xl p-4 text-center">
              <p className="font-black text-black text-lg">{s.value}</p>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Editable fields */}
        <div className="bg-white border rounded-2xl px-4">
          <Row icon={User}  label="First name" value={form.first} edit={editing} onChange={(e) => setForm({ ...form, first: e.target.value })} />
          <Row icon={User}  label="Last name"  value={form.last}  edit={editing} onChange={(e) => setForm({ ...form, last: e.target.value })} />
          <Row icon={Mail}  label="Email"      value={form.email} edit={editing} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Row icon={Phone} label="Phone"      value={form.phone} edit={editing} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>

        {/* Quick links */}
        <div className="bg-white border rounded-2xl overflow-hidden">
          {quickLinks.map((item) => (
            <button key={item.path} onClick={() => navigate(item.path)}
              className="w-full flex items-center gap-4 px-4 py-4 border-b last:border-0 hover:bg-gray-50 transition-colors text-left">
              <div className="w-9 h-9 bg-[#F6F6F6] rounded-xl flex items-center justify-center flex-shrink-0">
                <item.icon className="w-4 h-4 text-gray-500" />
              </div>
              <span className="text-sm font-medium text-black flex-1">{item.label}</span>
              <span className="text-gray-300">›</span>
            </button>
          ))}
        </div>

        {/* Eco impact */}
        {co2 > 0 && (
          <div className="bg-black rounded-2xl p-5 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Leaf className="w-5 h-5 text-green-400" />
              <p className="font-bold">Your eco impact</p>
            </div>
            <p className="text-3xl font-black">{co2.toFixed(1)} <span className="text-lg font-normal text-gray-400">kg CO₂ saved</span></p>
            {trees > 0 && <p className="text-sm text-gray-400 mt-1">≈ {trees} tree{trees !== 1 ? "s" : ""} planted</p>}
          </div>
        )}

        {/* Ratings */}
        {user?.totalRatings > 0 && (
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Reviews</p>
            <RatingDisplay userId={user._id || user.id} showAll />
          </div>
        )}
      </div>
    </div>
  );
}
