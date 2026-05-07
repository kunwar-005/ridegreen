/**
 * RateAndPay.jsx — Post-ride settlement screen.
 * Shown to the seeker after the driver marks the ride "Completed".
 *
 * - UPI provider  → shows QR code + UPI deep-link button
 * - Cash provider → shows "Confirm Cash Payment" button
 * - Star rating   → submits via existing ratingAPI
 */
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Star, CheckCircle, Loader2, ArrowRight, Smartphone } from "lucide-react";
import { getRide } from "../api/rideAPI";
import { submitRating } from "../api/ratingAPI";
import { toast } from "react-toastify";

/* ── Star rating widget ────────────────────────────────────────────────────── */
const StarRating = ({ value, onChange }) => (
  <div className="flex gap-2 justify-center">
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} onClick={() => onChange(n)} className="transition-transform active:scale-90">
        <Star
          className={`w-9 h-9 transition-colors ${n <= value ? "text-black fill-black" : "text-gray-300"}`}
        />
      </button>
    ))}
  </div>
);

/* ── UPI QR placeholder ────────────────────────────────────────────────────── */
const UpiQR = ({ upiId, amount, driverName }) => {
  // Build a UPI intent URL (works on Android; iOS opens UPI apps)
  const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(driverName)}&am=${amount}&cu=INR&tn=CampusRide+fare`;

  return (
    <div className="flex flex-col items-center gap-4">
      {/* QR via Google Charts API — no backend needed */}
      <img
        src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUrl)}`}
        alt="UPI QR Code"
        className="w-44 h-44 rounded-2xl border shadow-card"
      />
      <p className="text-sm text-gray-500 text-center">
        Scan with any UPI app or tap below
      </p>
      <a
        href={upiUrl}
        className="uber-btn flex items-center justify-center gap-2 max-w-xs w-full"
      >
        <Smartphone className="w-4 h-4" /> Pay ₹{amount} via UPI
      </a>
      <p className="text-xs text-gray-400">Paying to: <strong>{upiId}</strong></p>
    </div>
  );
};

/* ── Main ──────────────────────────────────────────────────────────────────── */
const RateAndPay = () => {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [ride, setRide]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating]   = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone]       = useState(false);
  const [cashConfirmed, setCashConfirmed] = useState(false);

  useEffect(() => {
    getRide(id)
      .then((r) => setRide(r.data.ride))
      .catch(() => toast.error("Failed to load ride"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async () => {
    if (rating === 0) return toast.error("Please give a rating");
    setSubmitting(true);
    try {
      await submitRating(id, {
        ratedUserId: ride.creator._id,
        rating,
        comment,
        role: "driver",
      });
      setDone(true);
    } catch (e) {
      toast.error(e.message || "Failed to submit rating");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-black" />
    </div>
  );

  if (!ride) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <p className="text-gray-500">Ride not found.</p>
    </div>
  );

  const driver      = ride.creator;
  const payMethod   = driver?.paymentMethod || "cash";
  const upiId       = driver?.upiId;
  const fare        = ride.pricePerSeat || ride.totalRideCost || 0;
  const driverName  = `${driver?.name?.first || ""} ${driver?.name?.last || ""}`.trim();

  if (done) return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 text-center fade-in">
      <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mb-5">
        <CheckCircle className="w-8 h-8 text-white" />
      </div>
      <h2 className="text-2xl font-bold text-black mb-2">All done!</h2>
      <p className="text-gray-500 text-sm mb-8">Thanks for riding with CampusRide 🌱</p>
      <button onClick={() => navigate("/app")} className="uber-btn max-w-xs w-full flex items-center justify-center gap-2">
        Back to home <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="px-6 pt-10 pb-4 border-b">
        <h1 className="text-2xl font-bold text-black">Rate your ride</h1>
        <p className="text-sm text-gray-500 mt-1">
          {ride.route?.originName} → {ride.route?.destinationName}
        </p>
      </div>

      <div className="flex-1 px-6 py-6 max-w-sm mx-auto w-full space-y-8">

        {/* Driver card */}
        <div className="flex items-center gap-4 p-4 bg-[#F6F6F6] rounded-2xl">
          <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center text-white font-bold text-lg">
            {driverName[0] || "D"}
          </div>
          <div>
            <p className="font-bold text-black">{driverName}</p>
            <p className="text-xs text-gray-500">
              {ride.vehicle?.make} {ride.vehicle?.model} · {ride.vehicle?.plateNumber}
            </p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-xs text-gray-500">Fare</p>
            <p className="font-bold text-black text-lg">₹{fare}</p>
          </div>
        </div>

        {/* Star rating */}
        <div>
          <p className="text-sm font-semibold text-black mb-3 text-center">How was your ride?</p>
          <StarRating value={rating} onChange={setRating} />
          <textarea
            rows={2}
            placeholder="Leave a comment (optional)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="uber-input mt-4 resize-none"
          />
        </div>

        {/* Payment section */}
        <div>
          <p className="text-sm font-semibold text-black mb-4 text-center uppercase tracking-wide">
            Payment
          </p>

          {payMethod === "upi" && upiId ? (
            <UpiQR upiId={upiId} amount={fare} driverName={driverName} />
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-[#F6F6F6] rounded-full flex items-center justify-center text-3xl">
                💵
              </div>
              <p className="text-sm text-gray-600 text-center">
                Pay <strong>₹{fare}</strong> in cash to your driver
              </p>
              {!cashConfirmed ? (
                <button
                  onClick={() => setCashConfirmed(true)}
                  className="uber-btn max-w-xs w-full"
                >
                  Confirm cash payment
                </button>
              ) : (
                <div className="flex items-center gap-2 text-green-600 font-semibold text-sm">
                  <CheckCircle className="w-5 h-5" /> Cash payment confirmed
                </div>
              )}
            </div>
          )}
        </div>

        {/* Submit rating */}
        <button
          onClick={handleSubmit}
          disabled={submitting || rating === 0 || (payMethod === "cash" && !cashConfirmed)}
          className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <>Submit & finish <ArrowRight className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  );
};

export default RateAndPay;
