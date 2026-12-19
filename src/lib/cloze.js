import { normalizeAnswer } from "./answerCheck";

const IRREGULAR_HEADS = {
  be: ["be", "is", "are", "am", "was", "were", "been", "being"],
  fall: ["fall", "falls", "fell", "fallen", "falling"],
  take: ["take", "takes", "took", "taken", "taking"],
  meet: ["meet", "meets", "met", "meeting"],
};

const MIN_CONTEXT_LENGTH = 8;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function shuffle(items, rng) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function headForms(head) {
  const word = head.toLowerCase();
  if (IRREGULAR_HEADS[word]) return IRREGULAR_HEADS[word];

  const forms = new Set([word, `${word}s`, `${word}es`, `${word}ed`, `${word}d`]);
  forms.add(`${word}ing`);
  if (word.endsWith("e")) forms.add(`${word.slice(0, -1)}ing`);
  if (word.endsWith("y")) {
    forms.add(`${word.slice(0, -1)}ies`);
    forms.add(`${word.slice(0, -1)}ied`);
  }
  const last = word.slice(-1);
  forms.add(`${word}${last}ed`);
  forms.add(`${word}${last}ing`);
  return [...forms];
}

/**
 * Extracts the searchable phrases from a lexicon entry:
 * "to submit" -> ["submit"], "despite / in spite of" -> ["despite", "in spite of"],
 * "be responsible for + noun / -ing" -> ["be responsible for"].
 * Variants containing placeholders (A, B, someone) cannot be blanked and are dropped.
 */
export function phraseVariants(english) {
  if (typeof english !== "string") return [];
  const withoutGrammar = english.replace(/\s\+.*$/, "").trim();

  return withoutGrammar
    .split("/")
    .map((variant, index) =>
      index === 0 ? variant.trim().replace(/^to\s+/i, "") : variant.trim()
    )
    .filter(
      (variant) =>
        variant.length > 0 &&
        !/\bsomeone\b/i.test(variant) &&
        !/(^|\s)[A-Z](\s|$)/.test(variant)
    );
}

function buildVariantRegExp(variant) {
  const tokens = variant.split(/\s+/);
  const heads = headForms(tokens[0]).map(escapeRegExp).join("|");
  const rest = tokens
    .slice(1)
    .map((token, index, array) =>
      index === array.length - 1
        ? `${escapeRegExp(token)}(?:s|es)?`
        : escapeRegExp(token)
    )
    .join("\\s+");

  return new RegExp(`\\b(?:${heads})${rest ? `\\s+${rest}` : ""}\\b`, "i");
}

/**
 * Builds a fill-in-the-blank sentence from a word's English example.
 * Returns null when the word does not appear in its example (the word is then
 * simply not eligible for the "En contexte" mode).
 * shortcut: only the first word of a phrase is inflected, other words must match
 * literally (plural "s" tolerated on the last one), upgrade if real lexicons need more.
 */
export function buildCloze(word) {
  const sentence =
    typeof word?.example_en === "string" ? word.example_en.trim() : "";
  const english = typeof word?.english === "string" ? word.english.trim() : "";
  if (!sentence || !english) return null;

  for (const variant of phraseVariants(english)) {
    const match = buildVariantRegExp(variant).exec(sentence);
    if (!match) continue;

    const before = sentence.slice(0, match.index);
    const after = sentence.slice(match.index + match[0].length);
    if ((before + after).trim().length < MIN_CONTEXT_LENGTH) continue;

    return { before, blank: match[0], after, answer: english };
  }

  return null;
}

// "look forward to + noun / -ing" -> "look forward to" : libellé court pour les choix
function displayLabel(english) {
  return typeof english === "string" ? english.replace(/\s\+.*$/, "").trim() : "";
}

function isInfinitive(word) {
  return /^to\s/i.test(String(word?.english ?? "").trim());
}

/**
 * 4 choices (1 correct + 3 distractors) taken from the user's own lexicon.
 * Distractors share the grammatical kind (verb / not verb) and prefer other
 * categories, so near-synonyms of the same family are rarely offered together.
 */
export function buildClozeOptions(targetWord, allWords, rng = Math.random) {
  if (!targetWord || !Array.isArray(allWords)) return null;

  const targetLabel = displayLabel(targetWord.english);
  const targetNorm = normalizeAnswer(targetLabel);
  if (!targetNorm) return null;

  const targetCategory =
    typeof targetWord.category === "string" ? targetWord.category.trim() : "";
  const seen = new Set([targetNorm]);
  const candidates = [];

  for (const word of allWords) {
    const label = displayLabel(word?.english);
    const norm = normalizeAnswer(label);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    candidates.push({
      label,
      isCorrect: false,
      wordId: word.id ?? null,
      sameKind: isInfinitive(word) === isInfinitive(targetWord),
      sameCategory:
        Boolean(targetCategory) &&
        (typeof word.category === "string" ? word.category.trim() : "") ===
          targetCategory,
    });
  }

  const sameKind = candidates.filter((c) => c.sameKind);
  const pool = sameKind.length >= 3 ? sameKind : candidates;
  if (pool.length < 3) return null;

  const otherCategory = shuffle(
    pool.filter((c) => !c.sameCategory),
    rng
  );
  const sameCategory = shuffle(
    pool.filter((c) => c.sameCategory),
    rng
  );
  const distractors = [...otherCategory, ...sameCategory]
    .slice(0, 3)
    .map(({ label, isCorrect, wordId }) => ({ label, isCorrect, wordId }));

  return shuffle(
    [
      { label: targetLabel, isCorrect: true, wordId: targetWord.id ?? null },
      ...distractors,
    ],
    rng
  );
}
