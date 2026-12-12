import { useCallback, useEffect, useMemo, useState } from "react";
import { loadPrefs, savePrefs, THEME_COLORS } from "../lib/prefs";
import { initVoices } from "../lib/speech";
import { PrefsContext } from "./prefsContext";

export function PrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(() => loadPrefs());

  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
    const themeColor = THEME_COLORS[prefs.theme] ?? THEME_COLORS.dark;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", themeColor);
    }
  }, [prefs.theme]);

  useEffect(() => {
    return initVoices();
  }, []);

  const updatePrefs = useCallback((partial) => {
    setPrefs((prev) => savePrefs({ ...prev, ...(partial || {}) }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPrefs((prev) =>
      savePrefs({ ...prev, theme: prev.theme === "dark" ? "light" : "dark" })
    );
  }, []);

  const value = useMemo(
    () => ({ prefs, updatePrefs, toggleTheme }),
    [prefs, updatePrefs, toggleTheme]
  );

  return (
    <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
  );
}
