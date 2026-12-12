import { describe, it, expect } from "vitest";
import { buildQcmOptions } from "./qcm";

const makeWord = (id, english, french, category = "Other") => ({
  id,
  english,
  french,
  category,
});

describe("qcm", () => {
  it("returns null when fewer than 4 distinct options are available", () => {
    const target = makeWord(1, "apple", "pomme", "Food and daily needs");
    const words = [target, makeWord(2, "pear", "poire", "Food and daily needs")];

    expect(buildQcmOptions(target, words, "en-to-fr")).toBeNull();
  });

  it("returns null when duplicate normalized translations reduce pool below 4", () => {
    const target = makeWord(1, "big", "grand", "Notions");
    const words = [
      target,
      makeWord(2, "large", "Grand !", "Notions"), // duplicate of target
      makeWord(3, "small", "petit", "Notions"),
      makeWord(4, "tiny", "Petit", "Notions"), // duplicate of small
      makeWord(5, "fast", "rapide", "Notions"),
    ];

    expect(buildQcmOptions(target, words, "en-to-fr")).toBeNull();
  });

  it("prioritizes distractors from the same category", () => {
    const target = makeWord(1, "apple", "pomme", "Food and daily needs");
    const words = [
      target,
      makeWord(2, "bread", "pain", "Food and daily needs"),
      makeWord(3, "cheese", "fromage", "Food and daily needs"),
      makeWord(4, "water", "eau", "Food and daily needs"),
      makeWord(5, "war", "guerre", "Geopolitics"),
      makeWord(6, "state", "État", "Geopolitics"),
    ];

    const options = buildQcmOptions(target, words, "en-to-fr", () => 0.42);
    expect(options).toHaveLength(4);
    expect(options.filter((o) => o.isCorrect)).toHaveLength(1);
    expect(options.find((o) => o.isCorrect)?.label).toBe("pomme");

    const labels = options.map((o) => o.label).sort();
    expect(labels).toEqual(["eau", "fromage", "pain", "pomme"]);
  });

  it("falls back to other categories when same category has fewer than 3 distractors", () => {
    const target = makeWord(1, "apple", "pomme", "Food and daily needs");
    const words = [
      target,
      makeWord(2, "bread", "pain", "Food and daily needs"),
      makeWord(3, "war", "guerre", "Geopolitics"),
      makeWord(4, "time", "temps", "Time"),
      makeWord(5, "art", "art", "Art and culture"),
    ];

    const options = buildQcmOptions(target, words, "en-to-fr", () => 0.1);
    expect(options).toHaveLength(4);
    const labels = options.map((o) => o.label);
    expect(labels).toContain("pomme");
    expect(labels).toContain("pain");
    expect(new Set(labels).size).toBe(4);
  });

  it("supports fr-to-en direction", () => {
    const target = makeWord(1, "apple", "pomme", "Food and daily needs");
    const words = [
      target,
      makeWord(2, "bread", "pain", "Food and daily needs"),
      makeWord(3, "cheese", "fromage", "Food and daily needs"),
      makeWord(4, "water", "eau", "Food and daily needs"),
    ];

    const options = buildQcmOptions(target, words, "fr-to-en", () => 0.25);
    expect(options).toHaveLength(4);
    expect(options.find((o) => o.isCorrect)?.label).toBe("apple");
    expect(options.map((o) => o.label).sort()).toEqual([
      "apple",
      "bread",
      "cheese",
      "water",
    ]);
  });
});
