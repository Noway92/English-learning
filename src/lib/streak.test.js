import { describe, it, expect } from "vitest";
import { getLocalDateKey, calculateStreak } from "./streak";

describe("streak", () => {
  it("formats local date key accurately even at 00:30 local time", () => {
    const earlyMorning = new Date(2026, 11, 12, 0, 30, 0);
    expect(getLocalDateKey(earlyMorning)).toBe("2026-12-12");

    const lateNight = new Date(2026, 0, 5, 23, 59, 0);
    expect(getLocalDateKey(lateNight)).toBe("2026-01-05");
  });

  it("counts active streak when today has activity", () => {
    const today = new Date(2026, 11, 12, 0, 30, 0);
    const rows = [
      { activity_date: "2026-12-10", reviews_count: 5, practice_count: 0 },
      { activity_date: "2026-12-11", reviews_count: 0, practice_count: 8 },
      { activity_date: "2026-12-12", reviews_count: 10, practice_count: 5 },
    ];

    const result = calculateStreak(rows, today, 15);
    expect(result).toEqual({
      currentStreak: 3,
      todayCount: 15,
      longestStreak: 3,
      goalReached: true,
    });
  });

  it("keeps streak alive if yesterday was active and today is 0", () => {
    const today = new Date(2026, 11, 12, 8, 0, 0);
    const rows = [
      { activity_date: "2026-12-10", reviews_count: 4, practice_count: 0 },
      { activity_date: "2026-12-11", reviews_count: 3, practice_count: 2 },
    ];

    const result = calculateStreak(rows, today, 15);
    expect(result).toEqual({
      currentStreak: 2,
      todayCount: 0,
      longestStreak: 2,
      goalReached: false,
    });
  });

  it("breaks current streak at J-2 while preserving longestStreak", () => {
    const today = new Date(2026, 11, 12, 12, 0, 0);
    const rows = [
      { activity_date: "2026-12-07", reviews_count: 5, practice_count: 0 },
      { activity_date: "2026-12-08", reviews_count: 5, practice_count: 0 },
      { activity_date: "2026-12-09", reviews_count: 5, practice_count: 0 },
      { activity_date: "2026-12-10", reviews_count: 5, practice_count: 0 },
    ];

    const result = calculateStreak(rows, today, 15);
    expect(result).toEqual({
      currentStreak: 0,
      todayCount: 0,
      longestStreak: 4,
      goalReached: false,
    });
  });

  it("ignores zero-count rows and handles month/year boundaries", () => {
    const today = new Date(2027, 0, 1, 0, 30, 0);
    const rows = [
      { activity_date: "2026-12-30", reviews_count: 0, practice_count: 0 },
      { activity_date: "2026-12-31", reviews_count: 6, practice_count: 0 },
      { activity_date: "2027-01-01", reviews_count: 2, practice_count: 1 },
    ];

    const result = calculateStreak(rows, today, 10);
    expect(result).toEqual({
      currentStreak: 2,
      todayCount: 3,
      longestStreak: 2,
      goalReached: false,
    });
  });

  it("handles empty activity list safely", () => {
    expect(calculateStreak([], new Date(2026, 11, 12, 10, 0, 0))).toEqual({
      currentStreak: 0,
      todayCount: 0,
      longestStreak: 0,
      goalReached: false,
    });
  });
});
