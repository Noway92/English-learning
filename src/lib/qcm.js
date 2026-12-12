import { normalizeAnswer } from "./answerCheck";

function shuffle(items, rng) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

export function buildQcmOptions(
  targetWord,
  allWords,
  direction = "en-to-fr",
  rng = Math.random
) {
  if (!targetWord || !Array.isArray(allWords)) {
    return null;
  }

  const field = direction === "fr-to-en" ? "english" : "french";
  const targetLabel =
    typeof targetWord[field] === "string" ? targetWord[field].trim() : "";
  const targetNorm = normalizeAnswer(targetLabel);

  if (!targetNorm) {
    return null;
  }

  const seenNorms = new Set([targetNorm]);
  const sameCategory = [];
  const otherCategory = [];
  const targetCategory =
    typeof targetWord.category === "string" ? targetWord.category.trim() : "";

  for (const word of allWords) {
    if (!word) continue;
    if (word === targetWord) continue;
    if (targetWord.id != null && word.id != null && word.id === targetWord.id) {
      continue;
    }

    const label = typeof word[field] === "string" ? word[field].trim() : "";
    const norm = normalizeAnswer(label);
    if (!norm || seenNorms.has(norm)) {
      continue;
    }

    seenNorms.add(norm);
    const option = {
      label,
      isCorrect: false,
      wordId: word.id ?? null,
    };

    const wordCategory =
      typeof word.category === "string" ? word.category.trim() : "";
    if (targetCategory && wordCategory === targetCategory) {
      sameCategory.push(option);
    } else {
      otherCategory.push(option);
    }
  }

  if (sameCategory.length + otherCategory.length < 3) {
    return null;
  }

  const shuffledSame = shuffle(sameCategory, rng);
  const shuffledOther = shuffle(otherCategory, rng);
  const distractors = shuffledSame.slice(0, 3);

  if (distractors.length < 3) {
    distractors.push(...shuffledOther.slice(0, 3 - distractors.length));
  }

  const correctOption = {
    label: targetLabel,
    isCorrect: true,
    wordId: targetWord.id ?? null,
  };

  return shuffle([correctOption, ...distractors], rng);
}
