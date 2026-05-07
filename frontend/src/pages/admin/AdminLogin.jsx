import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminLogin } from "../../api/adminAPI";
import { Eye, EyeOff, ArrowRight, Shield } from "lucide-react";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const submit = async () => {
    if (!email || !password) return setError("Fill in all fields.");
    setLoading(true); setError("");
    try {
      const res = await adminLogin({ email, password });
      const { token, refreshToken, admin } = res.data;
      localStorage.setItem("adminToken", token);
      localStorage.setItem("adminRefreshToken", refreshToken);
      localStorage.setItem("adminData", JSON.stringify(admin));
      navigate("/admin");
    } catch (e) {
      setError(e.message || "Invalid credentials");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-10">
          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
            <Shield className="w-4 h-4 text-black" />
          </div>
          <span className="text-white font-black text-xl tracking-tight">CampusRide Admin</span>
        </div>

        <h1 className="text-3xl font-black text-white mb-1">Sign in</h1>
        <p className="text-gray-500 text-sm mb-8">Administration panel access</p>

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-900/40 border border-red-700 rounded-xl text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="mb-3">
          <input type="email" placeholder="Admin email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="w-full bg-white/10 border border-white/10 text-white placeholder-gray-500 rounded-xl px-4 py-3.5 text-sm outline-none focus:border-white/30 transition-colors" />
        </div>

        <div className="mb-6 relative">
          <input type={showPw ? "text" : "password"} placeholder="Password" value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="w-full bg-white/10 border border-white/10 text-white placeholder-gray-500 rounded-xl px-4 py-3.5 pr-12 text-sm outline-none focus:border-white/30 transition-colors" />
          <button type="button" onClick={() => setShowPw(!showPw)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors">
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <button onClick={submit} disabled={loading}
          className="w-full bg-white text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 active:scale-95 transition-transform">
          {loading
            ? <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
            : <>Access panel <ArrowRight className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  );
}
