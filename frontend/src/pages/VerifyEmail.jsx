/**
 * VerifyEmail.jsx
 * Phase 1 barrier: white screen, bold black text, Uber aesthetic.
 * - If ?token= present → auto-verify and redirect
 * - Otherwise → "check your email" holding screen with resend + countdown
 */
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { verifyEmail, resendVerificationEmail } from "../api/authAPI";
import { Mail, CheckCircle, XCircle, ArrowRight, RefreshCw } from "lucide-react";

const RESEND_COOLDOWN = 60; // seconds

const VerifyEmail = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  // Auto-verify state
  const [verifying, setVerifying] = useState(!!token);
  const [verified,  setVerified]  = useState(false);
  const [verifyErr, setVerifyErr] = useState("");

  // Resend state
  const [email,     setEmail]     = useState("");
  const [resending, setResending] = useState(false);
  const [resendOk,  setResendOk]  = useState(false);
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef(null);

  // ── auto-verify on mount if token present ────────────────────────────────
  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        await verifyEmail({ token });
        setVerified(true);
        setTimeout(() => navigate("/login"), 2500);
      } catch (err) {
        setVerifyErr(err.response?.data?.message || "Verification failed or link expired.");
      } finally {
        setVerifying(false);
      }
    })();
  }, [token]);

  // ── countdown timer ───────────────────────────────────────────────────────
  const startCountdown = () => {
    setCountdown(RESEND_COOLDOWN);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { clearInterval(timerRef.current); return 0; }
        return c - 1;
      });
    }, 1000);
  };
  useEffect(() => () => clearInterval(timerRef.current), []);

  const handleResend = async () => {
    if (!email.trim()) return;
    setResending(true);
    setResendOk(false);
    try {
      await resendVerificationEmail({ email: email.trim() });
      setResendOk(true);
      startCountdown();
    } catch {
      // silently fail — don't reveal if email exists
      setResendOk(true);
      startCountdown();
    } finally {
      setResending(false);
    }
  };

  // ── loading state ─────────────────────────────────────────────────────────
  if (verifying) {
    return (
      <div className="verify-screen">
        <span className="w-10 h-10 border-4 border-black border-t-transparent rounded-full animate-spin mb-6" />
        <h2 className="text-xl font-bold text-black">Verifying your email…</h2>
        <p className="text-gray-500 text-sm mt-2">Just a moment</p>
      </div>
    );
  }

  // ── success state ─────────────────────────────────────────────────────────
  if (verified) {
    return (
      <div className="verify-screen fade-in">
        <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mb-6">
          <CheckCircle className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-black mb-2">Email verified!</h2>
        <p className="text-gray-500 text-sm mb-8">Redirecting you to sign in…</p>
        <button onClick={() => navigate("/login")} className="uber-btn max-w-xs w-full flex items-center justify-center gap-2">
          Sign in <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // ── error state (bad/expired token) ──────────────────────────────────────
  if (verifyErr) {
    return (
      <div className="verify-screen fade-in">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
          <XCircle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-black mb-2">Link expired</h2>
        <p className="text-gray-500 text-sm mb-8 text-center max-w-xs">{verifyErr}</p>
        <button onClick={() => navigate("/verify-email")} className="uber-btn max-w-xs w-full">
          Request new link
        </button>
      </div>
    );
  }

  // ── default: "check your inbox" holding screen ────────────────────────────
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top */}
      <div className="px-6 pt-12 pb-2">
        <h1 className="text-3xl font-black tracking-tight text-black">CampusRide</h1>
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 pb-10 max-w-sm w-full mx-auto">
        {/* Icon */}
        <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mb-6">
          <Mail className="w-8 h-8 text-white" />
        </div>

        <h2 className="text-2xl font-bold text-black mb-2">Verify your email</h2>
        <p className="text-gray-500 text-sm mb-8 leading-relaxed">
          We sent a verification link to your email. Click it to unlock your account.
          <br /><br />
          Didn't receive it? Enter your email below to resend.
        </p>

        {/* Resend form */}
        {!resendOk ? (
          <>
            <input
              type="email"
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleResend()}
              className="uber-input mb-3"
            />
            <button
              onClick={handleResend}
              disabled={resending || !email.trim() || countdown > 0}
              className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {resending ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <><RefreshCw className="w-4 h-4" /> Resend verification email</>
              )}
            </button>
          </>
        ) : (
          <div className="fade-in">
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl mb-4">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <p className="text-sm text-gray-700">Verification email sent! Check your inbox.</p>
            </div>
            <button
              onClick={handleResend}
              disabled={countdown > 0}
              className="uber-btn-outline flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {countdown > 0 ? `Resend in ${countdown}s` : <><RefreshCw className="w-4 h-4" /> Resend again</>}
            </button>
          </div>
        )}

        <button
          onClick={() => navigate("/login")}
          className="mt-6 text-sm text-gray-500 hover:text-black transition-colors text-center"
        >
          Back to sign in
        </button>
      </div>
    </div>
  );
};

export default VerifyEmail;
