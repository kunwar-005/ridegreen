import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchAvailableRides } from "../store/thunks/ridesThunks";
import { Car, Clock, Users, ArrowRight, Leaf, ArrowLeft, Loader2 } from "lucide-react";

const fmtTime = (t) => {
  if (!t) return "";
  const d = new Date(t);
  const today = new Date();
  const isToday = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  return isToday ? `Today · ${time}` : `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · ${time}`;
};

export default function AllAvailableRides() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const { availableRides, loading } = useSelector((s) => s.rides);

  useEffect(() => { dispatch(fetchAvailableRides()); }, [dispatch]);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-bold text-black text-base">Available rides</h1>
          <p className="text-xs text-gray-400">{availableRides.length} ride{availableRides.length !== 1 ? "s" : ""} right now</p>
        </div>
      </div>

      <div className="flex-1 px-4 py-4 max-w-lg mx-auto w-full">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-black" />
          </div>
        ) : availableRides.length === 0 ? (
          <div className="text-center py-16 fade-in">
            <Car className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="font-semibold text-gray-700">No rides available</p>
            <p className="text-sm text-gray-400 mt-1">Check back soon or create one</p>
            <button onClick={() => navigate("/app/create-ride")} className="uber-btn mt-6 max-w-xs mx-auto flex items-center justify-center gap-2">
              Offer a ride
            </button>
          </div>
        ) : (
          <div className="space-y-3 fade-in">
            {availableRides.map((ride) => (
              <button key={ride._id} onClick={() => navigate(`/app/ride/${ride._id}`)}
                className="w-full bg-white border border-gray-100 rounded-2xl p-4 text-left hover:border-black transition-colors shadow-card active:scale-[0.99]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    {/* Driver */}
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {ride.creator?.name?.first?.[0] || "?"}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-black">
                          {ride.creator?.name?.first} {ride.creator?.name?.last}
                        </p>
                        <p className="text-[10px] text-gray-400">
                          {ride.vehicle?.make} {ride.vehicle?.model}
                        </p>
                      </div>
                    </div>

                    {/* Route */}
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex flex-col items-center gap-0.5">
                        <div className="w-2 h-2 rounded-full bg-black" />
                        <div className="w-px h-3 bg-gray-300" />
                        <div className="w-2 h-2 rounded-sm bg-black" />
                      </div>
                      <div>
                        <p className="font-semibold text-black text-sm leading-tight">{ride.route.originName}</p>
                        <p className="font-semibold text-black text-sm leading-tight">{ride.route.destinationName}</p>
                      </div>
                    </div>

                    {/* Meta */}
                    <div className="flex gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{fmtTime(ride.startTime)}</span>
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" />{ride.seatsAvailable} seats</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <span className="font-bold text-black text-sm">
                      {ride.pricePerSeat ? `₹${ride.pricePerSeat}` : ride.totalRideCost ? `₹${ride.totalRideCost}` : "Free"}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-green-600 font-medium">
                      <Leaf className="w-3 h-3" /> Eco
                    </span>
                    <ArrowRight className="w-4 h-4 text-gray-300" />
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
