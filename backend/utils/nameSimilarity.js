// Clean & normalize text
export const cleanText = (text) => {
  return text
    .toLowerCase()
    .replace(/\s+/g, "") // remove spaces
    .replace(/[^a-z0-9]/g, ""); // remove special chars
};

// Simple Levenshtein Distance
export const levenshtein = (a, b) => {
  const matrix = [];

  const s1 = cleanText(a);
  const s2 = cleanText(b);

  if (!s1 || !s2) return 0;

  for (let i = 0; i <= s1.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= s2.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + (s1[i - 1] === s2[j - 1] ? 0 : 1)
      );
    }
  }

  const maxLen = Math.max(s1.length, s2.length);
  const distance = matrix[s1.length][s2.length];

  return ((maxLen - distance) / maxLen) * 100; // return similarity percentage
};

// Main similarity check
export const isSimilar = (a, b, threshold = 70) => {
  const score = levenshtein(a, b);
  return score >= threshold;
};
