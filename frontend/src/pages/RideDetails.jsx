/**
 * RideDetails.jsx — Uber-style ride detail + bottom-sheet actions.
 */
import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowLeft, Clock, Users, IndianRupee, Leaf, Shield,
  MessageCircle, MapPin, Star, CheckCircle, PlayCircle,
  User, Loader2, ChevronUp, ChevronDown,
} from "lucide-react";
import { fetchRideDetails } from "../store/thunks/ridesThunks";
import { acceptRide, startRide as startRideAPI, endRide as endRideAPI } from "../api/rideAPI";
import { verifyPayment } from "../api/paymentAPI";
import websocketService from "../services/websocketService";
import { toast } from "react-toastify";
import ChatWindow from "../components/ChatWindow";
import LocationTracker from "../components/LocationTracker";
import RouteMap from "../components/RouteMap";
import RatingForm from "../components/RatingForm";
import RatingDisplay from "../components/RatingDisplay";
import decodeJwt from "../utils/decodeJwt";

const STATUS_CFG = {
  completed:   { label: "Completed",   dot: "bg-green-500" },
  in_progress: { label: "In Progress", dot: "bg-blue-500" },
  matched:     { label: "Booked",      dot: "bg-purple-500" },
  open:        { label: "Open",        dot: "bg-yellow-400" },
  cancelled:   { label: "Cancelled",   dot: "bg-red-500" },
};

