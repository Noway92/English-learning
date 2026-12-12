import { describe, it, expect } from "vitest";
import { PHRASAL_VERBS } from "./phrasalVerbs";
import { GRAMMAR_TOPICS, GRAMMAR_DRILLS } from "./grammarDrills";

const VALID_LEVELS = new Set(["B1", "B2", "C1"]);
const VALID_KINDS = new Set(["phrasal_verb", "idiom"]);

function normalize(value) {
  return String(value).trim().toLowerCase();
}

describe("PHRASAL_VERBS curated pack", () => {
  it("contains 50 curated entries spanning B1–C1 and both phrasal verbs & idioms", () => {
    expect(PHRASAL_VERBS).toHaveLength(50);

    const levels = new Set(PHRASAL_VERBS.map((item) => item.level));
    expect(levels).toEqual(VALID_LEVELS);

    const phrasalCount = PHRASAL_VERBS.filter(
      (item) => item.kind === "phrasal_verb"
    ).length;
    const idiomCount = PHRASAL_VERBS.filter(
      (item) => item.kind === "idiom"
    ).length;
    expect(phrasalCount).toBe(35);
    expect(idiomCount).toBe(15);
  });

  it("has strictly unique stable string IDs and unique expressions", () => {
    const ids = new Set();
    const expressions = new Set();

    for (const item of PHRASAL_VERBS) {
      expect(typeof item.id).toBe("string");
      expect(item.id).toMatch(/^(pv|id)-[a-z0-9-]+$/);
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);

      const normalizedExpr = normalize(item.expression);
      expect(normalizedExpr.length).toBeGreaterThan(0);
      expect(expressions.has(normalizedExpr)).toBe(false);
      expressions.add(normalizedExpr);
    }
  });

  it("validates required fields, levels, kinds, and 3 distinct distractors per entry", () => {
    for (const item of PHRASAL_VERBS) {
      expect(VALID_KINDS.has(item.kind)).toBe(true);
      expect(VALID_LEVELS.has(item.level)).toBe(true);

      for (const field of [
        "expression",
        "french",
        "example_en",
        "example_fr",
        "note",
      ]) {
        expect(typeof item[field]).toBe("string");
        expect(item[field].trim().length).toBeGreaterThan(0);
      }

      expect(Array.isArray(item.distractors)).toBe(true);
      expect(item.distractors).toHaveLength(3);

      const frenchNorm = normalize(item.french);
      const distractorSet = new Set();
      for (const distractor of item.distractors) {
        expect(typeof distractor).toBe("string");
        const norm = normalize(distractor);
        expect(norm.length).toBeGreaterThan(0);
        expect(norm).not.toBe(frenchNorm);
        expect(distractorSet.has(norm)).toBe(false);
        distractorSet.add(norm);
      }
    }
  });
});

describe("GRAMMAR_DRILLS curated pack", () => {
  it("defines 6 valid topics and 48 questions (8 per topic) spanning B1–C1", () => {
    expect(GRAMMAR_TOPICS).toHaveLength(6);
    expect(GRAMMAR_DRILLS).toHaveLength(48);

    const topicIds = new Set();
    for (const topic of GRAMMAR_TOPICS) {
      expect(typeof topic.id).toBe("string");
      expect(topic.id.trim().length).toBeGreaterThan(0);
      expect(topicIds.has(topic.id)).toBe(false);
      topicIds.add(topic.id);

      expect(typeof topic.label).toBe("string");
      expect(topic.label.trim().length).toBeGreaterThan(0);
      expect(typeof topic.description).toBe("string");
      expect(topic.description.trim().length).toBeGreaterThan(0);
    }

    for (const topic of GRAMMAR_TOPICS) {
      const count = GRAMMAR_DRILLS.filter((q) => q.topic === topic.id).length;
      expect(count).toBe(8);
    }

    const levels = new Set(GRAMMAR_DRILLS.map((q) => q.level));
    expect(levels).toEqual(VALID_LEVELS);
  });

  it("has strictly unique stable string IDs", () => {
    const ids = new Set();
    for (const q of GRAMMAR_DRILLS) {
      expect(typeof q.id).toBe("string");
      expect(q.id).toMatch(/^gr-[a-z0-9-]+$/);
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
    }
  });

  it("validates required fields, topics, levels, unique choices, and valid answerIndex", () => {
    const validTopics = new Set(GRAMMAR_TOPICS.map((t) => t.id));

    for (const q of GRAMMAR_DRILLS) {
      expect(validTopics.has(q.topic)).toBe(true);
      expect(VALID_LEVELS.has(q.level)).toBe(true);

      expect(typeof q.prompt).toBe("string");
      expect(q.prompt.trim().length).toBeGreaterThan(0);
      expect(typeof q.explanation_fr).toBe("string");
      expect(q.explanation_fr.trim().length).toBeGreaterThan(0);

      expect(Array.isArray(q.choices)).toBe(true);
      expect(q.choices.length).toBeGreaterThanOrEqual(3);
      expect(q.choices.length).toBeLessThanOrEqual(4);

      const seenChoices = new Set();
      for (const choice of q.choices) {
        expect(typeof choice).toBe("string");
        const norm = normalize(choice);
        expect(norm.length).toBeGreaterThan(0);
        expect(seenChoices.has(norm)).toBe(false);
        seenChoices.add(norm);
      }

      expect(Number.isInteger(q.answerIndex)).toBe(true);
      expect(q.answerIndex).toBeGreaterThanOrEqual(0);
      expect(q.answerIndex).toBeLessThan(q.choices.length);
    }
  });
});
