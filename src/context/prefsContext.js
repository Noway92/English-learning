import { createContext, useContext } from "react";
import { DEFAULT_PREFS } from "../lib/prefs";

export const PrefsContext = createContext({
  prefs: DEFAULT_PREFS,
  updatePrefs: () => {},
  toggleTheme: () => {},
});

export function usePrefs() {
  return useContext(PrefsContext);
}
