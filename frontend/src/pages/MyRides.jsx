/**
 * MyRides.jsx — Uber-style ride history.
 * Two sections: Offered / Joined. Clean white cards.
 */
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Clock, Users, IndianRupee, Leaf, ArrowLeft, Car, ArrowRight, Loader2 } from "lucide-react";
import { getMyBookings } from "../api/bookingAPI";
import { fetchMyRides } from "../store/thunks/ridesThunks";
import decodeJwt from "../utils/decodeJwt";

const STATUS_COLORS = {
  completed:   "bg-green-100 text-green-700",
  in_progress: "bg-blue-100 text-blue-700",
  matched:     "bg-purple-100 text-purple-700",
  open:        "bg-yellow-100 text-yellow-700",
  cancelled:   "bg-red-100 text-red-700",
};

const fmtTime = (t) => {
  if (!t) return "";
  const d = new Date(t);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) +
    " · " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
};

const RideRow = ({ ride, onClick }) => (
  <button onClick={onClick}
    className="w-full flex items-center gap-4 p-4 bg-white border border-gray-100 rounded-2xl text-left hover:border-black transition-colors shadow-card active:scale-[0.99]">
    {/* Icon */}
    <div className="w-10 h-10 bg-[#F6F6F6] rounded-xl flex items-center justify-center flex-shrink-0">
      <Car className="w-5 h-5 text-black" />
    </div>

    {/* Info */}
    <div className="flex-1 min-w-0">
      <p className="font-bold text-black text-sm truncate">
        {ride.route?.originName} → {ride.route?.destinationName}
      </p>
      <p className="text-xs text-gray-400 mt-0.5">{fmtTime(ride.startTime)}</p>
    </div>

    {/* Status + arrow */}
    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_COLORS[ride.status] || STATUS_COLORS.open}`}>
        {ride.status?.replace("_", " ")}
      </span>
      <ArrowRight className="w-4 h-4 text-gray-300" />
    </div>
  </button>
);

export default function MyRides() {
  const navigate  = useNavigate();
  const dispatch  = useDispatch();
  const { myRides, loading } = useSelector((s) => s.rides);
  const [joined, setJoined]  = useState([]);
  const [tab, setTab]        = useState("offered");

  const token = localStorage.getItem("token");
  const myId  = decodeJwt(token)?.userId || null;

  useEffect(() => {
    dispatch(fetchMyRides());
    getMyBookings()
      .then((r) => setJoined(r.data.bookings.map((b) => b.ride).filter(Boolean)))
      .catch(() => {});
  }, [dispatch]);

  const offered = myRides;
  const list    = tab === "offered" ? offered : joined;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">My rides</h1>
      </div>

      {/* Tabs */}
      <div className="flex border-b px-4">
        {[
          { id: "offered", label: `Offered (${offered.length})` },
          { id: "joined",  label: `Joined (${joined.length})` },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors
              ${tab === t.id ? "border-black text-black" : "border-transparent text-gray-400"}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 px-4 py-4 max-w-lg mx-auto w-full">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-black" />
          </div>
        ) : list.length === 0 ? (
          <div className="text-center py-16 fade-in">
            <Car className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="font-semibold text-gray-700">No rides yet</p>
            <p className="text-sm text-gray-400 mt-1">
              {tab === "offered" ? "Create your first ride" : "Join a ride to get started"}
            </p>
            <button onClick={() => navigate(tab === "offered" ? "/app/create-ride" : "/app/request-ride")}
              className="uber-btn mt-6 max-w-xs mx-auto flex items-center justify-center gap-2">
              {tab === "offered" ? "Offer a ride" : "Find a ride"}
            </button>
          </div>
        ) : (
          <div className="space-y-3 fade-in">
            {list.map((ride) => (
              <RideRow key={ride._id} ride={ride} onClick={() => navigate(`/app/ride/${ride._id}`)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
