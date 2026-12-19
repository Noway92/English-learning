import { describe, it, expect } from "vitest";
import { buildCloze, buildClozeOptions, phraseVariants } from "./cloze";
import { TOEIC_PACK } from "../data/toeicPack";

function seeded(seed = 1) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

describe("phraseVariants", () => {
  it("strips 'to', grammar hints and splits slash variants", () => {
    expect(phraseVariants("to submit")).toEqual(["submit"]);
    expect(phraseVariants("despite / in spite of")).toEqual([
      "despite",
      "in spite of",
    ]);
    expect(phraseVariants("be responsible for + noun / -ing")).toEqual([
      "be responsible for",
    ]);
  });

  it("drops variants with placeholders", () => {
    expect(phraseVariants("neither A nor B")).toEqual([]);
    expect(phraseVariants("prevent someone from + -ing")).toEqual([]);
  });
});

describe("buildCloze", () => {
  it("blanks an exact word, case-insensitively", () => {
    const result = buildCloze({
      english: "however",
      example_en: "The plan is ambitious. However, funding is limited.",
    });
    expect(result).toMatchObject({ blank: "However", answer: "however" });
    expect(result.before).toBe("The plan is ambitious. ");
  });

  it("blanks a conjugated verb", () => {
    expect(
      buildCloze({
        english: "to submit",
        example_en: "She submitted the report.",
      })?.blank
    ).toBe("submitted");
    expect(
      buildCloze({ english: "to fall short of", example_en: "Revenue fell short of expectations." })
        ?.blank
    ).toBe("fell short of");
    expect(
      buildCloze({ english: "to be liable for", example_en: "The contractor is liable for any damage." })
        ?.blank
    ).toBe("is liable for");
  });

  it("does not match inside a longer word", () => {
    expect(
      buildCloze({ english: "while", example_en: "Meanwhile, the team worked late." })
    ).toBeNull();
  });

  it("returns null without usable example", () => {
    expect(buildCloze({ english: "approval", example_en: "" })).toBeNull();
    expect(buildCloze({ english: "approval", example_en: "Nothing here." })).toBeNull();
    expect(buildCloze({ english: "approval", example_en: "Approval." })).toBeNull();
  });
});

describe("buildClozeOptions", () => {
  const words = TOEIC_PACK.map((entry, index) => ({ id: index + 1, ...entry }));

  it("returns 4 distinct options with exactly one correct", () => {
    const target = words.find((w) => w.english === "however");
    const options = buildClozeOptions(target, words, seeded(7));
    expect(options).toHaveLength(4);
    expect(options.filter((o) => o.isCorrect)).toHaveLength(1);
    expect(new Set(options.map((o) => o.label)).size).toBe(4);
  });

  it("keeps distractors of the same kind and from other categories first", () => {
    const target = words.find((w) => w.english === "to submit");
    const options = buildClozeOptions(target, words, seeded(3));
    for (const option of options) {
      expect(option.label.startsWith("to ")).toBe(true);
    }
  });

  it("returns null when the lexicon is too small", () => {
    const small = words.slice(0, 3);
    expect(buildClozeOptions(small[0], small)).toBeNull();
  });
});

describe("TOEIC pack and the context mode", () => {
  it("has unique english keys and complete rows", () => {
    const keys = new Set();
    for (const entry of TOEIC_PACK) {
      const key = entry.english.toLowerCase();
      expect(keys.has(key)).toBe(false);
      keys.add(key);
      expect(entry.french.length).toBeGreaterThan(0);
      expect(entry.example_en.length).toBeGreaterThan(0);
      expect(entry.example_fr.length).toBeGreaterThan(0);
    }
  });

  it("makes at least 90% of the pack usable in the context mode", () => {
    const missing = TOEIC_PACK.filter((entry) => buildCloze(entry) === null).map(
      (entry) => entry.english
    );
    expect(missing).toEqual(
      expect.arrayContaining([
        "neither A nor B",
        "either A or B",
        "prevent someone from + -ing",
        "allow someone to + base verb",
      ])
    );
    expect(missing.length).toBeLessThanOrEqual(
      Math.floor(TOEIC_PACK.length * 0.1)
    );
  });
});