const Tab = ({ id, active, onClick, icon: Icon, label }) => (
  <button onClick={() => onClick(id)}
    className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors
      ${active ? "border-black text-black" : "border-transparent text-gray-400"}`}>
    <Icon className="w-4 h-4" />{label}
  </button>
);

export default function RideDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentRide, loading } = useSelector((s) => s.rides);

  const fetchedRef = useRef(false);
  const joinedRef  = useRef(false);

  const [joining, setJoining]       = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [tab, setTab]               = useState("map");
  const [sheetOpen, setSheetOpen]   = useState(true);
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [ratingTarget, setRatingTarget]     = useState(null);

  const ride        = currentRide?.ride;
  const driverStats = currentRide?.driverStats;
  const token       = localStorage.getItem("token");
  const myId        = decodeJwt(token)?.userId || null;
  const isCreator   = String(ride?.creator?._id || ride?.creator) === String(myId);

  useEffect(() => {
    if (!fetchedRef.current) { fetchedRef.current = true; dispatch(fetchRideDetails(id)); }
    const join = () => {
      if (!joinedRef.current && websocketService.isConnected()) {
        joinedRef.current = true;
        websocketService.emit("join:ride", id);
      }
    };
    join();
    websocketService.socket?.on("connect", join);
    return () => websocketService.socket?.off("connect", join);
  }, [id, dispatch]);

  const loadRazorpay = () => new Promise((res, rej) => {
    if (window.Razorpay) return res(window.Razorpay);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(window.Razorpay);
    s.onerror = () => rej(new Error("Razorpay load failed"));
    document.head.appendChild(s);
  });

  const joinRide = async () => {
    setJoining(true);
    try {
      const Razorpay = await loadRazorpay();
      const res = await acceptRide(id);
      const { bookingId, orderId, amount, key } = res.data;
      new Razorpay({
        key, amount: amount * 100, currency: "INR", order_id: orderId, name: "CampusRide",
        handler: async (r) => {
          await verifyPayment({ bookingId, razorpay_payment_id: r.razorpay_payment_id, razorpay_order_id: r.razorpay_order_id, razorpay_signature: r.razorpay_signature });
          toast.success("Ride booked!");
          navigate("/app/ride-history");
        },
      }).open();
    } catch (e) { toast.error(e.message); }
    finally { setJoining(false); }
  };

  const handleStart = async () => {
    setActionBusy(true);
    try { await startRideAPI(id); toast.success("Ride started!"); }
    catch { toast.error("Failed to start"); }
    finally { setActionBusy(false); }
  };

  const handleEnd = async () => {
    setActionBusy(true);
    try { await endRideAPI(id); toast.success("Ride completed!"); }
    catch { toast.error("Failed to end"); }
    finally { setActionBusy(false); }
  };

  if (loading || !currentRide) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-black" />
    </div>
  );

  const isBooked = ride?.matches?.some((m) =>
    m?.passengers?.some((p) => String(p?._id || p) === String(myId))
  ) || false;

  const anyBooking  = ride?.matches?.length > 0;
  const isStarted   = ride?.hasStarted;
  const isCompleted = ride?.status === "completed";
  const noSeats     = (ride?.seatsAvailable || 0) <= 0;
  const canRate     = isCompleted && (isCreator || isBooked);
  const cfg         = STATUS_CFG[ride?.status] || STATUS_CFG.open;

  const driverName = `${ride.creator?.name?.first || ""} ${ride.creator?.name?.last || ""}`.trim();

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${cfg.dot}`} />
          <span className="text-sm font-semibold text-black">{cfg.label}</span>
        </div>
      </div>

      {/* ── Map ─────────────────────────────────────────────────────────────── */}
      <div className="h-56 flex-shrink-0">
        <RouteMap
          originName={ride.route?.originName}
          destinationName={ride.route?.destinationName}
          distanceKm={ride.route?.distanceMeters ? (ride.route.distanceMeters / 1000).toFixed(1) : null}
          durationMinutes={ride.route?.durationSeconds ? Math.round(ride.route.durationSeconds / 60) : null}
          height="224px"
        />
      </div>

      {/* ── Bottom sheet ────────────────────────────────────────────────────── */}
      <div className={`flex-1 bg-white rounded-t-3xl -mt-4 relative z-10 shadow-sheet flex flex-col transition-all duration-300`}>
        {/* Handle */}
        <button onClick={() => setSheetOpen(!sheetOpen)} className="w-full flex flex-col items-center pt-2 pb-1">
          <div className="bottom-sheet-handle" />
        </button>

        <div className="px-5 pb-32 overflow-y-auto">
          {/* Route headline */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex flex-col items-center gap-0.5">
              <div className="w-2.5 h-2.5 rounded-full bg-black" />
              <div className="w-px h-5 bg-gray-300" />
              <div className="w-2.5 h-2.5 rounded-sm bg-black" />
            </div>
            <div>
              <p className="font-bold text-black">{ride.route?.originName}</p>
              <p className="font-bold text-black">{ride.route?.destinationName}</p>
            </div>
          </div>

          {/* Stats row */}
          <div className="flex gap-3 mb-5">
            {[
              { icon: Clock,        val: (() => { const d = new Date(ride.startTime); return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }); })(), label: "Departs" },
              { icon: Users,        val: `${ride.seatsAvailable} left`, label: "Seats" },
              { icon: IndianRupee,  val: `₹${ride.pricePerSeat || ride.totalRideCost || 0}`, label: "Fare" },
              { icon: Leaf,         val: `${ride.estimatedCo2SavedKg || 2}kg`, label: "CO₂" },
            ].map(({ icon: Icon, val, label }) => (
              <div key={label} className="flex-1 bg-[#F6F6F6] rounded-xl p-2.5 text-center">
                <Icon className="w-4 h-4 text-gray-500 mx-auto mb-0.5" />
                <p className="font-bold text-black text-xs">{val}</p>
                <p className="text-[10px] text-gray-400">{label}</p>
              </div>
            ))}
          </div>

          {/* Driver card */}
          <div className="flex items-center gap-3 p-4 bg-[#F6F6F6] rounded-2xl mb-5">
            <div className="w-11 h-11 bg-black rounded-full flex items-center justify-center text-white font-bold text-base flex-shrink-0">
              {driverName[0] || "D"}
            </div>
            <div className="flex-1">
              <p className="font-bold text-black text-sm">{driverName}</p>
              <p className="text-xs text-gray-500">
                {ride.vehicle?.make} {ride.vehicle?.model} · {ride.vehicle?.plateNumber}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {driverStats?.ridesCompleted || 0} rides · {ride.creator?.isVerified ? "✓ Verified" : "Unverified"}
              </p>
            </div>
            {ride.creator?.averageRating > 0 && (
              <div className="flex items-center gap-1 text-sm font-bold">
                <Star className="w-4 h-4 fill-black text-black" />
                {ride.creator.averageRating.toFixed(1)}
              </div>
            )}
          </div>

          {/* Tabs — only for participants */}
          {(isCreator || isBooked) && (
            <>
              <div className="flex border-b mb-4 -mx-5 px-5 overflow-x-auto">
                <Tab id="map"      active={tab === "map"}      onClick={setTab} icon={MapPin}       label="Route" />
                <Tab id="chat"     active={tab === "chat"}     onClick={setTab} icon={MessageCircle} label="Chat" />
                {(isStarted || ride.status === "matched") && (
                  <Tab id="live"   active={tab === "live"}     onClick={setTab} icon={MapPin}       label="Live" />
                )}
                {canRate && (
                  <Tab id="rate"   active={tab === "rate"}     onClick={setTab} icon={Star}         label="Rate" />
                )}
              </div>

              {tab === "chat" && <div className="h-80"><ChatWindow rideId={id} /></div>}
              {tab === "live" && <LocationTracker rideId={id} rideRoute={ride.route} isActive={isStarted || ride.status === "matched"} />}
              {tab === "rate" && (
                <div className="space-y-4">
                  {/* Passenger rates driver */}
                  {!isCreator && ride.creator && (
                    <button onClick={() => { setRatingTarget({ userId: ride.creator._id, name: ride.creator.name.first, role: "driver" }); setShowRatingForm(true); }}
                      className="uber-btn-outline flex items-center justify-center gap-2">
                      <Star className="w-4 h-4" /> Rate driver
                    </button>
                  )}
                  {/* Driver rates passengers */}
                  {isCreator && (ride.matches || []).flatMap((m) => m.passengers || [])
                    .filter((p) => String(p._id) !== String(myId))
                    .map((p) => (
                      <button key={p._id} onClick={() => { setRatingTarget({ userId: p._id, name: p.name.first, role: "passenger" }); setShowRatingForm(true); }}
                        className="uber-btn-outline flex items-center justify-center gap-2">
                        <Star className="w-4 h-4" /> Rate {p.name.first}
                      </button>
                    ))}
                  <RatingDisplay userId={ride.creator._id} showAll />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Rating modal ────────────────────────────────────────────────────── */}
      {showRatingForm && ratingTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-end z-50">
          <div className="bg-white w-full rounded-t-3xl p-6 slide-up">
            <RatingForm
              rideId={id}
              ratedUserId={ratingTarget.userId}
              ratedUserName={ratingTarget.name}
              role={ratingTarget.role}
              onRatingSubmitted={() => { setShowRatingForm(false); setRatingTarget(null); }}
              onClose={() => { setShowRatingForm(false); setRatingTarget(null); }}
            />
          </div>
        </div>
      )}

      {/* ── Sticky action bar ───────────────────────────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t px-4 py-4 z-20">
        <div className="max-w-lg mx-auto space-y-2">
          {/* View passengers */}
          <button onClick={() => navigate(`/app/ride/shared/${ride._id}`)}
            className="uber-btn-outline flex items-center justify-center gap-2 py-3 text-sm">
            <Users className="w-4 h-4" /> View passengers
          </button>

          {/* Driver actions */}
          {isCreator && !isCompleted && !isStarted && anyBooking && (
            <button onClick={handleStart} disabled={actionBusy} className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60">
              {actionBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><PlayCircle className="w-4 h-4" /> Start ride</>}
            </button>
          )}
          {isCreator && isStarted && !isCompleted && (
            <button onClick={handleEnd} disabled={actionBusy} className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60">
              {actionBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : "End ride"}
            </button>
          )}

          {/* Passenger actions */}
          {!isCreator && !isBooked && !isStarted && !isCompleted && (
            noSeats
              ? <button disabled className="uber-btn opacity-40 cursor-not-allowed">No seats available</button>
              : <button onClick={joinRide} disabled={joining} className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60">
                  {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : "Join ride & pay"}
                </button>
          )}
          {!isCreator && isBooked && !isStarted && (
            <div className="flex items-center justify-center gap-2 py-3 text-sm text-gray-500">
              <CheckCircle className="w-4 h-4 text-green-600" /> Booking confirmed — waiting for driver
            </div>
          )}
          {!isCreator && isCompleted && (
            <button onClick={() => navigate(`/app/rate-and-pay/${ride._id}`)} className="uber-btn flex items-center justify-center gap-2">
              <Star className="w-4 h-4" /> Rate & Pay
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
