/**
 * UpdateVehicle.jsx — Edit vehicle details and re-upload driving license.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getOnboardingStatus, updateVehicleDetails } from "../api/onboardingAPI";
import { useDispatch } from "react-redux";
import { updateUser } from "../store/slices/authSlice";
import { toast } from "react-toastify";
import {
  ArrowLeft, Car, Upload, Loader2, CheckCircle, Save,
} from "lucide-react";

const DropZone = ({ file, preview, onChange, label, existingUrl }) => (
  <label className="block w-full border-2 border-dashed border-gray-200 rounded-2xl p-5
    text-center cursor-pointer hover:border-black transition-colors">
    {preview ? (
      <img src={preview} alt="preview" className="max-h-36 object-contain mx-auto rounded-xl mb-2" />
    ) : existingUrl ? (
      <div className="flex flex-col items-center gap-2">
        <CheckCircle className="w-8 h-8 text-green-500" />
        <p className="text-sm text-green-600 font-medium">License uploaded</p>
        <p className="text-xs text-gray-400">Tap to replace</p>
      </div>
    ) : (
      <Upload className="w-7 h-7 text-gray-400 mx-auto mb-2" />
    )}
    <p className="text-sm text-gray-600 font-medium mt-1">
      {file ? file.name : existingUrl ? "" : label}
    </p>
    {!existingUrl && !file && (
      <p className="text-xs text-gray-400 mt-1">JPG, PNG or PDF · max 5 MB</p>
    )}
    <input type="file" accept="image/*,.pdf" className="hidden" onChange={onChange} />
  </label>
);

export default function UpdateVehicle() {
  const navigate  = useNavigate();
  const dispatch  = useDispatch();
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [vehicle, setVehicle]   = useState({ make: "", model: "", plateNumber: "", color: "" });
  const [licFile, setLicFile]   = useState(null);
  const [licPreview, setLicPreview] = useState(null);
  const [existingLicUrl, setExistingLicUrl] = useState(null);

  useEffect(() => {
    getOnboardingStatus()
      .then((r) => {
        const s = r.data.steps;
        if (s.vehicleDetails) setVehicle(s.vehicleDetails);
        if (s.drivingLicenseUploaded) setExistingLicUrl(true);
      })
      .catch(() => toast.error("Failed to load vehicle details"))
      .finally(() => setLoading(false));
  }, []);

  const handleLicFile = (e) => {
    const f = e.target.files[0]; if (!f) return;
    setLicFile(f);
    setLicPreview(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
  };

  const handleSave = async () => {
    const { make, model, plateNumber, color } = vehicle;
    if (!make || !model || !plateNumber || !color)
      return toast.error("Fill all vehicle fields");
    if (!licFile && !existingLicUrl)
      return toast.error("Upload your Driving License");

    setSaving(true);
    try {
      await updateVehicleDetails(vehicle, licFile);
      dispatch(updateUser({ hasValidVehicleDocs: true }));
      toast.success("Vehicle details updated");
      navigate(-1);
    } catch (e) {
      toast.error(e.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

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
        <h1 className="font-bold text-black text-base">Vehicle Details</h1>
      </div>

      <div className="flex-1 max-w-sm mx-auto w-full px-6 py-6 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-black mb-1">Update vehicle</h2>
          <p className="text-sm text-gray-500">Keep your vehicle info up to date</p>
        </div>

        {/* Vehicle fields */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { key: "make",        placeholder: "Make  (Honda)" },
            { key: "model",       placeholder: "Model  (Activa)" },
            { key: "plateNumber", placeholder: "Plate  (PB10-AB-1234)" },
            { key: "color",       placeholder: "Color  (White)" },
          ].map(({ key, placeholder }) => (
            <input
              key={key}
              type="text"
              placeholder={placeholder}
              value={vehicle[key]}
              onChange={(e) => setVehicle({ ...vehicle, [key]: e.target.value })}
              className="uber-input"
            />
          ))}
        </div>

        {/* Current vehicle summary */}
        {vehicle.make && (
          <div className="flex items-center gap-3 p-4 bg-[#F6F6F6] rounded-2xl">
            <Car className="w-5 h-5 text-gray-500 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-black">
                {vehicle.make} {vehicle.model}
              </p>
              <p className="text-xs text-gray-500">
                {vehicle.plateNumber} · {vehicle.color}
              </p>
            </div>
          </div>
        )}

        {/* Driving license */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Driving License
          </p>
          <DropZone
            file={licFile}
            preview={licPreview}
            onChange={handleLicFile}
            label="Tap to upload Driving License"
            existingUrl={existingLicUrl}
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="uber-btn flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {saving
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <><Save className="w-4 h-4" /> Save changes</>}
        </button>
      </div>
    </div>
  );
}
