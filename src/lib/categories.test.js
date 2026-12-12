import { describe, it, expect } from "vitest";
import { BASE_CATEGORIES, mergeCategories } from "./categories";

describe("categories", () => {
  it("contains the 16 original categories plus Phrasal verbs and Idioms", () => {
    expect(BASE_CATEGORIES).toHaveLength(18);
    expect(BASE_CATEGORIES).toContain("Other");
    expect(BASE_CATEGORIES).toContain("Work Knowledge");
    expect(BASE_CATEGORIES).toContain("Human actions and habilities");
    expect(BASE_CATEGORIES).toContain("Science and technologie");
    expect(BASE_CATEGORIES).toContain("Phrasal verbs");
    expect(BASE_CATEGORIES).toContain("Idioms");
  });

  it("merges legacy categories from database words without duplicates", () => {
    const words = [
      { category: "Society" },
      { category: "Custom Legacy" },
      { category: "Custom Legacy" },
      { category: "  Travel  " },
      { category: "" },
      { category: null },
      {},
    ];

    const merged = mergeCategories(words);
    expect(merged.slice(0, BASE_CATEGORIES.length)).toEqual([...BASE_CATEGORIES]);
    expect(merged.slice(BASE_CATEGORIES.length)).toEqual([
      "Custom Legacy",
      "Travel",
    ]);
    expect(new Set(merged).size).toBe(merged.length);
  });

  it("returns base categories cleanly when words list is empty or missing", () => {
    expect(mergeCategories([])).toEqual([...BASE_CATEGORIES]);
    expect(mergeCategories()).toEqual([...BASE_CATEGORIES]);
  });
});
