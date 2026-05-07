import { useEffect, useState } from "react";
import { getAdminStats, getAdminCO2Stats } from "../../api/adminAPI";
import { Users, Car, CheckCircle, Leaf, Loader2, TrendingUp } from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

const Stat = ({ label, value, sub, icon: Icon, accent }) => (
  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
        <p className={`text-3xl font-black mt-1 ${accent || "text-black"}`}>{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
      <div className="w-10 h-10 bg-[#F6F6F6] rounded-xl flex items-center justify-center">
        <Icon className="w-5 h-5 text-gray-600" />
      </div>
    </div>
  </div>
);

const ChartCard = ({ title, children }) => (
  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
    <p className="font-bold text-black text-sm mb-4">{title}</p>
    {children}
  </div>
);

export default function AdminDashboard() {
  const [stats,    setStats]    = useState(null);
  const [co2Stats, setCo2Stats] = useState(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([getAdminStats(), getAdminCO2Stats()])
      .then(([s, c]) => { setStats(s.data); setCo2Stats(c.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-64">
      <Loader2 className="w-8 h-8 animate-spin text-black" />
    </div>
  );

  const completionRate = stats.rides > 0
    ? ((stats.completed / stats.rides) * 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-black">Overview</h1>
        <p className="text-sm text-gray-400 mt-0.5">Platform analytics at a glance</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Total Users"      value={stats.users}     sub="Registered"         icon={Users}        />
        <Stat label="Total Rides"      value={stats.rides}     sub="All time"           icon={Car}          />
        <Stat label="Completed"        value={stats.completed} sub={`${completionRate}% rate`} icon={CheckCircle} accent="text-green-600" />
        <Stat label="CO₂ Saved"        value={`${(co2Stats.totalCo2 || 0).toFixed(1)}kg`} sub="Environmental impact" icon={Leaf} accent="text-green-600" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Rides this week">
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={stats.weekly} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#000" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#000" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e5e7eb", fontSize: 12 }} />
              <Area type="monotone" dataKey="rides" stroke="#000" strokeWidth={2} fill="url(#gr)" name="Rides" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="New users this week">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats.weekly} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e5e7eb", fontSize: 12 }} />
              <Bar dataKey="users" fill="#000" radius={[4, 4, 0, 0]} name="Users" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* CO2 chart */}
      <ChartCard title="CO₂ saved this week (kg)">
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={co2Stats.weekly} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="gr2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#16a34a" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e5e7eb", fontSize: 12 }} />
            <Area type="monotone" dataKey="co2" stroke="#16a34a" strokeWidth={2} fill="url(#gr2)" name="CO₂ (kg)" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Summary row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Completion rate",  value: `${completionRate}%` },
          { label: "Rides per user",   value: stats.users > 0 ? (stats.rides / stats.users).toFixed(1) : "0" },
          { label: "Trees equivalent", value: Math.floor((co2Stats.totalCo2 || 0) / 21) },
        ].map((s) => (
          <div key={s.label} className="bg-black rounded-2xl p-4 text-center">
            <p className="text-2xl font-black text-white">{s.value}</p>
            <p className="text-xs text-gray-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
