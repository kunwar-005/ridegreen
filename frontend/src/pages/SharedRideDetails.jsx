import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Users, Clock, IndianRupee, Leaf, Shield, User, Mail, Loader2 } from "lucide-react";
import { getSharedRide } from "../api/rideAPI";
import { getUserById } from "../api/authAPI";
import api from "../utils/api";
import { toast } from "react-toastify";

const fmtTime = (t) => {
  if (!t) return "";
  const d = new Date(t);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) +
    " · " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
};

export default function SharedRideDetails() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const [data,   setData]   = useState(null);
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await getSharedRide(id);
        setData(res.data);
        if (res.data.ride.creator?._id) {
          const [dRes, cRes] = await Promise.all([
            getUserById(res.data.ride.creator._id),
            api.get("/rides/me/completed"),
          ]);
          setDriver({
            ...dRes.data.user,
            ridesCompleted: cRes.data.offered.length + cRes.data.joined.length,
          });
        }
      } catch { toast.error("Failed to load ride"); }
      finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-black" />
    </div>
  );

  if (!data) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <p className="text-gray-500">Ride not found.</p>
    </div>
  );

  const { ride, passengers, seatsTotal, seatsAvailable } = data;
  const driverName = driver ? `${driver.name.first} ${driver.name.last}` : "Driver";

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">Ride passengers</h1>
      </div>

      <div className="flex-1 px-4 py-5 max-w-lg mx-auto w-full space-y-4">

        {/* Route card */}
        <div className="bg-[#F6F6F6] rounded-2xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex flex-col items-center gap-0.5">
              <div className="w-2.5 h-2.5 rounded-full bg-black" />
              <div className="w-px h-4 bg-gray-300" />
              <div className="w-2.5 h-2.5 rounded-sm bg-black" />
            </div>
            <div>
              <p className="font-bold text-black">{ride.route.originName}</p>
              <p className="font-bold text-black">{ride.route.destinationName}</p>
            </div>
          </div>
          <div className="flex gap-4 text-xs text-gray-500 mt-2">
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{fmtTime(ride.startTime)}</span>
            <span className="flex items-center gap-1"><Users className="w-3 h-3" />{seatsAvailable}/{seatsTotal} seats</span>
            <span className="flex items-center gap-1"><IndianRupee className="w-3 h-3" />
              {ride.pricePerSeat ? `₹${ride.pricePerSeat}/seat` : ride.totalRideCost ? `₹${ride.totalRideCost}` : "Free"}
            </span>
          </div>
        </div>

        {/* Driver card */}
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Driver</p>
          <div className="flex items-center gap-3 p-4 bg-white border border-gray-100 rounded-2xl shadow-card">
            <div className="w-11 h-11 bg-black rounded-full flex items-center justify-center text-white font-bold text-base flex-shrink-0">
              {driverName[0] || "D"}
            </div>
            <div className="flex-1">
              <p className="font-bold text-black text-sm">{driverName}</p>
              <p className="text-xs text-gray-500">{driver?.email}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {driver?.ridesCompleted || 0} rides · {driver?.isVerified ? "✓ Verified" : "Unverified"}
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs text-green-600 font-semibold">
              <Leaf className="w-3 h-3" /> {driver?.co2SavedKg?.toFixed(1) || 0}kg
            </div>
          </div>
        </div>

        {/* Passengers */}
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
            Passengers ({passengers.length})
          </p>
          {passengers.length === 0 ? (
            <div className="text-center py-8 bg-[#F6F6F6] rounded-2xl">
              <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No passengers yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {passengers.map((p, i) => (
                <div key={i} className="flex items-center gap-3 p-4 bg-white border border-gray-100 rounded-2xl shadow-card">
                  <div className="w-9 h-9 bg-[#F6F6F6] rounded-full flex items-center justify-center text-black font-bold text-sm flex-shrink-0">
                    {p.name?.first?.[0] || "?"}
                  </div>
                  <div>
                    <p className="font-semibold text-black text-sm">{p.name?.first} {p.name?.last}</p>
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {p.email}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Safety note */}
        <div className="flex items-start gap-3 p-4 bg-[#F6F6F6] rounded-2xl">
          <Shield className="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-gray-500">All drivers and passengers are verified GNDEC students.</p>
        </div>
      </div>
    </div>
  );
}
