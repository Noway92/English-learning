import { createContext, useContext } from "react";

export const ShellContext = createContext({
  hideNav: false,
  setHideNav: () => {},
  openSettings: () => {},
});

export function useShell() {
  return useContext(ShellContext);
}
