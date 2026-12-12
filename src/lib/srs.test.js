import { describe, it, expect } from "vitest";
import {
  RATINGS,
  calculateNextReview,
  formatIntervalLabel,
  previewIntervals,
} from "./srs";

describe("srs", () => {
  const fixedNow = new Date("2026-12-12T10:00:00.000Z");

  it("initializes a brand new word across all 4 ratings", () => {
    const word = { understanding: "bad" };

    const again = calculateNextReview(word, RATINGS.AGAIN, fixedNow);
    expect(again.srs_reps).toBe(0);
    expect(again.srs_interval).toBe(0);
    expect(again.srs_ease).toBe(2.3);
    expect(again.understanding).toBe("bad");
    expect(again.next_review_at).toBe(fixedNow.toISOString());
    expect(again.intervalLabel).toBe("Aujourd'hui");

    const hard = calculateNextReview(word, RATINGS.HARD, fixedNow);
    expect(hard.srs_reps).toBe(1);
    expect(hard.srs_interval).toBe(1);
    expect(hard.srs_ease).toBe(2.35);
    expect(hard.understanding).toBe("medium");

    const good = calculateNextReview(word, RATINGS.GOOD, fixedNow);
    expect(good.srs_reps).toBe(1);
    expect(good.srs_interval).toBe(1);
    expect(good.srs_ease).toBe(2.5);
    expect(good.understanding).toBe("medium");

    const easy = calculateNextReview(word, RATINGS.EASY, fixedNow);
    expect(easy.srs_reps).toBe(1);
    expect(easy.srs_interval).toBe(4);
    expect(easy.srs_ease).toBe(2.65);
    expect(easy.understanding).toBe("medium");
  });

  it("progresses through SM-2 intervals and derives understanding accurately", () => {
    let state = { srs_reps: 0, srs_interval: 0, srs_ease: 2.5 };

    // Rep 0 -> 1: 1j (medium)
    state = calculateNextReview(state, RATINGS.GOOD, fixedNow);
    expect(state.srs_interval).toBe(1);
    expect(state.understanding).toBe("medium");

    // Rep 1 -> 2: 6j (good)
    state = calculateNextReview(state, RATINGS.GOOD, fixedNow);
    expect(state.srs_interval).toBe(6);
    expect(state.understanding).toBe("good");

    // Rep 2 -> 3: 15j (good)
    state = calculateNextReview(state, RATINGS.GOOD, fixedNow);
    expect(state.srs_interval).toBe(15);
    expect(state.understanding).toBe("good");

    // Rep 3 -> 4: 38j (perfect, >= 21)
    state = calculateNextReview(state, RATINGS.GOOD, fixedNow);
    expect(state.srs_interval).toBe(38);
    expect(state.understanding).toBe("perfect");
  });

  it("resets reps to 0 and understanding to bad on 'again'", () => {
    const mastered = {
      srs_reps: 5,
      srs_interval: 60,
      srs_ease: 2.5,
      understanding: "perfect",
      last_reviewed_at: "2026-11-01T10:00:00.000Z",
    };

    const next = calculateNextReview(mastered, RATINGS.AGAIN, fixedNow);
    expect(next.srs_reps).toBe(0);
    expect(next.srs_interval).toBe(0);
    expect(next.understanding).toBe("bad");
    expect(next.srs_ease).toBe(2.3);
    expect(next.next_review_at).toBe(fixedNow.toISOString());
    expect(next.last_reviewed_at).toBe(fixedNow.toISOString());
  });

  it("enforces ease floor at 1.3 and interval ceiling at 365 days", () => {
    const lowEaseWord = {
      srs_reps: 2,
      srs_interval: 6,
      srs_ease: 1.35,
      last_reviewed_at: "2026-12-01T10:00:00.000Z",
    };
    const afterAgain = calculateNextReview(lowEaseWord, RATINGS.AGAIN, fixedNow);
    expect(afterAgain.srs_ease).toBe(1.3);

    const highIntervalWord = {
      srs_reps: 8,
      srs_interval: 280,
      srs_ease: 2.6,
      last_reviewed_at: "2026-03-01T10:00:00.000Z",
    };
    const afterEasy = calculateNextReview(highIntervalWord, RATINGS.EASY, fixedNow);
    expect(afterEasy.srs_interval).toBe(365);
    expect(afterEasy.intervalLabel).toBe("1 an");
    expect(afterEasy.understanding).toBe("perfect");
  });

  it("derives legacy fallback baseline when SRS columns are null", () => {
    const legacyGood = {
      understanding: "good",
      srs_reps: null,
      srs_interval: null,
      srs_ease: null,
    };

    const next = calculateNextReview(legacyGood, RATINGS.GOOD, fixedNow);
    // Legacy good -> reps=2, interval=7, ease=2.5 -> round(7 * 2.5) = 18
    expect(next.srs_reps).toBe(3);
    expect(next.srs_interval).toBe(18);
    expect(next.understanding).toBe("good");

    const legacyPerfect = { understanding: "perfect" };
    const nextPerfect = calculateNextReview(legacyPerfect, RATINGS.GOOD, fixedNow);
    // Legacy perfect -> reps=4, interval=30 -> round(30 * 2.5) = 75
    expect(nextPerfect.srs_reps).toBe(5);
    expect(nextPerfect.srs_interval).toBe(75);
    expect(nextPerfect.understanding).toBe("perfect");
  });

  it("derives legacy fallback baseline for unmigrated zero SRS rows", () => {
    const unmigratedGood = {
      srs_reps: 0,
      srs_interval: 0,
      srs_ease: 2.5,
      last_reviewed_at: null,
      understanding: "good",
    };

    const next = calculateNextReview(unmigratedGood, RATINGS.GOOD, fixedNow);
    // Unmigrated good -> legacy reps=2, interval=7, ease=2.5 -> round(7 * 2.5) = 18
    expect(next.srs_reps).toBe(3);
    expect(next.srs_interval).toBe(18);
    expect(next.understanding).toBe("good");
    expect(next.last_reviewed_at).toBe(fixedNow.toISOString());

    const unmigratedNoInterval = {
      srs_reps: 0,
      last_reviewed_at: null,
      understanding: "good",
    };
    const nextNoInterval = calculateNextReview(
      unmigratedNoInterval,
      RATINGS.GOOD,
      fixedNow
    );
    expect(nextNoInterval.srs_reps).toBe(3);
    expect(nextNoInterval.srs_interval).toBe(18);
    expect(nextNoInterval.understanding).toBe("good");
  });

  it("throws on invalid rating", () => {
    expect(() => calculateNextReview({}, "invalid", fixedNow)).toThrow(RangeError);
  });

  it("formats interval labels cleanly and previews all 4 buttons", () => {
    expect(formatIntervalLabel(0)).toBe("Aujourd'hui");
    expect(formatIntervalLabel(1)).toBe("1 j");
    expect(formatIntervalLabel(6)).toBe("6 j");
    expect(formatIntervalLabel(30)).toBe("1 mois");
    expect(formatIntervalLabel(90)).toBe("3 mois");
    expect(formatIntervalLabel(365)).toBe("1 an");

    const preview = previewIntervals(
      { srs_reps: 2, srs_interval: 6, srs_ease: 2.5, last_reviewed_at: "2026-12-01T00:00:00.000Z" },
      fixedNow
    );
    expect(preview).toEqual({
      again: "Aujourd'hui",
      hard: "7 j",
      good: "15 j",
      easy: "21 j",
    });
  });
});
