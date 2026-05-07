/**
 * geoCoordinates.js
 * Real GPS coordinates for each stop on the GNDEC commute corridor.
 * Used for Leaflet map rendering and ETA calculations.
 */

export const STOP_COORDINATES = {
  Govindgarh:      { lat: 30.5012, lng: 76.5200 },
  Chawapail:       { lat: 30.5580, lng: 76.6100 },
  Samrala:         { lat: 30.8400, lng: 76.1900 },
  "Fatehgarh Sahib": { lat: 30.6480, lng: 76.3900 },
  Khanna:          { lat: 30.7050, lng: 76.2200 },
  Sahnewal:        { lat: 30.8600, lng: 75.9500 },
  Ludhiana:        { lat: 30.9010, lng: 75.8573 },
  Jalandhar:       { lat: 31.3260, lng: 75.5762 },
  // GNDEC campus itself
  "GNDEC":         { lat: 30.9010, lng: 75.8573 },
};

/**
 * Returns [lat, lng] for a stop name, or null if not found.
 */
export const getCoords = (stopName) => {
  const entry = STOP_COORDINATES[stopName];
  if (!entry) return null;
  return [entry.lat, entry.lng];
};

/**
 * Returns the full ordered list of stops with coordinates.
 */
export const getRouteWithCoords = (originName, destinationName) => {
  const ROUTE_ORDER = [
    "Govindgarh",
    "Chawapail",
    "Samrala",
    "Fatehgarh Sahib",
    "Khanna",
    "Sahnewal",
    "Ludhiana",
    "Jalandhar",
  ];

  const startIdx = ROUTE_ORDER.indexOf(originName);
  const endIdx = ROUTE_ORDER.indexOf(destinationName);

  if (startIdx === -1 || endIdx === -1) return [];

  const from = Math.min(startIdx, endIdx);
  const to = Math.max(startIdx, endIdx);

  return ROUTE_ORDER.slice(from, to + 1).map((stop) => ({
    name: stop,
    coords: STOP_COORDINATES[stop] || null,
  }));
};
