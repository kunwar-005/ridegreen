import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { resetPassword } from "../api/authAPI";
import { ArrowLeft, ArrowRight, Lock, Eye, EyeOff } from "lucide-react";

export default function ResetPassword() {
  const navigate = useNavigate();
  const email    = new URLSearchParams(window.location.search).get("email") || "";

  const [otp,      setOtp]      = useState("");
  const [newPw,    setNewPw]    = useState("");
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  const submit = async () => {
    if (!otp || !newPw) return setError("Fill in all fields.");
    setLoading(true); setError("");
    try {
      await resetPassword({ email, otp, newPassword: newPw });
      navigate("/login");
    } catch (e) {
      setError(e.response?.data?.message || "Invalid or expired OTP");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <div className="px-6 pt-10 pb-2 flex items-center gap-3">
        <button onClick={() => navigate("/forgot-password")} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">Reset password</h1>
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 pb-10 max-w-sm w-full mx-auto">
        <div className="w-14 h-14 bg-black rounded-2xl flex items-center justify-center mb-6">
          <Lock className="w-7 h-7 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-black mb-2">New password</h2>
        <p className="text-sm text-gray-500 mb-8">
          Enter the OTP sent to <strong>{email}</strong> and choose a new password.
        </p>

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>
        )}

        <input type="text" placeholder="6-digit OTP" value={otp}
          onChange={(e) => setOtp(e.target.value)}
          className="uber-input mb-3 tracking-widest text-center text-lg font-bold" maxLength={6} />

        <div className="relative mb-6">
          <input type={showPw ? "text" : "password"} placeholder="New password" value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="uber-input pr-12" />
          <button type="button" onClick={() => setShowPw(!showPw)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition-colors">
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <button onClick={submit} disabled={loading || !otp || !newPw}
          className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60">
          {loading
            ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <>Reset password <ArrowRight className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  );
}
