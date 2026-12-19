import { useMemo, useState } from "react";
import { PackagePlus, X } from "lucide-react";
import { TOEIC_PACK, normalizePackKey } from "../data/toeicPack";
import { useToast } from "../context/toastContext";
import { addWords } from "../lib/vocabApi";
import styles from "./PackImportCard.module.css";

const DISMISS_KEY = "vocab_toeic_pack_dismissed_v1";

function readDismissed() {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function writeDismissed() {
  try {
    window.localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Stockage indisponible : la carte réapparaîtra simplement à la prochaine visite.
  }
}

function clearDismissed() {
  try {
    window.localStorage.removeItem(DISMISS_KEY);
  } catch {
    // Rien à nettoyer si le stockage est indisponible.
  }
}

export default function PackImportCard({ words, onImported }) {
  const toast = useToast();
  const [dismissed, setDismissed] = useState(readDismissed);
  const [importing, setImporting] = useState(false);

  const missing = useMemo(() => {
    const owned = new Set(words.map((word) => normalizePackKey(word.english)));
    return TOEIC_PACK.filter((entry) => !owned.has(normalizePackKey(entry.english)));
  }, [words]);

  if (missing.length === 0) return null;

  const handleImport = async () => {
    setImporting(true);
    try {
      const saved = await addWords(missing);
      onImported(saved);
      toast.success(
        `${saved.length} ${saved.length > 1 ? "mots ajoutés" : "mot ajouté"} à votre lexique`
      );
    } catch (error) {
      if (Array.isArray(error?.partial) && error.partial.length > 0) {
        onImported(error.partial);
      }
      toast.error("Import impossible pour le moment. Réessayez.");
    } finally {
      setImporting(false);
    }
  };

  const handleDismiss = () => {
    writeDismissed();
    setDismissed(true);
  };

  if (dismissed) {
    return (
      <button
        type="button"
        className={styles.restoreButton}
        onClick={() => {
          clearDismissed();
          setDismissed(false);
        }}
      >
        <PackagePlus size={16} aria-hidden="true" />
        <span>Afficher le pack TOEIC ({missing.length} mots)</span>
      </button>
    );
  }

  return (
    <section className={styles.card} aria-labelledby="toeic-pack-title">
      <span className={styles.iconWrap} aria-hidden="true">
        <PackagePlus size={22} />
      </span>

      <div className={styles.body}>
        <h2 id="toeic-pack-title" className={styles.title}>
          Pack TOEIC · {TOEIC_PACK.length} mots
        </h2>
        <p className={styles.text}>
          Connecteurs, structures, verbes business, noms et adjectifs du cheat sheet
          TOEIC Reading, chacun avec une phrase d&apos;exemple et une note. Seuls les mots
          absents de votre lexique sont ajoutés ({missing.length}).
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.importButton}
            onClick={handleImport}
            disabled={importing}
          >
            {importing ? "Import en cours…" : `Importer ${missing.length} mots`}
          </button>
        </div>
      </div>

      <button
        type="button"
        className={styles.dismissButton}
        onClick={handleDismiss}
        disabled={importing}
        aria-label="Masquer le pack TOEIC"
      >
        <X size={18} aria-hidden="true" />
      </button>
    </section>
  );
}
