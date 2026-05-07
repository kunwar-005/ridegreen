import { ROUTE_ORDER, normalizeName } from "./routeUtils.js";
import { isSimilar } from "./nameSimilarity.js";

// Suggest closest valid city name
export const autoCorrectLocation = (input) => {
  const cleaned = normalizeName(input);

  let bestMatch = null;
  let bestScore = 0;

  for (const loc of ROUTE_ORDER) {
    const score = isSimilar(input, loc, 50); // return % similarity
    if (score > bestScore) {
      bestScore = score;
      bestMatch = loc;
    }
  }

  return bestMatch || input; // fallback to user text
};
