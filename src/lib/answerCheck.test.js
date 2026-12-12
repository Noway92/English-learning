import { describe, it, expect } from "vitest";
import { normalizeAnswer, levenshtein, checkAnswer } from "./answerCheck";

describe("answerCheck", () => {
  it("normalizes accents, case, punctuation and extra spaces", () => {
    expect(normalizeAnswer("  Été,  chaud !  ")).toBe("ete chaud");
    expect(normalizeAnswer("Don’t worry.")).toBe("dont worry");
    expect(normalizeAnswer("well-known")).toBe("well known");
    expect(normalizeAnswer(null)).toBe("");
  });

  it("computes Levenshtein distances accurately", () => {
    expect(levenshtein("house", "house")).toBe(0);
    expect(levenshtein("in", "on")).toBe(1);
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(levenshtein("", "abc")).toBe(3);
  });

  it("rejects short words like 'in' vs 'on' at distance 1", () => {
    expect(checkAnswer("on", "in")).toEqual({
      status: "wrong",
      matchedVariant: null,
    });
    expect(checkAnswer("cut", "cat")).toEqual({
      status: "wrong",
      matchedVariant: null,
    });
    expect(checkAnswer("work", "word")).toEqual({
      status: "wrong",
      matchedVariant: null,
    });
  });

  it("applies proportional tolerance (dist <= 1 for len >= 5, dist <= 2 for len >= 9)", () => {
    // Length 5: 1 typo allowed
    expect(checkAnswer("houze", "house")).toEqual({
      status: "close",
      matchedVariant: "house",
    });
    // Length 5: 2 typos rejected
    expect(checkAnswer("hoxze", "house")).toEqual({
      status: "wrong",
      matchedVariant: null,
    });

    // Length 9: 2 typos allowed
    expect(checkAnswer("knwldge", "knowledge")).toEqual({
      status: "close",
      matchedVariant: "knowledge",
    });
    // Length 9: 3 typos rejected
    expect(checkAnswer("knwldgx", "knowledge")).toEqual({
      status: "wrong",
      matchedVariant: null,
    });
  });

  it("matches exact answers ignoring accents, case and punctuation", () => {
    expect(checkAnswer("a bientot", "À bientôt !")).toEqual({
      status: "exact",
      matchedVariant: "À bientôt !",
    });
  });

  it("supports multiple variants separated by '/' or ',' as well as full comma expressions", () => {
    expect(checkAnswer("automobile", "car / automobile")).toEqual({
      status: "exact",
      matchedVariant: "automobile",
    });
    expect(checkAnswer("large", "grand, large")).toEqual({
      status: "exact",
      matchedVariant: "large",
    });
    expect(checkAnswer("oui, bien sûr", "oui, bien sûr")).toEqual({
      status: "exact",
      matchedVariant: "oui, bien sûr",
    });
    expect(checkAnswer("automoble", "car / automobile")).toEqual({
      status: "close",
      matchedVariant: "automobile",
    });
  });

  it("returns wrong on blank input", () => {
    expect(checkAnswer("   ", "house")).toEqual({
      status: "wrong",
      matchedVariant: null,
    });
  });
});
