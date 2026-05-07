/**
 * Onboarding.jsx — Uber-style sequential pipeline.
 * White bg, black typography, clean cards.
 * Shows "Verification in Progress" bottom sheet after ID upload.
 */
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Upload, CheckCircle, Clock, XCircle, CreditCard,
  Car, FileText, AlertCircle, ChevronRight, Loader2,
  ArrowLeft, ArrowRight, Shield,
} from "lucide-react";
import {
  getOnboardingStatus, uploadStudentId,
  savePaymentProfile, setupVehicle,
} from "../api/onboardingAPI";
import { updateUser } from "../store/slices/authSlice";
import { toast } from "react-toastify";

/* ── Step pill ─────────────────────────────────────────────────────────────── */
const StepPill = ({ num, label, done, active }) => (
  <div className="flex flex-col items-center gap-1">
    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors
      ${done ? "bg-black text-white" : active ? "bg-black text-white" : "bg-gray-200 text-gray-400"}`}>
      {done ? <CheckCircle className="w-4 h-4" /> : num}
    </div>
    <span className={`text-[10px] font-semibold uppercase tracking-wide
      ${active || done ? "text-black" : "text-gray-400"}`}>{label}</span>
  </div>
);

/* ── Verification-in-progress bottom sheet ─────────────────────────────────── */
const PendingSheet = ({ note, onReupload }) => (
  <div className="fixed inset-0 z-50 flex flex-col justify-end">
    <div className="absolute inset-0 bg-black/30" />
    <div className="relative bottom-sheet slide-up pb-safe">
      <div className="bottom-sheet-handle" />
      <div className="px-6 pt-4 pb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
            <Shield className="w-5 h-5 text-yellow-600" />
          </div>
          <div>
            <h3 className="font-bold text-black text-base">Verification in Progress</h3>
            <p className="text-xs text-gray-500">Admin is reviewing your documents</p>
          </div>
        </div>

        <div className="space-y-3 mb-6">
          {[
            { label: "Student ID submitted", done: true },
            { label: "Admin review", done: false, active: true },
            { label: "Account unlocked", done: false },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0
                ${s.done ? "bg-black" : s.active ? "bg-yellow-400" : "bg-gray-200"}`}>
                {s.done && <CheckCircle className="w-3 h-3 text-white" />}
                {s.active && <span className="w-2 h-2 bg-white rounded-full animate-pulse" />}
              </div>
              <span className={`text-sm ${s.done || s.active ? "text-black font-medium" : "text-gray-400"}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {note && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex gap-2 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span><strong>Rejected:</strong> {note}</span>
          </div>
        )}

        <p className="text-xs text-gray-500 text-center">
          You'll be notified once your account is approved. This usually takes a few hours.
        </p>

        {onReupload && (
          <button onClick={onReupload} className="uber-btn mt-4">
            Re-upload document
          </button>
        )}
      </div>
    </div>
  </div>
);

/* ── File drop zone ────────────────────────────────────────────────────────── */
const DropZone = ({ file, preview, onChange, label }) => (
  <label className="block w-full border-2 border-dashed border-gray-200 rounded-2xl p-6
    text-center cursor-pointer hover:border-black transition-colors">
    {preview ? (
      <img src={preview} alt="preview" className="max-h-40 object-contain mx-auto rounded-xl mb-2" />
    ) : (
      <Upload className="w-7 h-7 text-gray-400 mx-auto mb-2" />
    )}
    <p className="text-sm text-gray-600 font-medium">
      {file ? file.name : label}
    </p>
    <p className="text-xs text-gray-400 mt-1">JPG, PNG or PDF · max 5 MB</p>
    <input type="file" accept="image/*,.pdf" className="hidden" onChange={onChange} />
  </label>
);

/* ── Main component ────────────────────────────────────────────────────────── */
const Onboarding = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [status, setStatus]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy]       = useState(false);
  const [showPending, setShowPending] = useState(false);

  // Step 1
  const [idFile, setIdFile]       = useState(null);
  const [idPreview, setIdPreview] = useState(null);

  // Step 2
  const [payMethod, setPayMethod] = useState("cash");
  const [upiId, setUpiId]         = useState("");

  // Step 3
  const [licFile, setLicFile]         = useState(null);
  const [licPreview, setLicPreview]   = useState(null);
  const [vehicle, setVehicle]         = useState({ make: "", model: "", plateNumber: "", color: "" });

  const load = async () => {
    try {
      const res = await getOnboardingStatus();
      setStatus(res.data);
      if (res.data.steps.paymentMethod) setPayMethod(res.data.steps.paymentMethod);
      if (res.data.steps.upiId)         setUpiId(res.data.steps.upiId);
      if (res.data.steps.vehicleDetails) setVehicle(res.data.steps.vehicleDetails);
    } catch { toast.error("Failed to load status"); }
    finally  { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  /* handlers */
  const handleIdFile = (e) => {
    const f = e.target.files[0]; if (!f) return;
    setIdFile(f);
    setIdPreview(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
  };

  const submitStudentId = async () => {
    if (!idFile) return toast.error("Select a file first");
    setBusy(true);
    try {
      await uploadStudentId(idFile);
      await load();
      setShowPending(true);
    } catch (e) { toast.error(e.message || "Upload failed"); }
    finally     { setBusy(false); }
  };

  const submitPayment = async () => {
    if (payMethod === "upi" && !upiId.includes("@"))
      return toast.error("Enter a valid UPI ID");
    setBusy(true);
    try {
      await savePaymentProfile({ paymentMethod: payMethod, upiId });
      dispatch(updateUser({ isPaymentProfileComplete: true }));
      await load();
    } catch (e) { toast.error(e.message || "Failed"); }
    finally     { setBusy(false); }
  };

  const handleLicFile = (e) => {
    const f = e.target.files[0]; if (!f) return;
    setLicFile(f);
    setLicPreview(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
  };

  const submitVehicle = async () => {
    const { make, model, plateNumber, color } = vehicle;
    if (!make || !model || !plateNumber || !color) return toast.error("Fill all vehicle fields");
    if (!licFile) return toast.error("Upload your Driving License");
    setBusy(true);
    try {
      await setupVehicle(vehicle, licFile);
      dispatch(updateUser({ hasValidVehicleDocs: true, canCreateRide: true }));
      await load();
    } catch (e) { toast.error(e.message || "Failed"); }
    finally     { setBusy(false); }
  };

  /* derived */
  if (loading) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-black" />
    </div>
  );

  const s          = status?.steps;
  const isVerified = s?.verificationStatus === "verified";
  const isPending  = s?.verificationStatus === "pending";
  const isRejected = s?.verificationStatus === "rejected";

  const step1Done = s?.studentIdUploaded && isVerified;
  const step2Done = s?.paymentProfileComplete;
  const step3Done = s?.vehicleDocsComplete;
  const activeStep = !step1Done ? 1 : !step2Done ? 2 : !step3Done ? 3 : 4;

  return (
    <div className="min-h-screen bg-white">
      {/* Pending bottom sheet overlay */}
      {showPending && isPending && (
        <PendingSheet
          note={isRejected ? s.verificationNote : null}
          onReupload={isRejected ? () => setShowPending(false) : null}
        />
      )}

      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate("/app")} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-bold text-black text-base">
            {activeStep === 4 ? "Account Complete" : "Account Setup"}
          </h1>
          {activeStep < 4 && (
            <p className="text-xs text-gray-500">Step {Math.min(activeStep, 3)} of 3</p>
          )}
        </div>
      </div>

      {/* Step progress */}
      <div className="px-6 py-4 flex items-center justify-between max-w-sm mx-auto">
        <StepPill num={1} label="Identity" done={step1Done} active={activeStep === 1} />
        <div className={`flex-1 h-0.5 mx-2 ${step1Done ? "bg-black" : "bg-gray-200"}`} />
        <StepPill num={2} label="Payment"  done={step2Done} active={activeStep === 2} />
        <div className={`flex-1 h-0.5 mx-2 ${step2Done ? "bg-black" : "bg-gray-200"}`} />
        <StepPill num={3} label="Vehicle"  done={step3Done} active={activeStep === 3} />
      </div>

      <div className="px-6 pb-10 max-w-sm mx-auto">

        {/* ── ALL DONE ─────────────────────────────────────────────────────── */}
        {activeStep === 4 && (
          <div className="text-center pt-8 fade-in">
            <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-black mb-2">Account complete</h2>
            <p className="text-gray-500 text-sm mb-8">All steps done. You can update your details below.</p>

            <div className="space-y-3 text-left mb-6">
              <button
                onClick={() => navigate("/app/update-payment")}
                className="w-full flex items-center gap-4 px-4 py-4 border rounded-2xl hover:bg-gray-50 transition-colors"
              >
                <div className="w-9 h-9 bg-[#F6F6F6] rounded-xl flex items-center justify-center flex-shrink-0">
                  <CreditCard className="w-4 h-4 text-gray-500" />
                </div>
                <span className="text-sm font-medium text-black flex-1">Update payment details</span>
                <span className="text-gray-300">›</span>
              </button>
              <button
                onClick={() => navigate("/app/update-vehicle")}
                className="w-full flex items-center gap-4 px-4 py-4 border rounded-2xl hover:bg-gray-50 transition-colors"
              >
                <div className="w-9 h-9 bg-[#F6F6F6] rounded-xl flex items-center justify-center flex-shrink-0">
                  <Car className="w-4 h-4 text-gray-500" />
                </div>
                <span className="text-sm font-medium text-black flex-1">Update vehicle details</span>
                <span className="text-gray-300">›</span>
              </button>
            </div>

            <button onClick={() => navigate("/app")} className="uber-btn flex items-center justify-center gap-2">
              Go to dashboard <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ── STEP 1: Student ID ────────────────────────────────────────────── */}
        {activeStep === 1 && (
          <div className="fade-in pt-2">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-black mb-1">Verify your identity</h2>
              <p className="text-sm text-gray-500">Upload your GNDEC Student ID or Library Card</p>
            </div>

            {/* Pending state — show sheet trigger */}
            {isPending && s?.studentIdUploaded && !showPending && (
              <button
                onClick={() => setShowPending(true)}
                className="w-full mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-2xl flex items-center gap-3 text-left"
              >
                <Clock className="w-5 h-5 text-yellow-600 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-yellow-800 text-sm">Under review</p>
                  <p className="text-xs text-yellow-600">Tap to see verification status</p>
                </div>
                <ChevronRight className="w-4 h-4 text-yellow-500 ml-auto" />
              </button>
            )}

            {/* Rejection — allow re-upload */}
            {isRejected && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-2xl flex gap-3">
                <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-700 text-sm">Document rejected</p>
                  <p className="text-xs text-red-600 mt-0.5">{s.verificationNote || "Please re-upload a valid document."}</p>
                </div>
              </div>
            )}

            {/* Upload zone — show if not uploaded or rejected */}
            {(!s?.studentIdUploaded || isRejected) && (
              <>
                <DropZone
                  file={idFile}
                  preview={idPreview}
                  onChange={handleIdFile}
                  label="Tap to upload Student ID"
                />
                <button
                  onClick={submitStudentId}
                  disabled={busy || !idFile}
                  className="uber-btn mt-4 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {busy
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <><Upload className="w-4 h-4" /> Submit for verification</>}
                </button>
              </>
            )}
          </div>
        )}

        {/* ── STEP 2: Payment ───────────────────────────────────────────────── */}
        {activeStep === 2 && isVerified && (
          <div className="fade-in pt-2">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-black mb-1">Payment preference</h2>
              <p className="text-sm text-gray-500">How will you pay or collect for rides?</p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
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

            {payMethod === "upi" && (
              <input
                type="text"
                placeholder="yourname@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="uber-input mb-4"
              />
            )}

            <button
              onClick={submitPayment}
              disabled={busy}
              className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {busy
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <><CreditCard className="w-4 h-4" /> Save & continue</>}
            </button>
          </div>
        )}

        {/* ── STEP 3: Vehicle ───────────────────────────────────────────────── */}
        {activeStep === 3 && isVerified && step2Done && (
          <div className="fade-in pt-2">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-black mb-1">Vehicle details</h2>
              <p className="text-sm text-gray-500">Required to create and offer rides</p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                { key: "make",        placeholder: "Make  (Honda)" },
                { key: "model",       placeholder: "Model  (Activa)" },
                { key: "plateNumber", placeholder: "Plate  (PB10-AB-1234)" },
                { key: "color",       placeholder: "Color  (White)" },
              ].map(({ key, placeholder }) => (
                <input
                  key={key}
                  type="text"
                  placeholder={placeholder}
                  value={vehicle[key]}
                  onChange={(e) => setVehicle({ ...vehicle, [key]: e.target.value })}
                  className="uber-input"
                />
              ))}
            </div>

            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Driving License
            </p>
            <DropZone
              file={licFile}
              preview={licPreview}
              onChange={handleLicFile}
              label="Tap to upload Driving License"
            />

            <button
              onClick={submitVehicle}
              disabled={busy}
              className="uber-btn mt-4 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {busy
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <><Car className="w-4 h-4" /> Complete setup</>}
            </button>

            <button
              onClick={() => navigate("/app")}
              className="w-full mt-3 text-sm text-gray-500 hover:text-black transition-colors text-center py-2"
            >
              Skip for now — I'll only book rides
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Onboarding;
