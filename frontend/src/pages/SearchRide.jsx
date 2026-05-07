/**
 * SearchRide.jsx — Uber-style "Where to?" search experience.
 * Clean white layout, black CTAs, results as ride cards.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Search, ArrowUpDown, Clock, Users, Car, ArrowRight, Leaf, ArrowLeft, IndianRupee } from "lucide-react";
import { searchRides } from "../store/thunks/ridesThunks";
import { toast } from "react-toastify";

const LOCATIONS = [
  "Govindgarh","Chawapail","Samrala","Fatehgarh Sahib",
  "Khanna","Sahnewal","Ludhiana","Jalandhar",
];

const fmtTime = (t) => {
  if (!t) return "";
  const d = new Date(t);
  const today = new Date();
  const isToday = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  return isToday ? `Today · ${time}` : `${d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} · ${time}`;
};

const fmtPrice = (ride) => {
  if (ride.pricePerSeat)  return `₹${ride.pricePerSeat}/seat`;
  if (ride.totalRideCost) return `₹${ride.totalRideCost} total`;
  if (ride.costPerKm)     return `₹${ride.costPerKm}/km`;
  return "Free";
};

export default function SearchRide() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { searchResults, loading } = useSelector((s) => s.rides);

  const [form, setForm] = useState({ origin: "", destination: "", date: "", seats: 1 });
  const [searched, setSearched] = useState(false);

  const swap = () => setForm((f) => ({ ...f, origin: f.destination, destination: f.origin }));

  const doSearch = () => {
    if (!form.origin || !form.destination) return toast.error("Select origin and destination");
    setSearched(true);
    dispatch(searchRides(form));
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">Find a ride</h1>
      </div>

      <div className="flex-1 flex flex-col max-w-lg mx-auto w-full px-4 py-5">

        {/* ── Route picker ───────────────────────────────────────────────────── */}
        <div className="bg-[#F6F6F6] rounded-2xl p-4 mb-4">
          {/* Origin */}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-2.5 h-2.5 rounded-full bg-black flex-shrink-0" />
            <select
              value={form.origin}
              onChange={(e) => setForm({ ...form, origin: e.target.value })}
              className="flex-1 bg-transparent text-black font-medium text-sm outline-none"
            >
              <option value="">Pickup location</option>
              {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-3 mb-3">
            <div className="w-px h-5 bg-gray-300 ml-1" />
            <button onClick={swap} className="ml-auto p-1.5 bg-white rounded-lg shadow-sm border">
              <ArrowUpDown className="w-3.5 h-3.5 text-gray-500" />
            </button>
          </div>

          {/* Destination */}
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-sm bg-black flex-shrink-0" />
            <select
              value={form.destination}
              onChange={(e) => setForm({ ...form, destination: e.target.value })}
              className="flex-1 bg-transparent text-black font-medium text-sm outline-none"
            >
              <option value="">Drop-off location</option>
              {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
        </div>

        {/* ── Date + Seats ────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div>
            <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide block mb-1">Date</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="uber-input text-sm"
            />
          </div>
          <div>
            <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide block mb-1">Seats</label>
            <input
              type="number"
              min={1} max={8}
              value={form.seats}
              onChange={(e) => setForm({ ...form, seats: e.target.value })}
              className="uber-input text-sm"
            />
          </div>
        </div>

        {/* ── Search CTA ──────────────────────────────────────────────────────── */}
        <button
          onClick={doSearch}
          disabled={loading}
          className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60 mb-6"
        >
          {loading
            ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <><Search className="w-4 h-4" /> Search rides</>}
        </button>

        {/* ── Results ─────────────────────────────────────────────────────────── */}
        {searched && !loading && searchResults.length === 0 && (
          <div className="text-center py-12 fade-in">
            <Search className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="font-semibold text-gray-700">No rides found</p>
            <p className="text-sm text-gray-400 mt-1">Try a different date or route</p>
          </div>
        )}

        {searchResults.length > 0 && (
          <div className="space-y-3 fade-in">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
              {searchResults.length} ride{searchResults.length !== 1 ? "s" : ""} available
            </p>
            {searchResults.map((ride) => (
              <button
                key={ride._id}
                onClick={() => navigate(`/app/ride/${ride._id}`)}
                className="w-full bg-white border border-gray-100 rounded-2xl p-4 text-left hover:border-black transition-colors shadow-card active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    {/* Route */}
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex flex-col items-center gap-0.5">
                        <div className="w-2 h-2 rounded-full bg-black" />
                        <div className="w-px h-4 bg-gray-300" />
                        <div className="w-2 h-2 rounded-sm bg-black" />
                      </div>
                      <div>
                        <p className="font-semibold text-black text-sm">{ride.route.originName}</p>
                        <p className="font-semibold text-black text-sm">{ride.route.destinationName}</p>
                      </div>
                    </div>

                    {/* Meta */}
                    <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{fmtTime(ride.startTime)}</span>
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" />{ride.seatsAvailable} seats</span>
                      {ride.vehicle?.make && (
                        <span className="flex items-center gap-1"><Car className="w-3 h-3" />{ride.vehicle.make} {ride.vehicle.model}</span>
                      )}
                    </div>
                  </div>

                  {/* Price + arrow */}
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <span className="font-bold text-black text-sm">{fmtPrice(ride)}</span>
                    <span className="flex items-center gap-1 text-[10px] text-green-600 font-medium">
                      <Leaf className="w-3 h-3" /> Eco
                    </span>
                    <ArrowRight className="w-4 h-4 text-gray-400" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
