export const ROUTE_ORDER = [
  "Govindgarh",
  "Chawapail",
  "Samrala",
  "Fatehgarh Sahib",
  "Khanna",
  "Sahnewal",
  "Ludhiana",
  "Jalandhar",
];

export const ROUTE_DISTANCES = [
  21500, // Govindgarh → Chawapail
  12300, // Chawapail → Samrala
  38900, // Samrala → Fatehgarh Sahib
  23200, // Fatehgarh Sahib → Khanna
  27900, // Khanna → Sahnewal
  13100, // Sahnewal → Ludhiana
  61300, // Ludhiana → Jalandhar
];

// Normalize string
export const normalizeName = (name) =>
  name
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[^a-z]/g, "");

// Get index of a location in route list
export const getRouteIndex = (place) => {
  const norm = normalizeName(place);

  for (let i = 0; i < ROUTE_ORDER.length; i++) {
    if (normalizeName(ROUTE_ORDER[i]) === norm) {
      return i;
    }
  }
  return -1;
};

export const calculateFixedRouteDistance = (origin, destination) => {
  const startIdx = getRouteIndex(origin);
  const endIdx = getRouteIndex(destination);

  // Invalid route handling
  if (startIdx === -1 || endIdx === -1) {
    return {
      distanceMeters: 0,
      distanceKm: 0,
      durationSeconds: 0,
      durationMinutes: 0,
    };
  }

  // Ensure correct travel direction
  const from = Math.min(startIdx, endIdx);
  const to = Math.max(startIdx, endIdx);

  // Calculate total distance
  let distanceMeters = 0;
  for (let i = from; i < to; i++) {
    distanceMeters += ROUTE_DISTANCES[i];
  }

  const distanceKm = (distanceMeters / 1000).toFixed(2);

  // Average car speed: 40 km/h
  const avgSpeedMps = (40 * 1000) / 3600;
  const durationSeconds = Math.round(distanceMeters / avgSpeedMps);
  const durationMinutes = Math.round(durationSeconds / 60);

  return {
    distanceMeters,
    distanceKm,
    durationSeconds,
    durationMinutes,
  };
};
