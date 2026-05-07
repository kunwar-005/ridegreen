/**
 * Login.jsx — Uber-style: white bg, bold black text, minimal chrome.
 */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { login } from "../store/thunks/authThunks";
import { resendVerificationEmail } from "../api/authAPI";
import { Eye, EyeOff, ArrowRight, RefreshCw, CheckCircle, ArrowLeft } from "lucide-react";

const Login = () => {
  const navigate  = useNavigate();
  const dispatch  = useAppDispatch();
  const { isAuthenticated } = useAppSelector((s) => s.auth);

  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  // Resend verification state
  const [showResend, setShowResend]   = useState(false);
  const [resending, setResending]     = useState(false);
  const [resendDone, setResendDone]   = useState(false);
  const [countdown, setCountdown]     = useState(0);

  useEffect(() => {
    if (isAuthenticated) navigate("/app", { replace: true });
  }, [isAuthenticated, navigate]);

  // Countdown timer for resend cooldown
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleLogin = async () => {
    if (!email || !password) return setError("Please fill in all fields.");
    setLoading(true);
    setError("");
    setShowResend(false);
    setResendDone(false);
    try {
      await dispatch(login({ email, password })).unwrap();
      navigate("/app");
    } catch (err) {
      const msg = typeof err === "string" ? err : "Login failed. Check your credentials.";
      setError(msg);
      // Show resend button if the error is about email verification
      if (msg.toLowerCase().includes("verify your email") || msg.toLowerCase().includes("verification")) {
        setShowResend(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim() || countdown > 0) return;
    setResending(true);
    try {
      await resendVerificationEmail({ email: email.trim() });
    } catch { /* silently succeed — don't reveal if email exists */ }
    finally {
      setResending(false);
      setResendDone(true);
      setCountdown(60);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col font-body relative overflow-hidden">
      {/* Decorative background blur */}
      <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] bg-primary/20 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-emerald-900/10 blur-[120px] rounded-full pointer-events-none"></div>

      {/* Top navigation */}
      <div className="px-6 py-8 absolute top-0 w-full flex items-center justify-between z-10 max-w-4xl mx-auto left-0 right-0">
        <button onClick={() => navigate("/")} className="flex items-center gap-2 p-2 -ml-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface rounded-full transition-colors z-20">
          <ArrowLeft className="w-5 h-5" />
          <span className="hidden sm:inline">Home</span>
        </button>
        <div className="text-2xl font-black tracking-tighter text-emerald-800 cursor-pointer absolute left-0 right-0 text-center" onClick={() => navigate("/")}>RideGreen</div>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center px-4 md:px-6 w-full z-10 relative">
        <div className="w-full max-w-md bg-white/60 backdrop-blur-3xl border border-white/40 p-8 sm:p-10 rounded-[2.5rem] shadow-2xl shadow-primary/5">
          <h2 className="text-3xl font-extrabold text-on-surface mb-2 font-headline tracking-tight">Sign in</h2>
          <p className="text-on-surface-variant text-sm mb-8 leading-relaxed">Enter your institutional email to continue</p>

          {/* Error */}
          {error && (
            <div className="mb-4 px-4 py-3 bg-red-50/80 border border-red-200 rounded-2xl text-sm text-red-700 fade-in">
              {error}
            </div>
          )}

          {/* Resend verification inline block */}
          {showResend && (
            <div className="mb-6 p-5 bg-amber-50/80 border border-amber-200 rounded-2xl fade-in">
              {resendDone ? (
                <div className="flex items-center gap-2 text-sm text-emerald-700 font-medium">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  Verification email sent — check your inbox.
                </div>
              ) : (
                <p className="text-sm text-amber-800 mb-3 font-medium">
                  Haven't verified your email yet?
                </p>
              )}
              <button
                onClick={handleResend}
                disabled={resending || countdown > 0}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-600 text-white text-sm font-bold disabled:opacity-50 transition-opacity shadow-sm hover:bg-amber-700"
              >
                {resending ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : countdown > 0 ? (
                  `Resend in ${countdown}s`
                ) : (
                  <><RefreshCw className="w-4 h-4" /> Resend verification email</>
                )}
              </button>
            </div>
          )}

          {/* Email */}
          <div className="mb-4">
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              className="w-full bg-surface-container-low/50 text-on-surface font-body text-sm px-5 py-4 rounded-2xl border border-outline-variant/30 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder-on-surface-variant/60 transition-all"
              autoComplete="email"
            />
          </div>

          {/* Password */}
          <div className="mb-6 relative">
            <input
              type={showPw ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              className="w-full bg-surface-container-low/50 text-on-surface font-body text-sm px-5 py-4 rounded-2xl border border-outline-variant/30 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 placeholder-on-surface-variant/60 transition-all pr-12"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-primary transition-colors"
            >
              {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {/* CTA */}
          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-primary text-on-primary font-bold font-headline text-base py-4 rounded-full hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <>Continue <ArrowRight className="w-5 h-5" /></>
            )}
          </button>

          {/* Forgot */}
          <button
            onClick={() => navigate("/forgot-password")}
            className="mt-6 text-sm text-on-surface-variant hover:text-primary font-medium transition-colors text-center w-full"
          >
            Forgot password?
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4 my-8">
            <div className="flex-1 h-px bg-outline-variant/30" />
            <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-outline-variant/30" />
          </div>

          {/* Register */}
          <button
            onClick={() => navigate("/register")}
            className="w-full bg-surface text-on-surface font-bold font-headline text-base py-4 rounded-full border border-outline-variant/50 hover:bg-surface-container-low active:scale-95 transition-all text-center"
          >
            Create account
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
