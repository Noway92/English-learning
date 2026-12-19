import {
  FIXED_EXAM_COUNT,
  SINGLE_PARTS,
  TOEIC_PART_LABELS,
  TOEIC_UNITS,
} from "../data/toeicBank";

export { TOEIC_PART_LABELS };

// Temps indicatif par question (secondes), calé sur le rythme du TOEIC ; en écoute il inclut la lecture audio.
export const SECONDS_PER_QUESTION = Object.freeze({ 2: 20, 3: 35, 4: 35, 5: 30, 6: 45, 7: 70 });

export const PARTS = Object.freeze([2, 3, 4, 5, 6, 7]);
export const LISTENING_PARTS = Object.freeze([2, 3, 4]);

// Unités tirées par examen (6 questions de Part 2, 2 conversations, 2 exposés, 12 phrases, 2 textes, 2 documents).
export const UNITS_PER_EXAM = Object.freeze({ 2: 6, 3: 2, 4: 2, 5: 12, 6: 2, 7: 2 });

export const EXAMS = Object.freeze([
  ...Array.from({ length: FIXED_EXAM_COUNT }, (_, index) => ({
    id: `ex${index + 1}`,
    number: index + 1,
    label: `Examen ${index + 1}`,
    kind: "fixed",
  })),
  { id: "mix", number: null, label: "Mix aléatoire", kind: "mix" },
]);

export const SCOPES = Object.freeze([
  { id: "full", label: "Examen complet", parts: PARTS },
  ...PARTS.map((part) => ({ id: `p${part}`, label: TOEIC_PART_LABELS[part], parts: [part] })),
]);

function shuffle(items, rng) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function questionsPerUnit(part) {
  return SINGLE_PARTS.includes(part) ? 1 : TOEIC_UNITS[part][0].questions.length;
}

/** Question count and duration announced for an exam + scope (without drawing anything). */
export function examStats(scopeId) {
  const scope = SCOPES.find((item) => item.id === scopeId);
  if (!scope) return { count: 0, seconds: 0 };

  let count = 0;
  let seconds = 0;
  for (const part of scope.parts) {
    const questions = UNITS_PER_EXAM[part] * questionsPerUnit(part);
    count += questions;
    seconds += questions * SECONDS_PER_QUESTION[part];
  }
  return { count, seconds };
}

function pickUnits(part, exam, seen, rng) {
  const pool = TOEIC_UNITS[part];

  if (exam.kind === "fixed") {
    return shuffle(
      pool.filter((unit) => unit.exam === exam.number),
      rng
    );
  }

  // Mix : on pioche d'abord dans ce qui n'a pas encore été vu.
  const unseen = shuffle(
    pool.filter((unit) => !seen.has(unit.id)),
    rng
  );
  const alreadySeen = shuffle(
    pool.filter((unit) => seen.has(unit.id)),
    rng
  );
  return shuffle([...unseen, ...alreadySeen].slice(0, UNITS_PER_EXAM[part]), rng);
}

function prepareItem(question, part, passage, unitId, rng) {
  const choices = shuffle(
    question.choices.map((label, index) => ({
      label,
      isCorrect: index === question.answerIndex,
    })),
    rng
  );

  // Part 2 : la question et les 3 réponses sont lues, seules les lettres sont affichées.
  const audio =
    part === 2
      ? [
          { text: question.prompt, speaker: "M" },
          ...choices.map((choice, index) => ({
            text: `${String.fromCharCode(65 + index)}. ${choice.label}`,
            speaker: "W",
          })),
        ]
      : (passage?.lines ?? null);

  return {
    id: question.id,
    part,
    unitId,
    passage,
    prompt: question.prompt,
    choices,
    correctAnswer: question.choices[question.answerIndex],
    explanation_fr: question.explanation_fr,
    word: question.word ?? null,
    audio,
    hideChoiceText: part === 2,
  };
}

/**
 * Builds an exam. `examId` is "ex1".."ex5" (fixed content, order shuffled) or "mix"
 * (random draw, unseen units first). `scopeId` is "full" or "p2".."p7".
 */
export function buildExam(examId, scopeId, { seen = new Set(), rng = Math.random } = {}) {
  const exam = EXAMS.find((item) => item.id === examId);
  const scope = SCOPES.find((item) => item.id === scopeId);
  if (!exam || !scope) return null;

  const items = [];
  for (const part of scope.parts) {
    for (const unit of pickUnits(part, exam, seen, rng)) {
      if (SINGLE_PARTS.includes(part)) {
        items.push(prepareItem(unit, part, null, unit.id, rng));
        continue;
      }

      const passage = {
        id: unit.id,
        title: unit.title,
        text: unit.text ?? null,
        lines: unit.lines ?? null,
      };
      for (const question of unit.questions) {
        items.push(prepareItem(question, part, passage, unit.id, rng));
      }
    }
  }

  return {
    examId: exam.id,
    scopeId: scope.id,
    label: scope.id === "full" ? exam.label : `${exam.label} · ${scope.label}`,
    items: items.map((item, index) => ({ ...item, number: index + 1 })),
  };
}

export function examDurationSeconds(items) {
  return items.reduce((sum, item) => sum + SECONDS_PER_QUESTION[item.part], 0);
}

export function unitIdsOf(items) {
  return [...new Set(items.map((item) => item.unitId))];
}

/** answers[i] = index of the chosen choice for items[i], or null when unanswered. */
export function scoreExam(items, answers) {
  const byPart = {};
  const wrong = [];
  let correct = 0;
  let answered = 0;

  items.forEach((item, index) => {
    const selected = answers[index];
    const part = (byPart[item.part] ??= { total: 0, correct: 0 });
    part.total += 1;

    if (selected !== null && selected !== undefined) answered += 1;

    if (selected !== null && selected !== undefined && item.choices[selected]?.isCorrect) {
      correct += 1;
      part.correct += 1;
    } else {
      wrong.push({ item, selected: selected ?? null });
    }
  });

  const total = items.length;
  return {
    total,
    answered,
    correct,
    percent: total > 0 ? Math.round((correct / total) * 100) : 0,
    byPart,
    wrong,
  };
}

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
