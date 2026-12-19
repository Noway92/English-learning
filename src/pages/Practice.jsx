import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookMarked,
  ClipboardCheck,
  GraduationCap,
  RefreshCw,
} from "lucide-react";
import { useShell } from "../context/shellContext";
import { stopSpeech } from "../lib/speech";
import { fetchItemProgress, fetchWordsEnglishSet } from "../lib/vocabApi";
import PhrasalPractice from "../components/PhrasalPractice";
import GrammarDrill from "../components/GrammarDrill";
import ToeicExam from "../components/ToeicExam";
import styles from "./Practice.module.css";

const LEVEL_FILTERS = [
  { id: "ALL", label: "Tous" },
  { id: "B1", label: "B1" },
  { id: "B2", label: "B2" },
  { id: "C1", label: "C1" },
];

export default function Practice() {
  const { setHideNav } = useShell();

  const [activeTab, setActiveTab] = useState("phrasal");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [isSessionActive, setIsSessionActive] = useState(false);

  const [phrasalProgress, setPhrasalProgress] = useState(() => new Map());
  const [grammarProgress, setGrammarProgress] = useState(() => new Map());
  const [existingWordsSet, setExistingWordsSet] = useState(() => new Set());
  const [wordsReady, setWordsReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState("");

  const loadPracticeData = useCallback(async () => {
    setLoading(true);
    setSyncError("");

    const [progressResult, wordsResult] = await Promise.allSettled([
      fetchItemProgress(),
      fetchWordsEnglishSet(),
    ]);

    if (progressResult.status === "fulfilled") {
      const nextPhrasal = new Map();
      const nextGrammar = new Map();
      for (const row of progressResult.value) {
        if (row?.module === "phrasal_verbs" && row?.item_id) {
          nextPhrasal.set(row.item_id, row);
        } else if (row?.module === "grammar" && row?.item_id) {
          nextGrammar.set(row.item_id, row);
        }
      }
      setPhrasalProgress(nextPhrasal);
      setGrammarProgress(nextGrammar);
    }

    if (wordsResult.status === "fulfilled") {
      setExistingWordsSet(wordsResult.value);
    }
    setWordsReady(wordsResult.status === "fulfilled");

    if (
      progressResult.status === "rejected" ||
      wordsResult.status === "rejected"
    ) {
      setSyncError(
        "Progression ou lexique partiellement indisponible. Vous pouvez continuer à pratiquer."
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadPracticeData();
  }, [loadPracticeData]);

  useEffect(() => {
    setHideNav(isSessionActive);
  }, [isSessionActive, setHideNav]);

  useEffect(() => {
    return () => {
      stopSpeech();
      setHideNav(false);
    };
  }, [setHideNav]);

  const handleTabChange = useCallback((nextTab) => {
    stopSpeech();
    setActiveTab(nextTab);
    setIsSessionActive(false);
  }, []);

  const handleWordAdded = useCallback((normalizedEnglish) => {
    setExistingWordsSet((prev) => {
      if (prev.has(normalizedEnglish)) return prev;
      const next = new Set(prev);
      next.add(normalizedEnglish);
      return next;
    });
  }, []);

  const handlePhrasalProgressUpdated = useCallback((itemId, record) => {
    setPhrasalProgress((prev) => {
      const next = new Map(prev);
      if (record) {
        next.set(itemId, record);
      } else {
        next.delete(itemId);
      }
      return next;
    });
  }, []);

  const handleGrammarProgressUpdated = useCallback((itemId, record) => {
    setGrammarProgress((prev) => {
      const next = new Map(prev);
      if (record) {
        next.set(itemId, record);
      } else {
        next.delete(itemId);
      }
      return next;
    });
  }, []);

  return (
    <div className={styles.page}>
      {!isSessionActive && (
        <>
          <header className={styles.headerBlock}>
            <h1 className={styles.title}>Pratiquer</h1>
            <p className={styles.subtitle}>
              Anglais courant et professionnel, niveaux B1 à C1.
            </p>
          </header>

          <div className={styles.controlsStack}>
            <div
              className={styles.segmented}
              role="tablist"
              aria-label="Modules de pratique"
            >
              <button
                type="button"
                role="tab"
                id="tab-phrasal"
                aria-selected={activeTab === "phrasal"}
                aria-controls="panel-phrasal"
                className={`${styles.tabButton} ${
                  activeTab === "phrasal" ? styles.tabButtonActive : ""
                }`}
                onClick={() => handleTabChange("phrasal")}
              >
                <BookMarked size={17} aria-hidden="true" />
                <span>Phrasal &amp; Idioms</span>
              </button>
              <button
                type="button"
                role="tab"
                id="tab-grammar"
                aria-selected={activeTab === "grammar"}
                aria-controls="panel-grammar"
                className={`${styles.tabButton} ${
                  activeTab === "grammar" ? styles.tabButtonActive : ""
                }`}
                onClick={() => handleTabChange("grammar")}
              >
                <GraduationCap size={18} aria-hidden="true" />
                <span>Grammaire</span>
              </button>
              <button
                type="button"
                role="tab"
                id="tab-toeic"
                aria-selected={activeTab === "toeic"}
                aria-controls="panel-toeic"
                className={`${styles.tabButton} ${
                  activeTab === "toeic" ? styles.tabButtonActive : ""
                }`}
                onClick={() => handleTabChange("toeic")}
              >
                <ClipboardCheck size={18} aria-hidden="true" />
                <span>TOEIC</span>
              </button>
            </div>

            {activeTab !== "toeic" && (
            <div className={styles.levelRow}>
              <span className={styles.levelLabel}>Niveau</span>
              <div
                className={styles.levelGroup}
                role="group"
                aria-label="Filtrer par niveau CECRL"
              >
                {LEVEL_FILTERS.map((level) => (
                  <button
                    key={level.id}
                    type="button"
                    className={`${styles.levelChip} ${
                      levelFilter === level.id ? styles.levelChipActive : ""
                    }`}
                    onClick={() => setLevelFilter(level.id)}
                    aria-pressed={levelFilter === level.id}
                  >
                    {level.label}
                  </button>
                ))}
              </div>
            </div>
            )}
          </div>

          {syncError && (
            <div className={styles.syncBanner} role="status">
              <div className={styles.syncBannerText}>
                <AlertCircle
                  size={16}
                  className={styles.syncBannerIcon}
                  aria-hidden="true"
                />
                <span>{syncError}</span>
              </div>
              <button
                type="button"
                className={styles.retrySmall}
                onClick={loadPracticeData}
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Réessayer</span>
              </button>
            </div>
          )}
        </>
      )}

      {loading ? (
        <div
          className={styles.skeletonStack}
          aria-busy="true"
          aria-label="Chargement des modules de pratique"
        >
          <div className={`${styles.skeleton} ${styles.skeletonBar}`} />
          <div className={`${styles.skeleton} ${styles.skeletonCard}`} />
          <div className={`${styles.skeleton} ${styles.skeletonCard}`} />
        </div>
      ) : activeTab === "phrasal" ? (
        <div
          id="panel-phrasal"
          role="tabpanel"
          aria-labelledby="tab-phrasal"
        >
          <PhrasalPractice
            levelFilter={levelFilter}
            progressMap={phrasalProgress}
            existingSet={existingWordsSet}
            onWordAdded={handleWordAdded}
            onProgressUpdated={handlePhrasalProgressUpdated}
            onSessionChange={setIsSessionActive}
          />
        </div>
      ) : activeTab === "toeic" ? (
        <div id="panel-toeic" role="tabpanel" aria-labelledby="tab-toeic">
          <ToeicExam
            existingSet={existingWordsSet}
            lexiconReady={wordsReady}
            onWordAdded={handleWordAdded}
            onSessionChange={setIsSessionActive}
          />
        </div>
      ) : (
        <div
          id="panel-grammar"
          role="tabpanel"
          aria-labelledby="tab-grammar"
        >
          <GrammarDrill
            levelFilter={levelFilter}
            progressMap={grammarProgress}
            onProgressUpdated={handleGrammarProgressUpdated}
            onSessionChange={setIsSessionActive}
          />
        </div>
      )}
    </div>
  );
}
