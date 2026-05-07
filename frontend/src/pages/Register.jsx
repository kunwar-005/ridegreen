/**
 * Register.jsx — Uber-style clean registration.
 */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "../store/hooks";
import { registerUser } from "../api/authAPI";
import { Eye, EyeOff, ArrowLeft, ArrowRight, CheckCircle } from "lucide-react";

const pwStrength = (pw) => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
};

const StrengthBar = ({ strength }) => {
  const colors = ["bg-surface-container-high", "bg-red-500", "bg-amber-400", "bg-blue-500", "bg-emerald-500"];
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  return (
    <div className="mt-3">
      <div className="flex gap-1.5 mb-1.5">
        {[1,2,3,4].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i <= strength ? colors[strength] : "bg-outline-variant/30"}`} />
        ))}
      </div>
      {strength > 0 && <p className="text-xs font-semibold text-on-surface-variant mt-2">{labels[strength]}</p>}
    </div>
  );
};

const Register = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAppSelector((s) => s.auth);

  const [form, setForm]     = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");
  const [done, setDone]     = useState(false);

  useEffect(() => {
    if (isAuthenticated) navigate("/app", { replace: true });
  }, [isAuthenticated, navigate]);

  const strength = pwStrength(form.password);
  const valid = form.firstName && form.lastName && form.email && strength >= 2;

  const handleSubmit = async () => {
    if (!valid) return setError("Please fill in all fields with a strong password.");
    setLoading(true);
    setError("");
    try {
      await registerUser(form);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 text-center font-body relative overflow-hidden">
        {/* Decorative background blur */}
        <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] bg-primary/20 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-emerald-900/10 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="w-full max-w-sm bg-white/60 backdrop-blur-3xl border border-white/40 p-8 sm:p-10 rounded-[2.5rem] shadow-2xl shadow-primary/5 relative z-10 flex flex-col items-center">
          <div className="w-20 h-20 bg-primary-container text-on-primary-container rounded-full flex items-center justify-center mb-6 shadow-inner">
            <CheckCircle className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-extrabold text-on-surface mb-3 font-headline tracking-tight">Check your email</h2>
          <p className="text-on-surface-variant text-sm max-w-xs mb-8 leading-relaxed">
            We sent a verification link to <strong className="text-on-surface">{form.email}</strong>. Click it to activate your account.
          </p>
          <button onClick={() => navigate("/verify-email")} className="w-full bg-primary text-on-primary font-bold font-headline text-base py-4 rounded-full hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-primary/20">
            Go to verification
          </button>
          <button onClick={() => navigate("/login")} className="mt-6 text-sm text-on-surface-variant hover:text-primary transition-colors font-medium">
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col font-body relative overflow-hidden">
      {/* Decorative background blur */}
      <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] bg-primary/20 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-emerald-900/10 blur-[120px] rounded-full pointer-events-none"></div>

      {/* Top logo & back */}
      <div className="px-6 py-8 absolute top-0 w-full flex items-center justify-between z-10 max-w-4xl mx-auto left-0 right-0">
        <button onClick={() => navigate("/")} className="flex items-center gap-2 p-2 -ml-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface rounded-full transition-colors z-20">
          <ArrowLeft className="w-5 h-5" />
          <span className="hidden sm:inline">Home</span>
        </button>
        <div className="text-2xl font-black tracking-tighter text-emerald-800 cursor-pointer absolute left-0 right-0 text-center" onClick={() => navigate("/")}>RideGreen</div>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center px-4 md:px-6 w-full z-10 relative mt-12">
        <div className="w-full max-w-md bg-white/60 backdrop-blur-3xl border border-white/40 p-8 sm:p-10 rounded-[2.5rem] shadow-2xl shadow-primary/5">
          <h2 className="text-3xl font-extrabold text-on-surface mb-2 font-headline tracking-tight">Create account</h2>
          <p className="text-on-surface-variant text-sm mb-8 leading-relaxed">Use your institutional email (@gndec.ac.in)</p>

          {error && (
            <div className="mb-4 px-4 py-3 bg-red-50/80 border border-red-200 rounded-2xl text-sm text-red-700 fade-in">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 mb-4">
            <input
              placeholder="First name"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              className="w-full bg-surface-container-low/50 text-on-surface font-body text-sm px-5 py-4 rounded-2xl border border-outline-variant/30 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder-on-surface-variant/60 transition-all"
            />
            <input
              placeholder="Last name"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              className="w-full bg-surface-container-low/50 text-on-surface font-body text-sm px-5 py-4 rounded-2xl border border-outline-variant/30 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder-on-surface-variant/60 transition-all"
            />
          </div>

          <div className="mb-4">
            <input
              type="email"
              placeholder="Institutional email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-surface-container-low/50 text-on-surface font-body text-sm px-5 py-4 rounded-2xl border border-outline-variant/30 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder-on-surface-variant/60 transition-all"
              autoComplete="email"
            />
          </div>

          <div className="mb-4 relative">
            <input
              type={showPw ? "text" : "password"}
              placeholder="Create password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              className="w-full bg-surface-container-low/50 text-on-surface font-body text-sm px-5 py-4 rounded-2xl border border-outline-variant/30 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder-on-surface-variant/60 transition-all pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-primary transition-colors"
            >
              {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {form.password && <StrengthBar strength={strength} />}

          <button
            onClick={handleSubmit}
            disabled={loading || !valid}
            className="w-full mt-8 bg-primary text-on-primary font-bold font-headline text-base py-4 rounded-full hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <>Create account <ArrowRight className="w-5 h-5" /></>
            )}
          </button>

          <p className="text-xs text-on-surface-variant/70 text-center mt-6">
            By continuing, you agree to RideGreen's Terms of Service
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
