import { useEffect, useRef, useState } from "react";
import {
  Gauge,
  LogOut,
  Moon,
  Sun,
  Target,
  Volume2,
  X,
} from "lucide-react";
import { usePrefs } from "../context/prefsContext";
import { useToast } from "../context/toastContext";
import { supabase } from "../lib/supabaseClient";
import styles from "./SettingsDrawer.module.css";

const DAILY_GOAL_PRESETS = [10, 15, 20, 30];

export default function SettingsDrawer({
  open,
  onClose,
  user,
  returnFocusRef,
}) {
  const { prefs, updatePrefs } = usePrefs();
  const toast = useToast();
  const [signingOut, setSigningOut] = useState(false);
  const closeButtonRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        returnFocusRef?.current?.focus();
      }
      return undefined;
    }

    wasOpenRef.current = true;
    closeButtonRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, returnFocusRef]);

  if (!open) {
    return null;
  }

  const handleSignOut = async () => {
    setSigningOut(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Impossible de vous déconnecter. Réessayez.");
      setSigningOut(false);
      return;
    }
    onClose();
  };

  return (
    <div className={styles.root} role="presentation">
      <div
        className={styles.backdrop}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-drawer-title"
      >
        <div className={styles.handleWrap} aria-hidden="true">
          <span className={styles.handle} />
        </div>

        <header className={styles.header}>
          <h2 id="settings-drawer-title" className={styles.title}>
            Paramètres
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Fermer les paramètres"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className={styles.body}>
          <section className={styles.section} aria-labelledby="pref-theme-label">
            <div className={styles.sectionHeader}>
              <span id="pref-theme-label" className={styles.label}>
                Apparence
              </span>
            </div>
            <div className={styles.segmented} role="radiogroup" aria-labelledby="pref-theme-label">
              <button
                type="button"
                role="radio"
                aria-checked={prefs.theme === "dark"}
                className={`${styles.segmentButton} ${
                  prefs.theme === "dark" ? styles.segmentActive : ""
                }`}
                onClick={() => updatePrefs({ theme: "dark" })}
              >
                <Moon size={16} aria-hidden="true" />
                <span>Sombre</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={prefs.theme === "light"}
                className={`${styles.segmentButton} ${
                  prefs.theme === "light" ? styles.segmentActive : ""
                }`}
                onClick={() => updatePrefs({ theme: "light" })}
              >
                <Sun size={16} aria-hidden="true" />
                <span>Clair</span>
              </button>
            </div>
          </section>

          <section className={styles.section} aria-labelledby="pref-accent-label">
            <div className={styles.sectionHeader}>
              <Volume2 size={16} className={styles.sectionIcon} aria-hidden="true" />
              <span id="pref-accent-label" className={styles.label}>
                Accent audio
              </span>
            </div>
            <div className={styles.segmented} role="radiogroup" aria-labelledby="pref-accent-label">
              <button
                type="button"
                role="radio"
                aria-checked={prefs.accent === "en-US"}
                className={`${styles.segmentButton} ${
                  prefs.accent === "en-US" ? styles.segmentActive : ""
                }`}
                onClick={() => updatePrefs({ accent: "en-US" })}
              >
                <span>Américain</span>
                <span className={styles.codeBadge}>US</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={prefs.accent === "en-GB"}
                className={`${styles.segmentButton} ${
                  prefs.accent === "en-GB" ? styles.segmentActive : ""
                }`}
                onClick={() => updatePrefs({ accent: "en-GB" })}
              >
                <span>Britannique</span>
                <span className={styles.codeBadge}>UK</span>
              </button>
            </div>
          </section>

          <section className={styles.section} aria-labelledby="pref-rate-label">
            <div className={styles.sectionHeader}>
              <Gauge size={16} className={styles.sectionIcon} aria-hidden="true" />
              <span id="pref-rate-label" className={styles.label}>
                Vitesse audio
              </span>
            </div>
            <div className={styles.segmented} role="radiogroup" aria-labelledby="pref-rate-label">
              <button
                type="button"
                role="radio"
                aria-checked={prefs.speechRate === 1}
                className={`${styles.segmentButton} ${
                  prefs.speechRate === 1 ? styles.segmentActive : ""
                }`}
                onClick={() => updatePrefs({ speechRate: 1 })}
              >
                <span>1× Normale</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={prefs.speechRate === 0.75}
                className={`${styles.segmentButton} ${
                  prefs.speechRate === 0.75 ? styles.segmentActive : ""
                }`}
                onClick={() => updatePrefs({ speechRate: 0.75 })}
              >
                <span>0.75× Lente</span>
              </button>
            </div>
          </section>

          <section className={styles.section} aria-labelledby="pref-goal-label">
            <div className={styles.sectionHeader}>
              <Target size={16} className={styles.sectionIcon} aria-hidden="true" />
              <span id="pref-goal-label" className={styles.label}>
                Objectif quotidien
              </span>
              <span className={styles.goalValue}>{prefs.dailyGoal} / jour</span>
            </div>
            <div className={styles.goalGrid} role="radiogroup" aria-labelledby="pref-goal-label">
              {DAILY_GOAL_PRESETS.map((goal) => {
                const isSelected = prefs.dailyGoal === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`${styles.goalButton} ${
                      isSelected ? styles.goalButtonActive : ""
                    }`}
                    onClick={() => updatePrefs({ dailyGoal: goal })}
                  >
                    {goal}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <footer className={styles.footer}>
          {user?.email && (
            <div className={styles.accountRow}>
              <span className={styles.accountCaption}>Connecté en tant que</span>
              <span className={styles.accountEmail} title={user.email}>
                {user.email}
              </span>
            </div>
          )}
          <button
            type="button"
            className={styles.signOutButton}
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOut size={18} aria-hidden="true" />
            <span>{signingOut ? "Déconnexion..." : "Se déconnecter"}</span>
          </button>
        </footer>
      </aside>
    </div>
  );
}
