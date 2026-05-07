/**
 * CreateRide.jsx — Uber-style "Offer a ride" form.
 * Vehicle details are auto-filled from the user's onboarding profile.
 */
import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpDown, Clock, Users, IndianRupee, Car, Leaf, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { createRide } from "../api/rideAPI";
import { getOnboardingStatus } from "../api/onboardingAPI";
import { toast } from "react-toastify";
import RouteMap from "../components/RouteMap";

const LOCATIONS = [
  "Govindgarh","Chawapail","Samrala","Fatehgarh Sahib",
  "Khanna","Sahnewal","Ludhiana","Jalandhar",
];
const ROUTE_DISTANCES = [21500,12300,38900,23200,27900,13100,61300];

const calcRoute = (a, b) => {
  const si = LOCATIONS.indexOf(a), ei = LOCATIONS.indexOf(b);
  if (si === -1 || ei === -1 || si === ei) return null;
  const from = Math.min(si, ei), to = Math.max(si, ei);
  let m = 0;
  for (let i = from; i < to; i++) m += ROUTE_DISTANCES[i];
  return { distanceKm: (m / 1000).toFixed(1), durationMinutes: Math.round((m / 1000 / 40) * 60) };
};

const Section = ({ title, children }) => (
  <div className="mb-6">
    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">{title}</p>
    {children}
  </div>
);

