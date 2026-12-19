import { describe, it, expect } from "vitest";
import { findPackEntry } from "../data/toeicPack";
import { SINGLE_PARTS, TOEIC_UNITS } from "../data/toeicBank";
import {
  EXAMS,
  PARTS,
  SCOPES,
  UNITS_PER_EXAM,
  buildExam,
  examDurationSeconds,
  examStats,
  formatClock,
  scoreExam,
  unitIdsOf,
} from "./toeicExam";

function allQuestions() {
  const result = [];
  for (const part of PARTS) {
    for (const unit of TOEIC_UNITS[part]) {
      if (SINGLE_PARTS.includes(part)) result.push({ part, question: unit });
      else for (const question of unit.questions) result.push({ part, question });
    }
  }
  return result;
}

function seeded(seed = 1) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

describe("TOEIC bank", () => {
  it("has unique ids and well-formed questions for every part", () => {
    const ids = new Set();
    for (const { part, question } of allQuestions()) {
      expect(ids.has(question.id), question.id).toBe(false);
      ids.add(question.id);

      expect(question.prompt.trim().length).toBeGreaterThan(0);
      expect(question.explanation_fr.trim().length).toBeGreaterThan(0);
      expect(question.choices).toHaveLength(part === 2 ? 3 : 4);
      expect(new Set(question.choices.map((c) => c.toLowerCase())).size).toBe(
        question.choices.length
      );
      expect(question.answerIndex).toBeGreaterThanOrEqual(0);
      expect(question.answerIndex).toBeLessThan(question.choices.length);
    }
  });

  it("links each `word` to an entry of the TOEIC pack", () => {
    for (const { question } of allQuestions()) {
      if (question.word) {
        expect(findPackEntry(question.word), question.id).toBeTruthy();
      }
    }
  });

  it("Part 5 prompts have one blank; Part 6 markers match the questions", () => {
    for (const question of TOEIC_UNITS[5]) {
      expect(question.prompt.split("___"), question.id).toHaveLength(2);
    }
    for (const passage of TOEIC_UNITS[6]) {
      const markers = passage.text.match(/\[\d\]/g) ?? [];
      expect(markers, passage.id).toHaveLength(passage.questions.length);
      passage.questions.forEach((question, index) => {
        expect(question.prompt).toContain(`[${index + 1}]`);
        expect(markers[index]).toBe(`[${index + 1}]`);
      });
    }
  });

  it("listening scripts have speakers and text; Part 7 texts have questions", () => {
    for (const part of [3, 4]) {
      for (const script of TOEIC_UNITS[part]) {
        expect(script.questions, script.id).toHaveLength(3);
        expect(script.lines.length).toBeGreaterThan(1);
        for (const line of script.lines) {
          expect(["M", "W"]).toContain(line.speaker);
          expect(line.text.trim().length).toBeGreaterThan(0);
        }
      }
    }
    for (const passage of TOEIC_UNITS[7]) {
      expect(passage.questions.length, passage.id).toBe(3);
    }
  });

  it("gives each of the 5 fixed exams the same number of units per part", () => {
    for (const part of PARTS) {
      for (let exam = 1; exam <= 5; exam += 1) {
        const count = TOEIC_UNITS[part].filter((unit) => unit.exam === exam).length;
        expect(count, `part ${part} exam ${exam}`).toBe(UNITS_PER_EXAM[part]);
      }
    }
  });

  it("builds every exam around the pack vocabulary (>= 60% of questions linked)", () => {
    for (const exam of EXAMS.filter((e) => e.kind === "fixed")) {
      const built = buildExam(exam.id, "full");
      const linked = built.items.filter((item) => item.word).length;
      expect(linked / built.items.length, exam.id).toBeGreaterThanOrEqual(0.6);
    }
  });
});

describe("buildExam", () => {
  it("announces counts and durations that match the drawn exam", () => {
    for (const exam of EXAMS) {
      for (const scope of SCOPES) {
        const built = buildExam(exam.id, scope.id);
        const stats = examStats(scope.id);
        expect(built.items.length, `${exam.id} ${scope.id}`).toBe(stats.count);
        expect(examDurationSeconds(built.items)).toBe(stats.seconds);
      }
    }
    expect(buildExam("nope", "full")).toBeNull();
    expect(buildExam("ex1", "nope")).toBeNull();
  });

  it("keeps fixed exams identical in content and disjoint from each other", () => {
    const idsOf = (examId, seed) =>
      buildExam(examId, "full", { rng: seeded(seed) }).items.map((item) => item.id);

    expect([...idsOf("ex2", 1)].sort()).toEqual([...idsOf("ex2", 99)].sort());

    const seen = new Set();
    for (let n = 1; n <= 5; n += 1) {
      for (const id of idsOf(`ex${n}`, n)) {
        expect(seen.has(id), id).toBe(false);
        seen.add(id);
      }
    }
  });

  it("numbers questions and keeps one correct choice per question", () => {
    const exam = buildExam("ex1", "full");
    exam.items.forEach((item, index) => {
      expect(item.number).toBe(index + 1);
      expect(item.choices.filter((c) => c.isCorrect)).toHaveLength(1);
      expect(item.choices.find((c) => c.isCorrect).label).toBe(item.correctAnswer);
    });
  });

  it("prepares audio: Part 2 reads the question and lettered answers, Parts 3-4 the script", () => {
    const part2 = buildExam("ex1", "p2").items[0];
    expect(part2.hideChoiceText).toBe(true);
    expect(part2.audio).toHaveLength(4);
    expect(part2.audio[0].text).toBe(part2.prompt);
    expect(part2.audio[1].text.startsWith("A. ")).toBe(true);

    const part3 = buildExam("ex1", "p3").items[0];
    expect(part3.hideChoiceText).toBe(false);
    expect(part3.audio.length).toBeGreaterThan(1);
    expect(part3.passage.lines).toBe(part3.audio);

    expect(buildExam("ex1", "p5").items[0].audio).toBeNull();
  });

  it("draws unseen units first in the random mix", () => {
    const pool = TOEIC_UNITS[5];
    const seen = new Set(pool.slice(0, pool.length - UNITS_PER_EXAM[5]).map((u) => u.id));
    const mix = buildExam("mix", "p5", { seen });
    const drawn = new Set(unitIdsOf(mix.items));
    const expected = new Set(pool.slice(pool.length - UNITS_PER_EXAM[5]).map((u) => u.id));
    expect(drawn).toEqual(expected);
  });

  it("formats the clock", () => {
    expect(formatClock(75)).toBe("01:15");
    expect(formatClock(-3)).toBe("00:00");
  });
});

describe("scoreExam", () => {
  it("counts correct, unanswered and per-part results", () => {
    const exam = buildExam("ex3", "full");
    const total = exam.items.length;
    const answers = exam.items.map((item, index) => {
      if (index === 0) return null;
      const correct = item.choices.findIndex((c) => c.isCorrect);
      return index === 1 ? (correct + 1) % item.choices.length : correct;
    });

    const result = scoreExam(exam.items, answers);
    expect(result.total).toBe(total);
    expect(result.answered).toBe(total - 1);
    expect(result.correct).toBe(total - 2);
    expect(result.percent).toBe(Math.round(((total - 2) / total) * 100));
    expect(result.wrong).toHaveLength(2);
    expect(result.wrong[0].selected).toBeNull();
    expect(Object.keys(result.byPart).map(Number).sort()).toEqual([...PARTS]);
  });
});
