/**
 * EarningHistory.jsx — Driver earnings from completed rides.
 * Shows each completed offered ride with fare earned, route, and date.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMyCompletedRides } from "../api/rideAPI";
import { getMyBookings } from "../api/bookingAPI";
import { toast } from "react-toastify";
import {
  ArrowLeft, Car, TrendingUp, IndianRupee, Loader2,
  MapPin, Calendar, Users, Leaf,
} from "lucide-react";

const statusColor = {
  completed: "bg-green-100 text-green-700",
  cancelled:  "bg-red-100 text-red-700",
  in_progress:"bg-blue-100 text-blue-700",
};

export default function EarningHistory() {
  const navigate = useNavigate();
  const [offered, setOffered]   = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState("earned"); // "earned" | "spent"

  useEffect(() => {
    const load = async () => {
      try {
        const [cRes, bRes] = await Promise.all([
          getMyCompletedRides(),
          getMyBookings(),
        ]);
        setOffered(cRes.data.offered || []);
        setBookings(bRes.data.bookings || []);
      } catch {
        toast.error("Failed to load history");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-black" />
    </div>
  );

  // Earnings: sum of totalPrice from bookings on offered rides
  const totalEarned = offered.reduce((sum, ride) => {
    const fare = ride.priceType === "per_seat"
      ? ride.pricePerSeat * (ride.maxPassengers - ride.seatsAvailable)
      : ride.priceType === "total_cost"
      ? ride.totalRideCost
      : 0;
    return sum + fare;
  }, 0);

  const totalSpent = bookings
    .filter((b) => b.status === "completed" || b.status === "confirmed")
    .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

  const totalCo2 = offered.reduce((s, r) => s + (r.estimatedCo2SavedKg || 0), 0);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">Earning History</h1>
      </div>

      <div className="flex-1 max-w-lg mx-auto w-full px-4 py-5 space-y-5">

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-black rounded-2xl p-4 text-center">
            <IndianRupee className="w-5 h-5 text-green-400 mx-auto mb-1" />
            <p className="font-black text-white text-lg">₹{totalEarned.toFixed(0)}</p>
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mt-0.5">Earned</p>
          </div>
          <div className="bg-[#F6F6F6] rounded-2xl p-4 text-center">
            <TrendingUp className="w-5 h-5 text-gray-500 mx-auto mb-1" />
            <p className="font-black text-black text-lg">₹{totalSpent.toFixed(0)}</p>
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mt-0.5">Spent</p>
          </div>
          <div className="bg-[#F6F6F6] rounded-2xl p-4 text-center">
            <Leaf className="w-5 h-5 text-green-500 mx-auto mb-1" />
            <p className="font-black text-black text-lg">{totalCo2.toFixed(1)}</p>
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mt-0.5">kg CO₂</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-[#F6F6F6] rounded-2xl p-1">
          {[
            { id: "earned", label: `Rides Offered (${offered.length})` },
            { id: "spent",  label: `Rides Booked (${bookings.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all
                ${tab === t.id ? "bg-white text-black shadow-sm" : "text-gray-500"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Offered rides list */}
        {tab === "earned" && (
          <div className="space-y-3">
            {offered.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Car className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No completed rides yet</p>
              </div>
            ) : offered.map((ride) => {
              const fare = ride.priceType === "per_seat"
                ? ride.pricePerSeat * Math.max(0, ride.maxPassengers - ride.seatsAvailable)
                : ride.priceType === "total_cost"
                ? ride.totalRideCost
                : (ride.route?.distanceMeters / 1000 * ride.costPerKm) || 0;

              return (
                <div key={ride._id} className="border rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-black">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="truncate">{ride.route?.originName}</span>
                        <span className="text-gray-400">→</span>
                        <span className="truncate">{ride.route?.destinationName}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(ride.startTime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {ride.maxPassengers - ride.seatsAvailable} passenger{ride.maxPassengers - ride.seatsAvailable !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                    <div className="text-right ml-3 flex-shrink-0">
                      <p className="font-black text-black text-base">₹{fare.toFixed(0)}</p>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusColor[ride.status] || "bg-gray-100 text-gray-500"}`}>
                        {ride.status}
                      </span>
                    </div>
                  </div>
                  {ride.estimatedCo2SavedKg > 0 && (
                    <div className="flex items-center gap-1.5 text-xs text-green-600 bg-green-50 rounded-xl px-3 py-1.5">
                      <Leaf className="w-3 h-3" />
                      {ride.estimatedCo2SavedKg.toFixed(2)} kg CO₂ saved
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Booked rides list */}
        {tab === "spent" && (
          <div className="space-y-3">
            {bookings.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No bookings yet</p>
              </div>
            ) : bookings.map((b) => (
              <div key={b._id} className="border rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-black">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                      <span className="truncate">{b.ride?.route?.originName || "—"}</span>
                      <span className="text-gray-400">→</span>
                      <span className="truncate">{b.ride?.route?.destinationName || "—"}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {b.ride?.startTime
                          ? new Date(b.ride.startTime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                          : "—"}
                      </span>
                    </div>
                  </div>
                  <div className="text-right ml-3 flex-shrink-0">
                    <p className="font-black text-black text-base">₹{(b.totalPrice || 0).toFixed(0)}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusColor[b.status] || "bg-gray-100 text-gray-500"}`}>
                      {b.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
