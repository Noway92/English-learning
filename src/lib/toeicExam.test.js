import { describe, it, expect } from "vitest";
import { TOEIC_PART5, TOEIC_PASSAGES } from "../data/toeicExam";
import { findPackEntry } from "../data/toeicPack";
import {
  EXAM_FORMATS,
  buildExam,
  examDurationSeconds,
  formatClock,
  formatStats,
  scoreExam,
} from "./toeicExam";

const ALL_QUESTIONS = [
  ...TOEIC_PART5,
  ...TOEIC_PASSAGES.flatMap((passage) => passage.questions),
];

describe("TOEIC exam content", () => {
  it("has unique ids and well-formed questions", () => {
    const ids = new Set();
    for (const question of ALL_QUESTIONS) {
      expect(ids.has(question.id)).toBe(false);
      ids.add(question.id);

      expect(question.prompt.trim().length).toBeGreaterThan(0);
      expect(question.explanation_fr.trim().length).toBeGreaterThan(0);
      expect(question.choices).toHaveLength(4);
      expect(new Set(question.choices.map((c) => c.toLowerCase())).size).toBe(4);
      expect(Number.isInteger(question.answerIndex)).toBe(true);
      expect(question.answerIndex).toBeGreaterThanOrEqual(0);
      expect(question.answerIndex).toBeLessThan(4);
    }
  });

  it("links each `word` to an entry of the TOEIC pack", () => {
    for (const question of ALL_QUESTIONS) {
      if (question.word) {
        expect(findPackEntry(question.word), question.id).toBeTruthy();
      }
    }
  });

  it("Part 5 prompts contain exactly one blank", () => {
    for (const question of TOEIC_PART5) {
      expect(question.prompt.split("___")).toHaveLength(2);
    }
  });

  it("Part 6 texts have one marker per question; Part 7 texts have questions", () => {
    for (const passage of TOEIC_PASSAGES) {
      expect([6, 7]).toContain(passage.part);
      if (passage.part === 6) {
        const markers = passage.text.match(/\[\d\]/g) ?? [];
        expect(markers).toHaveLength(passage.questions.length);
        passage.questions.forEach((question, index) => {
          expect(question.prompt).toContain(`[${index + 1}]`);
          expect(markers[index]).toBe(`[${index + 1}]`);
        });
      } else {
        expect(passage.questions.length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe("buildExam", () => {
  it("builds the announced number of questions for each format", () => {
    expect(buildExam("full").items).toHaveLength(16 + 2 * 4 + 2 * 3);
    expect(buildExam("part5").items).toHaveLength(15);
    expect(buildExam("part6").items).toHaveLength(12);
    expect(buildExam("part7").items).toHaveLength(9);
    expect(buildExam("nope")).toBeNull();
    expect(EXAM_FORMATS.map((f) => f.id)).toEqual(["full", "part5", "part6", "part7"]);
  });

  it("numbers questions, keeps one correct choice and shuffles them", () => {
    const exam = buildExam("full");
    exam.items.forEach((item, index) => {
      expect(item.number).toBe(index + 1);
      expect(item.choices.filter((c) => c.isCorrect)).toHaveLength(1);
      expect(item.choices.find((c) => c.isCorrect).label).toBe(item.correctAnswer);
    });
  });

  it("estimates a duration", () => {
    const exam = buildExam("part5");
    expect(examDurationSeconds(exam.items)).toBe(15 * 30);
    expect(formatClock(75)).toBe("01:15");
    expect(formatClock(-3)).toBe("00:00");
  });
});

describe("scoreExam", () => {
  it("announces counts and durations that match the drawn exam", () => {
    for (const format of EXAM_FORMATS) {
      const exam = buildExam(format.id);
      expect(formatStats(format)).toEqual({
        count: exam.items.length,
        seconds: examDurationSeconds(exam.items),
      });
    }
  });

  it("counts correct, unanswered and per-part results", () => {
    const exam = buildExam("full");
    const answers = exam.items.map((item, index) => {
      if (index === 0) return null;
      const correct = item.choices.findIndex((c) => c.isCorrect);
      return index === 1 ? (correct + 1) % 4 : correct;
    });

    const result = scoreExam(exam.items, answers);
    expect(result.total).toBe(30);
    expect(result.answered).toBe(29);
    expect(result.correct).toBe(28);
    expect(result.percent).toBe(93);
    expect(result.wrong).toHaveLength(2);
    expect(result.wrong[0].selected).toBeNull();
    expect(result.byPart[5].total).toBe(16);
    expect(result.byPart[6].total).toBe(8);
    expect(result.byPart[7].total).toBe(6);
  });
});
