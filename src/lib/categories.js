export const BASE_CATEGORIES = Object.freeze([
  "Other",
  "Work Knowledge",
  "Human being and development",
  "Mind, character and emotions",
  "Human actions and habilities",
  "Food and daily needs",
  "Home and practical life",
  "Free time, body and health",
  "Society",
  "The world",
  "Geopolitics",
  "Economic activity",
  "Science and technologie",
  "Art and culture",
  "Time",
  "Notions",
  "Phrasal verbs",
  "Idioms",
]);

export function mergeCategories(words = []) {
  const seen = new Set(BASE_CATEGORIES);
  const extras = [];

  if (Array.isArray(words)) {
    for (const word of words) {
      const raw = typeof word?.category === "string" ? word.category.trim() : "";
      if (raw && !seen.has(raw)) {
        seen.add(raw);
        extras.push(raw);
      }
    }
  }

  extras.sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }));
  return [...BASE_CATEGORIES, ...extras];
}
