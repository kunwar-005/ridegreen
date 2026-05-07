/**
 * RouteMap.jsx
 * Interactive Leaflet map showing the full GNDEC commute corridor.
 * Highlights the selected origin → destination segment with ETA.
 */
import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet default icon paths broken by bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Real GPS coordinates for each stop on the GNDEC corridor
const STOP_COORDS = {
  "Govindgarh":        [30.5012, 76.5200],
  "Chawapail":         [30.5580, 76.6100],
  "Samrala":           [30.8400, 76.1900],
  "Fatehgarh Sahib":   [30.6480, 76.3900],
  "Khanna":            [30.7050, 76.2200],
  "Sahnewal":          [30.8600, 75.9500],
  "Ludhiana":          [30.9010, 75.8573],
  "Jalandhar":         [31.3260, 75.5762],
};

const ROUTE_ORDER = [
  "Govindgarh", "Chawapail", "Samrala", "Fatehgarh Sahib",
  "Khanna", "Sahnewal", "Ludhiana", "Jalandhar",
];

const createStopIcon = (color, size = 14) =>
  L.divIcon({
    className: "",
    html: `<div style="background:${color};width:${size}px;height:${size}px;border-radius:50%;border:2.5px solid white;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

const originIcon = createStopIcon("#22c55e", 18);
const destIcon   = createStopIcon("#ef4444", 18);
const stopIcon   = createStopIcon("#94a3b8", 12);

// Auto-fit map bounds to the active route segment
function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length >= 2) {
      map.fitBounds(positions, { padding: [40, 40] });
    }
  }, [positions, map]);
  return null;
}

/**
 * Props:
 *  originName      — string, e.g. "Khanna"
 *  destinationName — string, e.g. "Ludhiana"
 *  distanceKm      — number
 *  durationMinutes — number
 *  height          — CSS string, default "320px"
 */
const RouteMap = ({ originName, destinationName, distanceKm, durationMinutes, height = "320px" }) => {
  const startIdx = ROUTE_ORDER.indexOf(originName);
  const endIdx   = ROUTE_ORDER.indexOf(destinationName);

  const validRoute = startIdx !== -1 && endIdx !== -1 && startIdx !== endIdx;
  const from = Math.min(startIdx, endIdx);
  const to   = Math.max(startIdx, endIdx);

  // All stops on the active segment
  const segmentStops = validRoute ? ROUTE_ORDER.slice(from, to + 1) : [];
  const segmentCoords = segmentStops
    .map((s) => STOP_COORDS[s])
    .filter(Boolean);

  // Full corridor (dimmed)
  const fullCorridor = ROUTE_ORDER.map((s) => STOP_COORDS[s]).filter(Boolean);

  const center = segmentCoords.length
    ? segmentCoords[Math.floor(segmentCoords.length / 2)]
    : [30.9010, 75.8573];

  return (
    <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-md">
      {/* ETA bar */}
      {validRoute && (
        <div className="flex items-center justify-between px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-500 text-white text-sm font-medium">
          <span>📍 {originName} → {destinationName}</span>
          <span className="flex gap-4">
            {distanceKm && <span>🛣 {Number(distanceKm).toFixed(1)} km</span>}
            {durationMinutes && <span>⏱ ~{durationMinutes} min</span>}
          </span>
        </div>
      )}

      <MapContainer
        center={center}
        zoom={9}
        style={{ height, width: "100%" }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Full corridor — dimmed grey */}
        <Polyline positions={fullCorridor} color="#cbd5e1" weight={3} opacity={0.5} dashArray="6 4" />

        {/* Active segment — green */}
        {segmentCoords.length >= 2 && (
          <Polyline positions={segmentCoords} color="#16a34a" weight={5} opacity={0.85} />
        )}

        {/* All corridor stop markers */}
        {ROUTE_ORDER.map((stop) => {
          const coords = STOP_COORDS[stop];
          if (!coords) return null;
          const isOrigin = stop === originName;
          const isDest   = stop === destinationName;
          const icon     = isOrigin ? originIcon : isDest ? destIcon : stopIcon;

          return (
            <Marker key={stop} position={coords} icon={icon}>
              <Popup>
                <div className="text-sm font-semibold">{stop}</div>
                {isOrigin && <div className="text-green-600 text-xs">Pickup</div>}
                {isDest   && <div className="text-red-500 text-xs">Drop-off</div>}
              </Popup>
            </Marker>
          );
        })}

        {segmentCoords.length >= 2 && <FitBounds positions={segmentCoords} />}
      </MapContainer>
    </div>
  );
};

export default RouteMap;
