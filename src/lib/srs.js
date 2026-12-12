export const RATINGS = Object.freeze({
  AGAIN: "again",
  HARD: "hard",
  GOOD: "good",
  EASY: "easy",
});

const VALID_RATINGS = new Set(Object.values(RATINGS));

const DEFAULT_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_INTERVAL_DAYS = 365;
const MS_PER_DAY = 86_400_000;

const LEGACY_UNDERSTANDING_DEFAULTS = {
  bad: { reps: 0, interval: 0 },
  medium: { reps: 1, interval: 3 },
  good: { reps: 2, interval: 7 },
  perfect: { reps: 4, interval: 30 },
};

function roundEase(value) {
  return Math.round(value * 100) / 100;
}

function resolveBaseline(word) {
  const legacy =
    LEGACY_UNDERSTANDING_DEFAULTS[word?.understanding] ??
    LEGACY_UNDERSTANDING_DEFAULTS.bad;

  const hasExplicitSrs =
    word?.srs_reps != null ||
    word?.srs_interval != null ||
    word?.last_reviewed_at != null;

  const isUnmigratedZero =
    word?.srs_reps === 0 &&
    (word?.srs_interval === 0 || word?.srs_interval == null) &&
    word?.last_reviewed_at == null &&
    word?.understanding &&
    word.understanding !== "bad";

  const useLegacy = !hasExplicitSrs || isUnmigratedZero;

  const reps = useLegacy
    ? legacy.reps
    : Number.isFinite(Number(word?.srs_reps)) && Number(word.srs_reps) >= 0
      ? Math.floor(Number(word.srs_reps))
      : legacy.reps;

  const interval = useLegacy
    ? legacy.interval
    : Number.isFinite(Number(word?.srs_interval)) && Number(word.srs_interval) >= 0
      ? Math.floor(Number(word.srs_interval))
      : legacy.interval;

  const rawEase = Number(word?.srs_ease);
  const ease =
    word?.srs_ease != null && Number.isFinite(rawEase)
      ? Math.max(MIN_EASE, roundEase(rawEase))
      : DEFAULT_EASE;

  return { reps, interval, ease };
}

function deriveUnderstanding(rating, interval) {
  if (rating === RATINGS.AGAIN) {
    return "bad";
  }
  if (interval < 6) {
    return "medium";
  }
  if (interval <= 20) {
    return "good";
  }
  return "perfect";
}

export function formatIntervalLabel(days) {
  const safeDays = Number.isFinite(days) ? Math.max(0, Math.round(days)) : 0;

  if (safeDays <= 0) {
    return "Aujourd'hui";
  }
  if (safeDays < 30) {
    return `${safeDays} j`;
  }
  if (safeDays >= 365) {
    return "1 an";
  }

  const months = Math.round(safeDays / 30);
  if (months >= 12) {
    return "1 an";
  }
  return `${months} mois`;
}

export function calculateNextReview(word, rating, now = new Date()) {
  if (!VALID_RATINGS.has(rating)) {
    throw new RangeError(`Note SRS invalide : "${rating}"`);
  }

  const nowDate = now instanceof Date ? now : new Date(now);
  const { reps, interval, ease } = resolveBaseline(word);

  let nextReps;
  let nextInterval;
  let nextEase;

  if (rating === RATINGS.AGAIN) {
    nextReps = 0;
    nextInterval = 0;
    nextEase = Math.max(MIN_EASE, roundEase(ease - 0.2));
  } else if (rating === RATINGS.HARD) {
    nextEase = Math.max(MIN_EASE, roundEase(ease - 0.15));
    nextReps = reps + 1;
    if (reps === 0) {
      nextInterval = 1;
    } else if (reps === 1) {
      nextInterval = Math.max(2, Math.round(interval * 1.2));
    } else {
      nextInterval = Math.max(interval + 1, Math.round(interval * 1.2));
    }
  } else if (rating === RATINGS.GOOD) {
    nextEase = Math.max(MIN_EASE, roundEase(ease));
    nextReps = reps + 1;
    if (reps === 0) {
      nextInterval = 1;
    } else if (reps === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.max(interval + 1, Math.round(interval * nextEase));
    }
  } else {
    nextEase = Math.max(MIN_EASE, roundEase(ease + 0.15));
    nextReps = reps + 1;
    if (reps === 0) {
      nextInterval = 4;
    } else if (reps === 1) {
      nextInterval = 10;
    } else {
      nextInterval = Math.max(interval + 2, Math.round(interval * nextEase * 1.3));
    }
  }

  nextInterval = Math.min(MAX_INTERVAL_DAYS, Math.max(0, nextInterval));

  const understanding = deriveUnderstanding(rating, nextInterval);
  const last_reviewed_at = nowDate.toISOString();
  const next_review_at = new Date(
    nowDate.getTime() + nextInterval * MS_PER_DAY
  ).toISOString();

  return {
    srs_interval: nextInterval,
    srs_ease: nextEase,
    srs_reps: nextReps,
    understanding,
    next_review_at,
    last_reviewed_at,
    intervalLabel: formatIntervalLabel(nextInterval),
  };
}

export function previewIntervals(word, now = new Date()) {
  return {
    again: calculateNextReview(word, RATINGS.AGAIN, now).intervalLabel,
    hard: calculateNextReview(word, RATINGS.HARD, now).intervalLabel,
    good: calculateNextReview(word, RATINGS.GOOD, now).intervalLabel,
    easy: calculateNextReview(word, RATINGS.EASY, now).intervalLabel,
  };
}
