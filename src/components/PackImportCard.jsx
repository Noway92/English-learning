import { useMemo, useState } from "react";
import { CheckCircle2, PackagePlus } from "lucide-react";
import { TOEIC_PACK, normalizePackKey } from "../data/toeicPack";
import { useToast } from "../context/toastContext";
import { addWords } from "../lib/vocabApi";
import styles from "./PackImportCard.module.css";

/**
 * Ajoute au lexique du compte connecté les mots du pack TOEIC qu'il n'a pas encore.
 * `existingSet` : mots déjà présents (anglais, minuscules). `onWordsAdded(keys)` : clés ajoutées.
 */
export default function PackImportCard({ existingSet, ready = true, onWordsAdded }) {
  const toast = useToast();
  const [importing, setImporting] = useState(false);

  const missing = useMemo(
    () =>
      TOEIC_PACK.filter((entry) => !existingSet.has(normalizePackKey(entry.english))),
    [existingSet]
  );

  if (missing.length === 0 && ready) {
    return (
      <section className={`${styles.card} ${styles.cardDone}`} aria-label="Pack TOEIC">
        <span className={`${styles.iconWrap} ${styles.iconDone}`} aria-hidden="true">
          <CheckCircle2 size={22} />
        </span>
        <div className={styles.body}>
          <h2 className={styles.title}>Pack TOEIC dans votre lexique</h2>
          <p className={styles.text}>
            Les {TOEIC_PACK.length} mots du pack sont déjà dans votre Lexique : retrouvez-les
            dans Réviser (essayez le mode « En contexte »).
          </p>
        </div>
      </section>
    );
  }

  const handleImport = async () => {
    setImporting(true);
    try {
      const saved = await addWords(missing);
      onWordsAdded(saved.map((word) => normalizePackKey(word.english)));
      toast.success(
        `${saved.length} ${saved.length > 1 ? "mots ajoutés" : "mot ajouté"} à votre lexique`
      );
    } catch (error) {
      // Les lots déjà enregistrés restent en base : on les signale pour éviter un doublon au nouvel essai.
      if (Array.isArray(error?.partial) && error.partial.length > 0) {
        onWordsAdded(error.partial.map((word) => normalizePackKey(word.english)));
      }
      toast.error("Import impossible pour le moment. Réessayez.");
    } finally {
      setImporting(false);
    }
  };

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
          Connecteurs, structures, verbes business, noms et adjectifs du cheat sheet,
          chacun avec une phrase d&apos;exemple et une note. C&apos;est la base des examens
          ci-dessous. Seuls les mots absents de votre lexique sont ajoutés ({missing.length}).
        </p>
        {!ready && (
          <p className={styles.text} role="status">
            Votre lexique n&apos;a pas pu être vérifié : l&apos;ajout est désactivé pour éviter
            les doublons. Rechargez la page pour réessayer.
          </p>
        )}
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.importButton}
            onClick={handleImport}
            disabled={importing || !ready}
          >
            {importing
              ? "Ajout en cours…"
              : "Ajouter tous les mots du pack TOEIC au lexique"}
          </button>
        </div>
      </div>
    </section>
  );
}
