/**
 * UpdatePayment.jsx — Update UPI / cash payment preference.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getOnboardingStatus, updatePaymentProfile } from "../api/onboardingAPI";
import { useDispatch } from "react-redux";
import { updateUser } from "../store/slices/authSlice";
import { toast } from "react-toastify";
import { ArrowLeft, CreditCard, Loader2, Save } from "lucide-react";

export default function UpdatePayment() {
  const navigate  = useNavigate();
  const dispatch  = useDispatch();
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [payMethod, setPayMethod] = useState("cash");
  const [upiId, setUpiId]         = useState("");

  useEffect(() => {
    getOnboardingStatus()
      .then((r) => {
        const s = r.data.steps;
        if (s.paymentMethod) setPayMethod(s.paymentMethod);
        if (s.upiId)         setUpiId(s.upiId);
      })
      .catch(() => toast.error("Failed to load payment details"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (payMethod === "upi" && !upiId.includes("@"))
      return toast.error("Enter a valid UPI ID (e.g. name@upi)");

    setSaving(true);
    try {
      await updatePaymentProfile({ paymentMethod: payMethod, upiId });
      dispatch(updateUser({ isPaymentProfileComplete: true }));
      toast.success("Payment details updated");
      navigate(-1);
    } catch (e) {
      toast.error(e.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-black" />
    </div>
  );

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">Payment Details</h1>
      </div>

      <div className="flex-1 max-w-sm mx-auto w-full px-6 py-6 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-black mb-1">Payment preference</h2>
          <p className="text-sm text-gray-500">How you pay or collect for rides</p>
        </div>

        {/* Method selector */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: "cash", emoji: "💵", label: "Cash" },
            { id: "upi",  emoji: "📱", label: "UPI" },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setPayMethod(m.id)}
              className={`p-5 rounded-2xl border-2 font-semibold text-sm transition-all
                ${payMethod === m.id
                  ? "border-black bg-black text-white"
                  : "border-gray-200 text-gray-700 hover:border-gray-400"}`}
            >
              <span className="text-2xl block mb-1">{m.emoji}</span>
              {m.label}
            </button>
          ))}
        </div>

        {/* UPI ID input */}
        {payMethod === "upi" && (
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">
              UPI ID
            </label>
            <input
              type="text"
              placeholder="yourname@upi"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="uber-input"
            />
          </div>
        )}

        {/* Current summary */}
        <div className="p-4 bg-[#F6F6F6] rounded-2xl flex items-center gap-3">
          <CreditCard className="w-5 h-5 text-gray-500 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-black capitalize">{payMethod}</p>
            {payMethod === "upi" && upiId && (
              <p className="text-xs text-gray-500">{upiId}</p>
            )}
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {saving
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <><Save className="w-4 h-4" /> Save changes</>}
        </button>
      </div>
    </div>
  );
}
