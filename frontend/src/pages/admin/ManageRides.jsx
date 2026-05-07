import { useEffect, useState } from "react";
import { getAdminRides, updateRideStatus } from "../../api/adminAPI";
import { toast } from "react-toastify";
import { Car, Search, RefreshCw, XCircle, CheckCircle, Loader2 } from "lucide-react";

const STATUS_COLORS = {
  open:        "bg-yellow-100 text-yellow-700",
  matched:     "bg-purple-100 text-purple-700",
  in_progress: "bg-blue-100 text-blue-700",
  completed:   "bg-green-100 text-green-700",
  cancelled:   "bg-red-100 text-red-700",
};

const fmtDate = (t) => t ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
const fmtTime = (t) => t ? new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }) : "";

export default function ManageRides() {
  const [rides,    setRides]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [filter,   setFilter]   = useState("all");

  const load = async () => {
    setLoading(true);
    try { const r = await getAdminRides(); setRides(r.data.rides || []); }
    catch { toast.error("Failed to load rides"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const doAction = async (id, action) => {
    try {
      await updateRideStatus(id, { action });
      toast.success(action === "cancel" ? "Ride cancelled" : "Ride completed");
      load();
    } catch { toast.error("Action failed"); }
  };

  const filtered = rides.filter((r) => {
    const q = search.toLowerCase();
    const matchSearch =
      r.route?.originName?.toLowerCase().includes(q) ||
      r.route?.destinationName?.toLowerCase().includes(q) ||
      r.creator?.name?.first?.toLowerCase().includes(q);
    const matchFilter = filter === "all" || r.status === filter;
    return matchSearch && matchFilter;
  });

  const counts = {
    total: rides.length,
    open: rides.filter((r) => r.status === "open").length,
    in_progress: rides.filter((r) => r.status === "in_progress").length,
    completed: rides.filter((r) => r.status === "completed").length,
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-black">Rides</h1>
          <p className="text-sm text-gray-400 mt-0.5">Monitor all platform rides</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2 bg-white border rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total",       value: counts.total,       color: "text-black" },
          { label: "Open",        value: counts.open,        color: "text-yellow-600" },
          { label: "In Progress", value: counts.in_progress, color: "text-blue-600" },
          { label: "Completed",   value: counts.completed,   color: "text-green-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-card">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">{s.label}</p>
            <p className={`text-3xl font-black mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search route or driver…" value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-black outline-none" />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2.5 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-black outline-none">
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="matched">Matched</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-black" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Car className="w-10 h-10 mx-auto mb-2 opacity-30" />
            No rides found
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-[#F6F6F6] border-b text-[10px] text-gray-400 uppercase tracking-wide">
              <tr>
                <th className="py-3 px-5 text-left">Route</th>
                <th className="py-3 px-5 text-left">Driver</th>
                <th className="py-3 px-5 text-left">Date</th>
                <th className="py-3 px-5 text-left">Seats</th>
                <th className="py-3 px-5 text-left">Status</th>
                <th className="py-3 px-5 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((ride) => (
                <tr key={ride._id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-5">
                    <p className="font-semibold text-black text-sm">
                      {ride.route?.originName} → {ride.route?.destinationName}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {ride.route?.distanceMeters ? `${(ride.route.distanceMeters / 1000).toFixed(0)} km` : ""}
                    </p>
                  </td>
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-black rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {ride.creator?.name?.first?.[0] || "?"}
                      </div>
                      <span className="text-sm font-medium text-black">
                        {ride.creator?.name?.first} {ride.creator?.name?.last}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <p className="text-sm text-black">{fmtDate(ride.startTime)}</p>
                    <p className="text-xs text-gray-400">{fmtTime(ride.startTime)}</p>
                  </td>
                  <td className="py-4 px-5">
                    <span className="text-sm font-semibold text-black">{ride.seatsAvailable}</span>
                    <span className="text-xs text-gray-400"> left</span>
                  </td>
                  <td className="py-4 px-5">
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${STATUS_COLORS[ride.status] || "bg-gray-100 text-gray-600"}`}>
                      {ride.status?.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-4 px-5">
                    <div className="flex gap-2">
                      {!["cancelled", "completed"].includes(ride.status) && (
                        <button onClick={() => doAction(ride._id, "cancel")}
                          className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-semibold hover:bg-red-100 transition-colors">
                          <XCircle className="w-3 h-3" /> Cancel
                        </button>
                      )}
                      {ride.status === "in_progress" && (
                        <button onClick={() => doAction(ride._id, "force_complete")}
                          className="flex items-center gap-1 px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs font-semibold hover:bg-green-100 transition-colors">
                          <CheckCircle className="w-3 h-3" /> Complete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {!loading && (
        <p className="text-center text-xs text-gray-400">
          Showing {filtered.length} of {rides.length} rides
        </p>
      )}
    </div>
  );
}
