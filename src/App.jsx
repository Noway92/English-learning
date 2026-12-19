import { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import AppShell from "./components/AppShell";
import { PrefsProvider } from "./context/PrefsProvider";
import { ToastProvider } from "./context/ToastProvider";
import { supabase } from "./lib/supabaseClient";
import Home from "./pages/Home";
import Guide from "./pages/Guide";
import Login from "./pages/Login";
import Practice from "./pages/Practice";
import Revision from "./pages/Revision";
import Vocabulary from "./pages/Vocabulary";
import styles from "./App.module.css";

const EMAILS_AUTORISES = (import.meta.env.VITE_EMAILS_AUTORISES ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

function AppRoutes() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refus, setRefus] = useState("");

  useEffect(() => {
    const appliquer = (session) => {
      const u = session?.user ?? null;
      if (u && !EMAILS_AUTORISES.includes((u.email ?? "").toLowerCase())) {
        setRefus("Ce compte Google n'est pas autorisé.");
        setUser(null);
        supabase.auth.signOut();
        return;
      }
      setUser(u);
    };

    supabase.auth.getSession().then(({ data }) => {
      appliquer(data.session);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      appliquer(session);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className={styles.loadingScreen} role="status" aria-live="polite">
        <div className={styles.loadingContent}>
          <img
            src="/voc-192.png"
            alt=""
            width={44}
            height={44}
            className={styles.loadingLogo}
          />
          <span className={styles.spinner} aria-hidden="true" />
          <span className="sr-only">Chargement de Vocab...</span>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={
            !user ? <Login refus={refus} /> : <Navigate to="/" replace />
          }
        />
        <Route
          element={
            user ? (
              <AppShell user={user} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route path="/" element={<Home />} />
          <Route path="/revision" element={<Revision />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/vocabulary" element={<Vocabulary />} />
          <Route path="/guide" element={<Guide />} />
          <Route
            path="/perfect"
            element={<Navigate to="/revision?scope=perfect" replace />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default function App() {
  return (
    <PrefsProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </PrefsProvider>
  );
}
