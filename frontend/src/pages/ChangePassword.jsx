import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { changePassword } from "../api/authAPI";
import { toast } from "react-toastify";
import { ArrowLeft, Eye, EyeOff, CheckCircle, XCircle, Loader2 } from "lucide-react";

const pwStrength = (pw) => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
};

const PwField = ({ label, value, onChange, show, onToggle, placeholder }) => (
  <div className="mb-4">
    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wide block mb-1.5">{label}</label>
    <div className="relative">
      <input type={show ? "text" : "password"} placeholder={placeholder} value={value}
        onChange={onChange} className="uber-input pr-12" />
      <button type="button" onClick={onToggle}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition-colors">
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  </div>
);

export default function ChangePassword() {
  const navigate = useNavigate();
  const [form, setForm]     = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [show, setShow]     = useState({ cur: false, new: false, con: false });
  const [loading, setLoading] = useState(false);

  const strength = pwStrength(form.newPassword);
  const match    = form.confirmPassword && form.newPassword === form.confirmPassword;
  const noMatch  = form.confirmPassword && form.newPassword !== form.confirmPassword;

  const valid = form.currentPassword && form.newPassword && match && strength >= 2;

  const submit = async () => {
    if (!valid) return;
    setLoading(true);
    try {
      await changePassword(form);
      toast.success("Password updated!");
      setTimeout(() => navigate("/app/profile"), 1200);
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to update password");
    } finally { setLoading(false); }
  };

  const strengthColors = ["bg-gray-200", "bg-red-400", "bg-yellow-400", "bg-blue-400", "bg-green-500"];
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">Change password</h1>
      </div>

      <div className="flex-1 px-6 py-6 max-w-sm mx-auto w-full">
        <PwField label="Current password" value={form.currentPassword}
          onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
          show={show.cur} onToggle={() => setShow({ ...show, cur: !show.cur })}
          placeholder="Enter current password" />

        <PwField label="New password" value={form.newPassword}
          onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          show={show.new} onToggle={() => setShow({ ...show, new: !show.new })}
          placeholder="Create new password" />

        {/* Strength bar */}
        {form.newPassword && (
          <div className="mb-4 -mt-2">
            <div className="flex gap-1 mb-1">
              {[1,2,3,4].map((i) => (
                <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= strength ? strengthColors[strength] : "bg-gray-200"}`} />
              ))}
            </div>
            <p className="text-xs text-gray-400">{strengthLabels[strength]}</p>
          </div>
        )}

        <PwField label="Confirm new password" value={form.confirmPassword}
          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          show={show.con} onToggle={() => setShow({ ...show, con: !show.con })}
          placeholder="Repeat new password" />

        {/* Match indicator */}
        {form.confirmPassword && (
          <div className={`flex items-center gap-1.5 text-xs mb-4 -mt-2 ${match ? "text-green-600" : "text-red-500"}`}>
            {match ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
            {match ? "Passwords match" : "Passwords don't match"}
          </div>
        )}

        {/* Requirements */}
        <div className="bg-[#F6F6F6] rounded-2xl p-4 mb-6 space-y-2">
          {[
            { label: "At least 8 characters",    met: form.newPassword.length >= 8 },
            { label: "One uppercase letter",      met: /[A-Z]/.test(form.newPassword) },
            { label: "One number",                met: /[0-9]/.test(form.newPassword) },
            { label: "One special character",     met: /[^A-Za-z0-9]/.test(form.newPassword) },
          ].map((r) => (
            <div key={r.label} className="flex items-center gap-2 text-xs">
              {r.met
                ? <CheckCircle className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                : <div className="w-3.5 h-3.5 rounded-full border border-gray-300 flex-shrink-0" />}
              <span className={r.met ? "text-green-700" : "text-gray-400"}>{r.label}</span>
            </div>
          ))}
        </div>

        <button onClick={submit} disabled={loading || !valid}
          className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update password"}
        </button>
      </div>
    </div>
  );
}
