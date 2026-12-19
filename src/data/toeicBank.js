// Banque complète des examens blancs TOEIC (écoute Parts 2-4, lecture Parts 5-7).
// Chaque « unité » (une question en Part 2 et 5, un passage avec ses questions sinon)
// est rattachée à l'un des 5 examens fixes : exam = (index % 5) + 1.
import { TOEIC_PART5, TOEIC_PASSAGES } from "./toeicExam";
import { TOEIC_PART5_EXTRA, TOEIC_PASSAGES_EXTRA } from "./toeicReadingExtra";
import {
  TOEIC_CONVERSATIONS,
  TOEIC_PART2,
  TOEIC_TALKS,
} from "./toeicListening";

export const TOEIC_PART_LABELS = Object.freeze({
  2: "Part 2 · Question-réponse",
  3: "Part 3 · Conversations",
  4: "Part 4 · Exposés",
  5: "Part 5 · Phrases à compléter",
  6: "Part 6 · Textes à compléter",
  7: "Part 7 · Compréhension",
});

export const FIXED_EXAM_COUNT = 5;

const withExam = (units) =>
  units.map((unit, index) => ({ ...unit, exam: (index % FIXED_EXAM_COUNT) + 1 }));

const allPassages = [...TOEIC_PASSAGES, ...TOEIC_PASSAGES_EXTRA];

export const TOEIC_UNITS = Object.freeze({
  2: withExam(TOEIC_PART2),
  3: withExam(TOEIC_CONVERSATIONS),
  4: withExam(TOEIC_TALKS),
  5: withExam([...TOEIC_PART5, ...TOEIC_PART5_EXTRA]),
  6: withExam(allPassages.filter((passage) => passage.part === 6)),
  7: withExam(allPassages.filter((passage) => passage.part === 7)),
});

// Parts où une unité = une seule question (les autres : un passage et ses questions).
export const SINGLE_PARTS = Object.freeze([2, 5]);
