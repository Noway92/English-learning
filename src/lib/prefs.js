export const PREFS_STORAGE_KEY = "vocab_prefs_v1";

export const THEME_COLORS = Object.freeze({
  dark: "#0e1015",
  light: "#f7f6f2",
});

export const DEFAULT_PREFS = Object.freeze({
  theme: "dark",
  accent: "en-US",
  speechRate: 1,
  dailyGoal: 15,
});

function sanitizePrefs(raw) {
  const source = raw && typeof raw === "object" ? raw : {};

  const theme = source.theme === "light" ? "light" : "dark";
  const accent = source.accent === "en-GB" ? "en-GB" : "en-US";
  const speechRate = source.speechRate === 0.75 ? 0.75 : 1;

  const parsedGoal = Number(source.dailyGoal);
  const dailyGoal =
    Number.isFinite(parsedGoal) && parsedGoal >= 1 && parsedGoal <= 500
      ? Math.round(parsedGoal)
      : DEFAULT_PREFS.dailyGoal;

  return { theme, accent, speechRate, dailyGoal };
}

export function loadPrefs() {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return { ...DEFAULT_PREFS };
    }
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PREFS };
    }
    return sanitizePrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(partial) {
  const next = sanitizePrefs({ ...loadPrefs(), ...(partial || {}) });
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Storage quota or private mode: keep in-memory state working cleanly
  }
  return next;
}
