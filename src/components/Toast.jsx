import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import styles from "./Toast.module.css";

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export default function ToastList({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) {
    return null;
  }

  return (
    <div className={styles.viewport} aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type] ?? Info;
        const role = toast.type === "error" ? "alert" : "status";
        const toneClass =
          toast.type === "success"
            ? styles.success
            : toast.type === "error"
              ? styles.error
              : styles.info;

        return (
          <div
            key={toast.id}
            role={role}
            className={`${styles.toast} ${toneClass}`}
          >
            <Icon className={styles.icon} size={18} aria-hidden="true" />
            <span className={styles.message}>{toast.message}</span>
            <button
              type="button"
              className={styles.closeButton}
              onClick={() => onDismiss(toast.id)}
              aria-label="Fermer la notification"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
