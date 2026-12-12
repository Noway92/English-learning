import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ToastList from "../components/Toast";
import { ToastContext } from "./toastContext";

const MAX_TOASTS = 3;
const DEFAULT_DURATION = 3200;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const counterRef = useRef(0);

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message, options = {}) => {
      if (!message) return "";
      const { type = "info", duration = DEFAULT_DURATION } =
        typeof options === "string" ? { type: options } : options;

      counterRef.current += 1;
      const id = `toast-${Date.now()}-${counterRef.current}`;

      setToasts((prev) => {
        const next = [...prev, { id, message: String(message), type }];
        if (next.length > MAX_TOASTS) {
          const evicted = next.slice(0, next.length - MAX_TOASTS);
          for (const item of evicted) {
            const oldTimer = timersRef.current.get(item.id);
            if (oldTimer) {
              window.clearTimeout(oldTimer);
              timersRef.current.delete(item.id);
            }
          }
          return next.slice(-MAX_TOASTS);
        }
        return next;
      });

      if (duration > 0) {
        const timer = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    []
  );

  const success = useCallback(
    (message, duration) => showToast(message, { type: "success", duration }),
    [showToast]
  );

  const error = useCallback(
    (message, duration) =>
      showToast(message, { type: "error", duration: duration ?? 4500 }),
    [showToast]
  );

  const info = useCallback(
    (message, duration) => showToast(message, { type: "info", duration }),
    [showToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ showToast, dismissToast, success, error, info }),
    [showToast, dismissToast, success, error, info]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastList toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}
