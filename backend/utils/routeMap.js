/**
 * routeMap.js — re-exports from routeUtils for backward compatibility.
 * matchController and co2Controller import from here.
 */
export {
  ROUTE_ORDER,
  ROUTE_DISTANCES,
  normalizeName,
  getRouteIndex,
  calculateFixedRouteDistance,
} from "./routeUtils.js";
