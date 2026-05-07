import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { forgotPassword } from "../api/authAPI";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email,   setEmail]   = useState("");
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);
  const [error,   setError]   = useState("");

  const submit = async () => {
    if (!email) return setError("Enter your email address.");
    setLoading(true); setError("");
    try {
      await forgotPassword({ email });
      setSent(true);
      setTimeout(() => navigate(`/reset-password?email=${encodeURIComponent(email)}`), 1500);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to send OTP");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <div className="px-6 pt-10 pb-2 flex items-center gap-3">
        <button onClick={() => navigate("/login")} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">Forgot password</h1>
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 pb-10 max-w-sm w-full mx-auto">
        <div className="w-14 h-14 bg-black rounded-2xl flex items-center justify-center mb-6">
          <Mail className="w-7 h-7 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-black mb-2">Reset your password</h2>
        <p className="text-sm text-gray-500 mb-8">
          Enter your institutional email and we'll send you a 6-digit OTP.
        </p>

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>
        )}
        {sent && (
          <div className="mb-4 px-4 py-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700">
            OTP sent! Redirecting…
          </div>
        )}

        <input type="email" placeholder="Your email address" value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          className="uber-input mb-4" />

        <button onClick={submit} disabled={loading || !email}
          className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60">
          {loading
            ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <>Send OTP <ArrowRight className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  );
}
