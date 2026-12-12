export function getLocalDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toLocalMidnight(date) {
  const d = date instanceof Date ? date : new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseDateKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function shiftDays(localMidnight, deltaDays) {
  return new Date(
    localMidnight.getFullYear(),
    localMidnight.getMonth(),
    localMidnight.getDate() + deltaDays
  );
}

export function calculateStreak(activityRows = [], today = new Date(), dailyGoal = 15) {
  const countsByDate = new Map();

  if (Array.isArray(activityRows)) {
    for (const row of activityRows) {
      if (!row || typeof row.activity_date !== "string") continue;
      const dateKey = row.activity_date.slice(0, 10);
      if (!parseDateKey(dateKey)) continue;
      const total =
        Math.max(0, Number(row.reviews_count) || 0) +
        Math.max(0, Number(row.practice_count) || 0);
      countsByDate.set(dateKey, (countsByDate.get(dateKey) || 0) + total);
    }
  }

  const todayMidnight = toLocalMidnight(today);
  const todayKey = getLocalDateKey(todayMidnight);
  const todayCount = countsByDate.get(todayKey) || 0;

  let currentStreak = 0;
  let cursor = null;

  if (todayCount > 0) {
    cursor = todayMidnight;
  } else {
    const yesterday = shiftDays(todayMidnight, -1);
    if ((countsByDate.get(getLocalDateKey(yesterday)) || 0) > 0) {
      cursor = yesterday;
    }
  }

  while (cursor && (countsByDate.get(getLocalDateKey(cursor)) || 0) > 0) {
    currentStreak += 1;
    cursor = shiftDays(cursor, -1);
  }

  const activeDates = Array.from(countsByDate.entries())
    .filter(([, count]) => count > 0)
    .map(([key]) => key)
    .sort();

  let longestStreak = 0;
  let run = 0;
  let prevDate = null;

  for (const key of activeDates) {
    const dateObj = parseDateKey(key);
    if (!dateObj) continue;
    if (prevDate && getLocalDateKey(shiftDays(prevDate, 1)) === key) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) {
      longestStreak = run;
    }
    prevDate = dateObj;
  }

  const safeGoal = Number.isFinite(dailyGoal) && dailyGoal > 0 ? dailyGoal : 15;

  return {
    currentStreak,
    todayCount,
    longestStreak,
    goalReached: todayCount >= safeGoal,
  };
}