export default function CreateRide() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    type: "offer",
    route: { originName: "", destinationName: "" },
    startTime: "",
    seatsAvailable: 1,
    priceType: "per_seat",
    pricePerSeat: 0,
    totalRideCost: 0,
    costPerKm: 0,
    vehicle: { make: "", model: "", plateNumber: "", color: "" },
  });
  const [busy, setBusy]           = useState(false);
  const [vehicleLoading, setVehicleLoading] = useState(true);
  const [hasVehicle, setHasVehicle]         = useState(false);

  // ── Auto-fill vehicle from onboarding profile ──────────────────────────────
  useEffect(() => {
    getOnboardingStatus()
      .then((res) => {
        const v = res.data?.steps?.vehicleDetails;
        if (v?.make) {
          setForm((f) => ({ ...f, vehicle: { make: v.make, model: v.model, plateNumber: v.plateNumber, color: v.color } }));
          setHasVehicle(true);
        }
      })
      .catch(() => {})
      .finally(() => setVehicleLoading(false));
  }, []);

  const routeInfo = useMemo(
    () => calcRoute(form.route.originName, form.route.destinationName),
    [form.route.originName, form.route.destinationName]
  );

  const set      = (key, val) => setForm((f) => ({ ...f, [key]: val }));
  const setRoute = (key, val) => setForm((f) => ({ ...f, route: { ...f.route, [key]: val } }));
  const swap     = () => setForm((f) => ({ ...f, route: { originName: f.route.destinationName, destinationName: f.route.originName } }));

  const valid = (() => {
    const { originName, destinationName } = form.route;
    const v = form.vehicle;
    return (
      originName && destinationName && originName !== destinationName &&
      form.startTime && new Date(form.startTime) > new Date() &&
      v.make && v.model && v.plateNumber && v.color
    );
  })();

  const handleSubmit = async () => {
    if (!valid) return toast.error("Please fill all required fields");
    setBusy(true);
    try {
      await createRide(form);
      toast.success("Ride created!");
      setTimeout(() => navigate("/app"), 1200);
    } catch (e) {
      toast.error(e.message || "Failed to create ride");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-bold text-black text-base">Offer a ride</h1>
          <p className="text-xs text-gray-400">Share your journey · earn & save CO₂</p>
        </div>
      </div>

      <div className="flex-1 px-4 py-5 max-w-lg mx-auto w-full pb-28">

        {/* Route */}
        <Section title="Route">
          <div className="bg-[#F6F6F6] rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-2.5 h-2.5 rounded-full bg-black flex-shrink-0" />
              <select value={form.route.originName} onChange={(e) => setRoute("originName", e.target.value)}
                className="flex-1 bg-transparent text-black font-medium text-sm outline-none">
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
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-sm bg-black flex-shrink-0" />
              <select value={form.route.destinationName} onChange={(e) => setRoute("destinationName", e.target.value)}
                className="flex-1 bg-transparent text-black font-medium text-sm outline-none">
                <option value="">Drop-off location</option>
                {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>

          {/* Route stats */}
          {routeInfo && (
            <div className="flex gap-4 mt-3 text-xs text-gray-500 px-1">
              <span>🛣 {routeInfo.distanceKm} km</span>
              <span>⏱ ~{routeInfo.durationMinutes} min</span>
              <span className="text-green-600">🌱 ~{(routeInfo.distanceKm * 0.12).toFixed(1)} kg CO₂ saved</span>
            </div>
          )}
        </Section>

        {/* Map preview */}
        {routeInfo && (
          <div className="mb-6 rounded-2xl overflow-hidden">
            <RouteMap
              originName={form.route.originName}
              destinationName={form.route.destinationName}
              distanceKm={routeInfo.distanceKm}
              durationMinutes={routeInfo.durationMinutes}
              height="200px"
            />
          </div>
        )}

        {/* Time + Seats */}
        <Section title="Schedule">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block mb-1">Departure</label>
              <input type="datetime-local" value={form.startTime}
                min={new Date().toISOString().slice(0, 16)}
                onChange={(e) => set("startTime", e.target.value)}
                className="uber-input text-sm" />
            </div>
            <div>
              <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block mb-1">Seats</label>
              <input type="number" min={1} max={8} value={form.seatsAvailable}
                onChange={(e) => set("seatsAvailable", e.target.value)}
                className="uber-input text-sm" />
            </div>
          </div>
        </Section>

        {/* Pricing */}
        <Section title="Pricing">
          <div className="flex gap-2 mb-3">
            {[
              { id: "per_seat",       label: "Per seat" },
              { id: "total_cost",     label: "Total" },
              { id: "distance_based", label: "Per km" },
            ].map((t) => (
              <button key={t.id} onClick={() => set("priceType", t.id)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border-2 transition-all
                  ${form.priceType === t.id ? "border-black bg-black text-white" : "border-gray-200 text-gray-600"}`}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            {form.priceType === "per_seat" && (
              <input type="number" placeholder="0" value={form.pricePerSeat}
                onChange={(e) => set("pricePerSeat", e.target.value)}
                className="uber-input pl-9 text-sm" />
            )}
            {form.priceType === "total_cost" && (
              <input type="number" placeholder="0" value={form.totalRideCost}
                onChange={(e) => set("totalRideCost", e.target.value)}
                className="uber-input pl-9 text-sm" />
            )}
            {form.priceType === "distance_based" && (
              <input type="number" placeholder="0" value={form.costPerKm}
                onChange={(e) => set("costPerKm", e.target.value)}
                className="uber-input pl-9 text-sm" />
            )}
          </div>
        </Section>

        {/* Vehicle — auto-filled from profile */}
        <Section title="Vehicle">
          {vehicleLoading ? (
            <div className="flex items-center gap-3 p-4 bg-[#F6F6F6] rounded-2xl">
              <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
              <span className="text-sm text-gray-400">Loading vehicle details…</span>
            </div>
          ) : hasVehicle ? (
            <div className="flex items-center gap-4 p-4 bg-[#F6F6F6] rounded-2xl">
              <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center flex-shrink-0">
                <Car className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-black text-sm">
                  {form.vehicle.make} {form.vehicle.model}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {form.vehicle.plateNumber} · {form.vehicle.color}
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs text-green-600 font-semibold">
                <CheckCircle className="w-3.5 h-3.5" /> From profile
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-700">No vehicle on file</p>
                <p className="text-xs text-red-500 mt-0.5">
                  Add your vehicle details in{" "}
                  <button onClick={() => navigate("/app/onboarding")}
                    className="underline font-semibold">Account Setup</button>{" "}
                  to create rides.
                </p>
              </div>
            </div>
          )}
        </Section>
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t px-4 py-4">
        <div className="max-w-lg mx-auto">
          <button onClick={handleSubmit} disabled={busy || !valid}
            className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Car className="w-4 h-4" /> Publish ride</>}
          </button>
        </div>
      </div>
    </div>
  );
}
