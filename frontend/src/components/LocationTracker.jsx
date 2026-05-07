import { useEffect, useState, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Navigation, MapPin } from "lucide-react";
import { getRideLocation } from "../api/locationAPI";
import api from "../utils/api";
import websocketService from "../services/websocketService";
import { useAppSelector } from "../store/hooks";

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Custom icon for user location
const createUserIcon = (color = "blue") => {
  return L.divIcon({
    className: "custom-marker",
    html: `<div style="background-color: ${color}; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
};

const LocationTracker = ({ rideId, rideRoute, isActive = false }) => {
  const [locations, setLocations] = useState({});
  const [locationHistory, setLocationHistory] = useState([]);
  const [tracking, setTracking] = useState(false);
  const [watchId, setWatchId] = useState(null);
  const [center, setCenter] = useState([30.9010, 75.8573]); // Default: Ludhiana/GNDEC area
  const mapRef = useRef(null);
  const { user } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (rideRoute?.originName && rideRoute?.destinationName) {
      // Set center to origin
      // In a real app, you'd geocode the location names
      setCenter([28.7041, 77.1025]);
    }

    fetchLocations();

    // Join ride room for real-time updates
    if (websocketService.isConnected()) {
      websocketService.emit("join:ride", rideId);
    }

    // Listen for location updates
    const handleLocationUpdate = (data) => {
      const userId = data.userId || data.user?._id || data.user;
      if (userId) {
        setLocations((prev) => ({
          ...prev,
          [userId]: {
            latitude: data.latitude,
            longitude: data.longitude,
            heading: data.heading,
            speed: data.speed,
            userInfo: data.userInfo || data.user,
            timestamp: data.timestamp || new Date(),
          },
        }));
      }
    };

    if (websocketService.socket) {
      websocketService.socket.on("location:updated", handleLocationUpdate);
    }

    return () => {
      if (websocketService.socket) {
        websocketService.socket.off("location:updated", handleLocationUpdate);
      }
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
      if (websocketService.isConnected()) {
        websocketService.emit("leave:ride", rideId);
      }
    };
  }, [rideId]);

  const fetchLocations = async () => {
    try {
      const res = await getRideLocation(rideId);
      const locs = {};
      res.data.locations?.forEach((loc) => {
        if (loc._id) {
          locs[loc._id._id || loc._id] = {
            latitude: loc.latitude,
            longitude: loc.longitude,
            heading: loc.heading,
            speed: loc.speed,
            userInfo: loc._id,
            timestamp: loc.timestamp,
          };
        }
      });
      setLocations(locs);
    } catch (error) {
      console.error("Failed to fetch locations:", error);
    }
  };

  const startTracking = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    setTracking(true);

    const options = {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 0,
    };

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy, heading, speed } = position.coords;

        // Update location via API
        api
          .post(`/location/ride/${rideId}`, {
            latitude,
            longitude,
            accuracy,
            heading: heading || null,
            speed: speed || null,
          })
          .catch((error) => {
            console.error("Failed to update location:", error);
          });

        // Update local state
        setLocations((prev) => ({
          ...prev,
          [user.userId]: {
            latitude,
            longitude,
            heading: heading || null,
            speed: speed || null,
            userInfo: user,
            timestamp: new Date(),
          },
        }));

        // Center map on user location
        if (mapRef.current) {
          mapRef.current.setView([latitude, longitude], 15);
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        alert("Failed to get location. Please enable location permissions.");
        setTracking(false);
      },
      options
    );

    setWatchId(id);
  };

  const stopTracking = () => {
    if (watchId) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
    setTracking(false);
  };

  // Convert locations to array for rendering
  const locationArray = Object.entries(locations)
    .filter(([_, loc]) => loc.latitude && loc.longitude)
    .map(([userId, loc]) => ({
      userId,
      ...loc,
    }));

  // Create polyline from location history
  const polylinePositions = locationHistory.map((loc) => [
    loc.latitude,
    loc.longitude,
  ]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-green-50">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-green-600" />
            <h3 className="font-semibold text-gray-900">Live Location Tracking</h3>
          </div>
          {isActive && (
            <button
              onClick={tracking ? stopTracking : startTracking}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                tracking
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "bg-green-600 text-white hover:bg-green-700"
              }`}
            >
              {tracking ? (
                <>
                  <Navigation className="w-4 h-4 inline mr-2" />
                  Stop Tracking
                </>
              ) : (
                <>
                  <Navigation className="w-4 h-4 inline mr-2" />
                  Start Tracking
                </>
              )}
            </button>
          )}
        </div>

        {/* Map */}
        <div className="h-96 w-full">
          <MapContainer
            center={center}
            zoom={13}
            style={{ height: "100%", width: "100%" }}
            ref={mapRef}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Origin Marker */}
            {rideRoute?.originName && (
              <Marker position={center}>
                <Popup>
                  <div className="font-semibold">Origin: {rideRoute.originName}</div>
                </Popup>
              </Marker>
            )}

            {/* User Location Markers */}
            {locationArray.map((loc) => {
              const userName =
                loc.userInfo?.name?.first ||
                loc.userInfo?.name ||
                "Unknown";
              const isCurrentUser = String(loc.userId) === String(user?.userId);
              const color = isCurrentUser ? "#10b981" : "#3b82f6";

              return (
                <Marker
                  key={loc.userId}
                  position={[loc.latitude, loc.longitude]}
                  icon={createUserIcon(color)}
                >
                  <Popup>
                    <div>
                      <div className="font-semibold">{userName}</div>
                      {loc.speed && (
                        <div className="text-sm text-gray-600">
                          Speed: {(loc.speed * 3.6).toFixed(1)} km/h
                        </div>
                      )}
                      {loc.timestamp && (
                        <div className="text-xs text-gray-500">
                          {new Date(loc.timestamp).toLocaleTimeString()}
                        </div>
                      )}
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {/* Location History Polyline */}
            {polylinePositions.length > 1 && (
              <Polyline
                positions={polylinePositions}
                color="#10b981"
                weight={3}
                opacity={0.7}
              />
            )}
          </MapContainer>
        </div>
      </div>

      {/* Location List */}
      {locationArray.length > 0 && (
        <div className="bg-white rounded-lg shadow border border-gray-200 p-4">
          <h4 className="font-semibold mb-3">Participants</h4>
          <div className="space-y-2">
            {locationArray.map((loc) => {
              const userName =
                loc.userInfo?.name?.first ||
                loc.userInfo?.name ||
                "Unknown";
              const isCurrentUser = String(loc.userId) === String(user?.userId);

              return (
                <div
                  key={loc.userId}
                  className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        isCurrentUser ? "bg-green-600" : "bg-blue-600"
                      }`}
                    />
                    <span className="font-medium">{userName}</span>
                    {isCurrentUser && (
                      <span className="text-xs text-gray-500">(You)</span>
                    )}
                  </div>
                  {loc.timestamp && (
                    <span className="text-xs text-gray-500">
                      {new Date(loc.timestamp).toLocaleTimeString()}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default LocationTracker;

