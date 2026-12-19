import { TOEIC_PART5, TOEIC_PASSAGES } from "../data/toeicExam";

// Temps indicatif par question (secondes), calé sur le rythme du TOEIC Reading.
export const SECONDS_PER_QUESTION = Object.freeze({ 5: 30, 6: 45, 7: 70 });

export const EXAM_FORMATS = Object.freeze([
  {
    id: "full",
    label: "Examen blanc complet",
    description: "Phrases à compléter, textes à trous et lecture : 30 questions.",
    part5: 16,
    part6: 2,
    part7: 2,
  },
  {
    id: "part5",
    label: "Part 5 · Phrases",
    description: "15 phrases à compléter (grammaire et vocabulaire).",
    part5: 15,
    part6: 0,
    part7: 0,
  },
  {
    id: "part6",
    label: "Part 6 · Textes à trous",
    description: "3 courts e-mails ou mémos, 12 blancs à compléter.",
    part5: 0,
    part6: 3,
    part7: 0,
  },
  {
    id: "part7",
    label: "Part 7 · Compréhension",
    description: "3 documents professionnels, 9 questions de lecture.",
    part5: 0,
    part6: 0,
    part7: 3,
  },
]);

function shuffle(items, rng) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function prepareQuestion(question, part, passage, rng) {
  const choices = shuffle(
    question.choices.map((label, index) => ({
      label,
      isCorrect: index === question.answerIndex,
    })),
    rng
  );

  return {
    id: question.id,
    part,
    passage,
    prompt: question.prompt,
    choices,
    correctAnswer: question.choices[question.answerIndex],
    explanation_fr: question.explanation_fr,
    word: question.word ?? null,
  };
}

export function buildExam(formatId, rng = Math.random) {
  const format = EXAM_FORMATS.find((item) => item.id === formatId);
  if (!format) return null;

  const items = [];

  for (const question of shuffle(TOEIC_PART5, rng).slice(0, format.part5)) {
    items.push(prepareQuestion(question, 5, null, rng));
  }

  for (const part of [6, 7]) {
    const count = part === 6 ? format.part6 : format.part7;
    const passages = shuffle(
      TOEIC_PASSAGES.filter((passage) => passage.part === part),
      rng
    ).slice(0, count);

    for (const passage of passages) {
      const shown = { id: passage.id, title: passage.title, text: passage.text };
      for (const question of passage.questions) {
        items.push(prepareQuestion(question, part, shown, rng));
      }
    }
  }

  return {
    formatId: format.id,
    label: format.label,
    items: items.map((item, index) => ({ ...item, number: index + 1 })),
  };
}

export function examDurationSeconds(items) {
  return items.reduce((sum, item) => sum + SECONDS_PER_QUESTION[item.part], 0);
}

/** Question count and duration announced for a format (without drawing questions). */
export function formatStats(format) {
  const perText = (part) => {
    const passages = TOEIC_PASSAGES.filter((passage) => passage.part === part);
    return passages.length > 0 ? passages[0].questions.length : 0;
  };
  const q6 = format.part6 * perText(6);
  const q7 = format.part7 * perText(7);
  return {
    count: format.part5 + q6 + q7,
    seconds:
      format.part5 * SECONDS_PER_QUESTION[5] +
      q6 * SECONDS_PER_QUESTION[6] +
      q7 * SECONDS_PER_QUESTION[7],
  };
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
