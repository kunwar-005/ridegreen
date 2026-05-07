import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Leaf, IndianRupee, TreePine, Car, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { getMyCo2Total, getMyCo2Logs, getCo2Monthly } from "../api/co2API";
import { toast } from "react-toastify";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function CarbonDashboard() {
  const navigate = useNavigate();
  const [totals,  setTotals]  = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [logs,    setLogs]    = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getMyCo2Total(), getCo2Monthly(), getMyCo2Logs()])
      .then(([t, m, l]) => {
        setTotals(t.data);
        setMonthly((m.data || []).map((d) => ({
          month: `${MONTHS[d._id.month - 1]}`,
          kg: Number(d.kgSaved.toFixed(2)),
        })).reverse());
        setLogs(l.data?.logs || []);
      })
      .catch(() => toast.error("Failed to load carbon data"))
      .finally(() => setLoading(false));
  }, []);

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
        <h1 className="font-bold text-black text-base">Carbon impact</h1>
      </div>

      <div className="flex-1 px-4 py-5 max-w-lg mx-auto w-full space-y-5">

        {/* Hero stat */}
        <div className="bg-black rounded-2xl p-6 text-center">
          <Leaf className="w-8 h-8 text-green-400 mx-auto mb-2" />
          <p className="text-5xl font-black text-white">{totals?.totalKgSaved?.toFixed(1) ?? 0}</p>
          <p className="text-gray-400 text-sm mt-1">kg CO₂ saved</p>
        </div>

        {/* Stat row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: IndianRupee, label: "Money saved",      value: `₹${totals?.totalMoneySaved?.toFixed(0) ?? 0}` },
            { icon: TreePine,    label: "Trees equivalent", value: `${totals?.treesEquivalent?.toFixed(1) ?? 0}` },
            { icon: Car,         label: "Rides pooled",     value: totals?.totalRides ?? 0 },
          ].map((s) => (
            <div key={s.label} className="bg-[#F6F6F6] rounded-2xl p-4 text-center">
              <s.icon className="w-4 h-4 text-gray-500 mx-auto mb-1" />
              <p className="font-black text-black text-lg">{s.value}</p>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Monthly chart */}
        {monthly.length > 0 && (
          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-card">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Monthly CO₂ (kg)</p>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={monthly} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e5e7eb", fontSize: 11 }} />
                <Bar dataKey="kg" fill="#000" radius={[4, 4, 0, 0]} name="CO₂ saved (kg)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Ride log */}
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Ride history</p>
          {logs.length === 0 ? (
            <div className="text-center py-10 bg-[#F6F6F6] rounded-2xl">
              <p className="text-sm text-gray-400">No completed rides yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div key={log._id} className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-2xl shadow-card">
                  <div>
                    <p className="font-semibold text-black text-sm">
                      {log.ride?.route?.originName} → {log.ride?.route?.destinationName}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {log.ride?.startTime ? new Date(log.ride.startTime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-green-600 font-bold text-sm">-{log.kgSaved} kg</p>
                    <p className="text-blue-600 text-xs">₹{log.moneySavedINR} saved</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
