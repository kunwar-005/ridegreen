import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getRide, updateRide } from "../api/rideAPI";
import { toast } from "react-toastify";
import { ArrowLeft, Save, Loader2, IndianRupee, ArrowUpDown } from "lucide-react";

const LOCATIONS = ["Govindgarh","Chawapail","Samrala","Fatehgarh Sahib","Khanna","Sahnewal","Ludhiana","Jalandhar"];

const Section = ({ title, children }) => (
  <div className="mb-6">
    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">{title}</p>
    {children}
  </div>
);

export default function EditRide() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const [form,   setForm]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    getRide(id)
      .then((r) => setForm(r.data.ride))
      .catch(() => toast.error("Failed to load ride"))
      .finally(() => setLoading(false));
  }, [id]);

  const setRoute   = (k, v) => setForm((f) => ({ ...f, route:   { ...f.route,   [k]: v } }));
  const setVehicle = (k, v) => setForm((f) => ({ ...f, vehicle: { ...f.vehicle, [k]: v } }));
  const swap = () => setForm((f) => ({ ...f, route: { ...f.route, originName: f.route.destinationName, destinationName: f.route.originName } }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateRide(id, {
        startTime: form.startTime, route: form.route,
        seatsAvailable: form.seatsAvailable, priceType: form.priceType,
        pricePerSeat: form.pricePerSeat, totalRideCost: form.totalRideCost,
        costPerKm: form.costPerKm, vehicle: form.vehicle,
      });
      toast.success("Ride updated!");
      setTimeout(() => navigate("/app/ride-history"), 1000);
    } catch (e) {
      toast.error(e.message || "Update failed");
    } finally { setSaving(false); }
  };

  if (loading) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-black" />
    </div>
  );

  if (!form) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <p className="text-gray-500">Ride not found.</p>
    </div>
  );

  if (form.hasStarted) return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 text-center">
      <p className="font-bold text-black text-lg mb-2">Ride already started</p>
      <p className="text-gray-500 text-sm mb-6">You can't edit a ride that's in progress.</p>
      <button onClick={() => navigate(-1)} className="uber-btn max-w-xs w-full">Go back</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-black text-base">Edit ride</h1>
      </div>

      <form onSubmit={submit} className="flex-1 px-4 py-5 max-w-lg mx-auto w-full pb-28">

        {/* Route */}
        <Section title="Route">
          <div className="bg-[#F6F6F6] rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-2.5 h-2.5 rounded-full bg-black flex-shrink-0" />
              <select value={form.route.originName} onChange={(e) => setRoute("originName", e.target.value)}
                className="flex-1 bg-transparent text-black font-medium text-sm outline-none">
                <option value="">Pickup</option>
                {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-px h-5 bg-gray-300 ml-1" />
              <button type="button" onClick={swap} className="ml-auto p-1.5 bg-white rounded-lg shadow-sm border">
                <ArrowUpDown className="w-3.5 h-3.5 text-gray-500" />
              </button>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-sm bg-black flex-shrink-0" />
              <select value={form.route.destinationName} onChange={(e) => setRoute("destinationName", e.target.value)}
                className="flex-1 bg-transparent text-black font-medium text-sm outline-none">
                <option value="">Drop-off</option>
                {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>
        </Section>

        {/* Schedule */}
        <Section title="Schedule">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block mb-1">Departure</label>
              <input type="datetime-local" value={form.startTime?.slice(0, 16)}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="uber-input text-sm" />
            </div>
            <div>
              <label className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block mb-1">Seats</label>
              <input type="number" min={1} max={8} value={form.seatsAvailable}
                onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                className="uber-input text-sm" />
            </div>
          </div>
        </Section>

        {/* Pricing */}
        <Section title="Pricing">
          <div className="flex gap-2 mb-3">
            {[["per_seat","Per seat"],["total_cost","Total"],["distance_based","Per km"]].map(([id, label]) => (
              <button key={id} type="button" onClick={() => setForm({ ...form, priceType: id })}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border-2 transition-all
                  ${form.priceType === id ? "border-black bg-black text-white" : "border-gray-200 text-gray-600"}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="relative">
            <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            {form.priceType === "per_seat" && (
              <input type="number" value={form.pricePerSeat}
                onChange={(e) => setForm({ ...form, pricePerSeat: e.target.value })}
                className="uber-input pl-9 text-sm" />
            )}
            {form.priceType === "total_cost" && (
              <input type="number" value={form.totalRideCost}
                onChange={(e) => setForm({ ...form, totalRideCost: e.target.value })}
                className="uber-input pl-9 text-sm" />
            )}
            {form.priceType === "distance_based" && (
              <input type="number" value={form.costPerKm}
                onChange={(e) => setForm({ ...form, costPerKm: e.target.value })}
                className="uber-input pl-9 text-sm" />
            )}
          </div>
        </Section>

        {/* Vehicle */}
        <Section title="Vehicle">
          <div className="grid grid-cols-2 gap-3">
            {[["make","Make"],["model","Model"],["plateNumber","Plate No."],["color","Color"]].map(([k, ph]) => (
              <input key={k} placeholder={ph} value={form.vehicle?.[k] || ""}
                onChange={(e) => setVehicle(k, e.target.value)}
                className="uber-input text-sm" />
            ))}
          </div>
        </Section>
      </form>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t px-4 py-4">
        <div className="max-w-lg mx-auto">
          <button onClick={submit} disabled={saving}
            className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Save changes</>}
          </button>
        </div>
      </div>
    </div>
  );
}
