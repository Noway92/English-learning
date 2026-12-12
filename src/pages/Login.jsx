import { useState } from "react";
import { AlertCircle, Moon, Sun } from "lucide-react";
import { usePrefs } from "../context/prefsContext";
import { supabase } from "../lib/supabaseClient";
import styles from "./Login.module.css";

function GoogleMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={styles.googleIcon}
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function Login({ refus }) {
  const { prefs, toggleTheme } = usePrefs();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogle = async () => {
    setLoading(true);
    setError("");

    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
    }
  };

  const alertMessage = error || refus;
  const isDark = prefs.theme === "dark";

  return (
    <div className={styles.page}>
      <button
        type="button"
        className={styles.themeToggle}
        onClick={toggleTheme}
        aria-label={isDark ? "Passer en thème clair" : "Passer en thème sombre"}
      >
        {isDark ? (
          <Sun size={20} aria-hidden="true" />
        ) : (
          <Moon size={20} aria-hidden="true" />
        )}
      </button>

      <main className={styles.container}>
        <div className={styles.brandHeader}>
          <div className={styles.logoFrame}>
            <img
              src="/voc-192.png"
              alt=""
              width={48}
              height={48}
              className={styles.logo}
            />
          </div>
          <h1 className={styles.title}>Vocab</h1>
          <p className={styles.subtitle}>
            Révisez votre anglais quelques minutes par jour, sans surcharge.
          </p>
        </div>

        <section className={styles.card} aria-label="Connexion">
          {alertMessage && (
            <div className={styles.errorBox} role="alert">
              <AlertCircle size={18} className={styles.errorIcon} aria-hidden="true" />
              <span>{alertMessage}</span>
            </div>
          )}

          <button
            type="button"
            className={styles.googleButton}
            onClick={handleGoogle}
            disabled={loading}
          >
            {loading ? (
              <span className={styles.spinner} aria-hidden="true" />
            ) : (
              <GoogleMark />
            )}
            <span>
              {loading ? "Redirection vers Google..." : "Continuer avec Google"}
            </span>
          </button>

          <p className={styles.footnote}>
            Accès privé réservé aux comptes autorisés.
          </p>
        </section>
      </main>
    </div>
  );
}
