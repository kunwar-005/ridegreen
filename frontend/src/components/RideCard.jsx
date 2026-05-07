import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Pencil,
  Trash2,
  Car,
  Users,
  Clock,
  Leaf,
  Navigation,
  IndianRupee,
  PlayCircle,
  StopCircle,
  XCircle,
} from "lucide-react";
import { startRide, endRide, completeRide, deleteRide } from "../api/rideAPI";
import { toast } from "react-toastify";

const RideCard = ({ ride, showActions, type = "offered" }) => {
  const navigate = useNavigate();

  const handleStartRide = async () => {
    try {
      await startRide(ride._id);
      toast.success("🚗 Ride started!");
      window.location.reload();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to start ride");
    }
  };

  const handleEndRide = async () => {
    try {
      await endRide(ride._id);
      toast.success("✅ Ride completed!");
      window.location.reload();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to end ride");
    }
  };

  const handleCancelRide = async () => {
    if (!window.confirm("Cancel this ride?")) return;

    try {
      await completeRide(ride._id, { cancel: true });
      toast.success("❌ Ride cancelled!");
      window.location.reload();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel ride");
    }
  };

  const handleDeleteRide = async () => {
    if (!window.confirm("Are you sure you want to delete this ride?")) return;

    try {
      await deleteRide(ride._id);
      toast.success("Ride deleted successfully!");
      window.location.reload();
    } catch (err) {
      toast.error("Failed to delete ride");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in_progress":
        return "bg-blue-100 text-blue-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-yellow-100 text-yellow-800";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "completed":
        return "Completed";
      case "in_progress":
        return "In Progress";
      case "cancelled":
        return "Cancelled";
      default:
        return "Scheduled";
    }
  };

  const getTimeDisplay = (startTime) => {
    if (!startTime) return "";

    // 👇 prevent JS from converting UTC → local
    const [datePart, timePartRaw] = startTime.split("T");
    const [year, month, day] = datePart.split("-");
    const [hour, minute] = timePartRaw.split(":");

    // Build fake date without timezone shift
    const date = new Date(`${year}-${month}-${day}T${hour}:${minute}`);

    const todayLocal = new Date();
    const isToday =
      Number(year) === todayLocal.getFullYear() &&
      Number(month) - 1 === todayLocal.getMonth() &&
      Number(day) === todayLocal.getDate();

    const timePart = date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    const datePartFormatted = date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

    return isToday ? `Today, ${timePart}` : `${datePartFormatted}, ${timePart}`;
  };

  const getPriceDisplay = () => {
    if (ride.pricePerSeat) return `₹${ride.pricePerSeat} per seat`;
    if (ride.totalRideCost) return `₹${ride.totalRideCost} total`;
    if (ride.costPerKm) return `₹${ride.costPerKm} per km`;
    return "Free";
  };

  // check bookings count
  const hasBookings = ride.bookings && ride.bookings.length > 0;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 overflow-hidden group">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 border-b border-blue-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg ${
                type === "offered" ? "bg-blue-500" : "bg-green-500"
              }`}
            >
              {type === "offered" ? (
                <Car className="w-4 h-4 text-white" />
              ) : (
                <Users className="w-4 h-4 text-white" />
              )}
            </div>

            <div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                  ride.status
                )}`}
              >
                {getStatusText(ride.status)}
              </span>
              <p className="text-xs text-gray-600 mt-1">
                {type === "offered" ? "You're driving" : "You're riding"}
              </p>
            </div>
          </div>

          {showActions &&
            !["cancelled", "completed", "matched", "booked"].includes(
              ride.status
            ) && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/app/edit-ride/${ride._id}`);
                }}
                className="opacity-0 group-hover:opacity-100 p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
              >
                <Pencil size={16} />
              </button>
            )}
        </div>
      </div>

      {/* Content */}
      <div
        onClick={() => navigate(`/app/ride/${ride._id}`)}
        className="p-5 cursor-pointer"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mb-1"></div>
              <div className="w-0.5 h-6 bg-gray-300"></div>
            </div>
            <div>
              <p className="text-sm text-gray-600">From</p>
              <p className="font-semibold text-gray-900">
                {ride.route.originName}
              </p>
            </div>
          </div>

          <Navigation className="w-4 h-4 text-gray-400" />

          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center">
              <div className="w-0.5 h-6 bg-gray-300 mb-1"></div>
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">To</p>
              <p className="font-semibold text-gray-900">
                {ride.route.destinationName}
              </p>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" />
            <div>
              <p className="text-xs text-gray-600">Time</p>
              <p className="text-sm font-medium text-gray-900">
                {getTimeDisplay(ride.startTime)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gray-400" />
            <div>
              <p className="text-xs text-gray-600">Seats</p>
              <p className="text-sm font-medium text-gray-900">
                {ride.seatsAvailable} available
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-gray-400" />
            <div>
              <p className="text-xs text-gray-600">Price</p>
              <p className="text-sm font-medium text-gray-900">
                {getPriceDisplay()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-gray-400" />
            <div>
              <p className="text-xs text-gray-600">CO₂ Saved</p>
              <p className="text-sm font-medium text-gray-900">
                {ride.estimatedCo2SavedKg || 2} kg
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      {showActions && (
        <div className="px-5 pb-4 border-t pt-4 space-y-2">
          {/* ONLY SHOW IF RIDE HAS BOOKINGS */}
          {hasBookings && (
            <>
              {/* START */}
              {ride.status === "open" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStartRide();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition"
                >
                  <PlayCircle size={16} /> Start Ride
                </button>
              )}

              {/* END */}
              {ride.status === "in_progress" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEndRide();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 transition"
                >
                  <StopCircle size={16} /> End Ride
                </button>
              )}

              {/* CANCEL */}
              {ride.status === "open" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCancelRide();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition"
                >
                  <XCircle size={16} /> Cancel Ride
                </button>
              )}
            </>
          )}

          {/* DELETE → only if NO bookings */}
          {!hasBookings && ride.status === "open" && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteRide();
              }}
              className="w-full flex items-center justify-center gap-2 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
            >
              <Trash2 size={16} /> Delete Ride
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default RideCard;
