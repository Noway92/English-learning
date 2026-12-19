import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Headphones,
  Home as HomeIcon,
  Info,
  Layers,
  ListChecks,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  TextCursorInput,
  Trophy,
  X,
} from "lucide-react";
import RevisionCard from "../components/RevisionCard";
import { usePrefs } from "../context/prefsContext";
import { useShell } from "../context/shellContext";
import { useToast } from "../context/toastContext";
import { normalizeAnswer } from "../lib/answerCheck";
import { mergeCategories } from "../lib/categories";
import { buildCloze } from "../lib/cloze";
import {
  isSpeechSupported,
  speakEnglish,
  stopSpeech,
  unlockSpeech,
} from "../lib/speech";
import { calculateNextReview, RATINGS } from "../lib/srs";
import { fetchAllWords, recordActivity, updateWord } from "../lib/vocabApi";
import styles from "./Revision.module.css";

const MODES = [
  {
    id: "classic",
    label: "Classique",
    description: "Flashcard ou saisie libre tolérante",
    icon: Layers,
  },
  {
    id: "qcm",
    label: "QCM rapide",
    description: "4 choix tactiles à une main",
    icon: ListChecks,
  },
  {
    id: "listening",
    label: "Écoute",
    description: "Audio US/UK normal ou lent",
    icon: Headphones,
  },
  {
    id: "context",
    label: "En contexte",
    description: "Phrase à trous tirée de vos exemples",
    icon: TextCursorInput,
  },
];

const DIRECTIONS = [
  { id: "mixed", label: "Mixte" },
  { id: "en-to-fr", label: "EN → FR" },
  { id: "fr-to-en", label: "FR → EN" },
];

const MODE_LABELS = {
  classic: "Classique",
  qcm: "QCM rapide",
  listening: "Écoute",
  context: "En contexte",
};

const LISTENING_START_DELAY_MS = 450;
const LISTENING_NEXT_DELAY_MS = 650;

function isWordDue(word, nowMs) {
  if (!word?.next_review_at) return true;
  const parsed = Date.parse(word.next_review_at);
  return Number.isNaN(parsed) || parsed <= nowMs;
}

function shuffleWords(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function resolveDirection(mode, directionPref) {
  if (mode === "listening") return "en-to-fr";
  if (directionPref === "en-to-fr" || directionPref === "fr-to-en") {
    return directionPref;
  }
  return Math.random() < 0.5 ? "en-to-fr" : "fr-to-en";
}

function countDistinctField(words, field) {
  const seen = new Set();
  for (const word of words) {
    const norm = normalizeAnswer(word?.[field]);
    if (norm) seen.add(norm);
  }
  return seen.size;
}

function pluralize(count, singular, plural) {
  return count > 1 ? plural : singular;
}

function RevisionSkeleton() {
  return (
    <div
      className={styles.page}
      aria-busy="true"
      aria-label="Chargement des révisions"
    >
      <div className={styles.headerBlock}>
        <div className={`${styles.skeleton} ${styles.skeletonTitle}`} />
        <div className={`${styles.skeleton} ${styles.skeletonSub}`} />
      </div>
      <div className={styles.modeGrid}>
        <div className={`${styles.skeleton} ${styles.skeletonMode}`} />
        <div className={`${styles.skeleton} ${styles.skeletonMode}`} />
        <div className={`${styles.skeleton} ${styles.skeletonMode}`} />
        <div className={`${styles.skeleton} ${styles.skeletonMode}`} />
      </div>
      <div className={`${styles.skeleton} ${styles.skeletonConfig}`} />
      <div className={`${styles.skeleton} ${styles.skeletonCta}`} />
    </div>
  );
}

export default function Revision() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { prefs, updatePrefs } = usePrefs();
  const { setHideNav } = useShell();
  const toast = useToast();

  const [allWords, setAllWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Setup state
  const [mode, setMode] = useState("classic");
  const [scope, setScope] = useState(() =>
    searchParams.get("scope") === "perfect" ? "perfect" : "due"
  );
  const [category, setCategory] = useState("all");
  const [directionPref, setDirectionPref] = useState("mixed");

  // Session state
  const [phase, setPhase] = useState("setup"); // "setup" | "session" | "summary"
  const [queue, setQueue] = useState([]);
  const [initialCount, setInitialCount] = useState(0);
  const [classicSubMode, setClassicSubMode] = useState("flashcard");
  const [listeningSubMode, setListeningSubMode] = useState("qcm");
  const [sessionStats, setSessionStats] = useState({
    completedCount: 0,
    totalRatings: 0,
    passedCount: 0,
    againCount: 0,
  });

  const [isAudioPending, setIsAudioPending] = useState(false);

  const seqRef = useRef(0);
  const ratedUidRef = useRef(null);
  const inFlightByWordRef = useRef(new Map());
  const listenTimerRef = useRef(null);

  const cancelPendingSpeech = useCallback(() => {
    if (listenTimerRef.current !== null) {
      window.clearTimeout(listenTimerRef.current);
      listenTimerRef.current = null;
    }
    setIsAudioPending(false);
  }, []);

  const scheduleListeningSpeech = useCallback(
    (text, delayMs, { accent, rate }) => {
      cancelPendingSpeech();
      if (!isSpeechSupported() || typeof text !== "string" || !text.trim()) {
        return;
      }

      setIsAudioPending(true);
      listenTimerRef.current = window.setTimeout(() => {
        listenTimerRef.current = null;
        setIsAudioPending(false);
        speakEnglish(text, { accent, rate });
      }, delayMs);
    },
    [cancelPendingSpeech]
  );

  const loadWords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const words = await fetchAllWords();
      setAllWords(words);
      setNowMs(Date.now());
    } catch {
      setError("Impossible de charger votre lexique de révision.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWords();
  }, [loadWords]);

  useEffect(() => {
    return () => {
      if (listenTimerRef.current !== null) {
        window.clearTimeout(listenTimerRef.current);
        listenTimerRef.current = null;
      }
      stopSpeech();
    };
  }, []);

  // Sync ?scope= query param when navigating outside an active session
  const scopeParam = searchParams.get("scope");
  useEffect(() => {
    if (phase !== "session") {
      setScope(scopeParam === "perfect" ? "perfect" : "due");
    }
  }, [scopeParam, phase]);

  // Hide bottom tab bar during active session and restore on exit/unmount
  useEffect(() => {
    setHideNav(phase === "session");
    return () => setHideNav(false);
  }, [phase, setHideNav]);

  const handleScopeChange = useCallback(
    (nextScope) => {
      setScope(nextScope);
      setSearchParams(
        nextScope === "perfect" ? { scope: "perfect" } : {},
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const dueWords = useMemo(
    () => allWords.filter((word) => isWordDue(word, nowMs)),
    [allWords, nowMs]
  );

  const perfectWords = useMemo(
    () => allWords.filter((word) => word.understanding === "perfect"),
    [allWords]
  );

  const scopedWords = scope === "perfect" ? perfectWords : dueWords;

  const availableCategories = useMemo(() => {
    const counts = new Map();
    for (const word of scopedWords) {
      const cat =
        typeof word?.category === "string" && word.category.trim()
          ? word.category.trim()
          : "Other";
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    const ordered = mergeCategories(scopedWords);
    return ordered
      .filter((name) => counts.has(name))
      .map((name) => ({ name, count: counts.get(name) }));
  }, [scopedWords]);

  const activeCategory = useMemo(() => {
    if (category === "all") return "all";
    return availableCategories.some((item) => item.name === category)
      ? category
      : "all";
  }, [category, availableCategories]);

  const filteredWords = useMemo(() => {
    if (activeCategory === "all") return scopedWords;
    return scopedWords.filter((word) => {
      const cat =
        typeof word?.category === "string" && word.category.trim()
          ? word.category.trim()
          : "Other";
      return cat === activeCategory;
    });
  }, [scopedWords, activeCategory]);

  // QCM availability across the full lexicon (so distractors work even with 1-2 due words)
  const qcmStats = useMemo(() => {
    const distinctFr = countDistinctField(allWords, "french");
    const distinctEn = countDistinctField(allWords, "english");
    return {
      distinctFr,
      distinctEn,
      canQcmEnToFr: distinctFr >= 4,
      canQcmFrToEn: distinctEn >= 4,
      canQcmForSelection:
        directionPref === "en-to-fr"
          ? distinctFr >= 4
          : directionPref === "fr-to-en"
            ? distinctEn >= 4
            : distinctFr >= 4 && distinctEn >= 4,
    };
  }, [allWords, directionPref]);

  const speechSupported = isSpeechSupported();

  // « En contexte » : seuls les mots présents dans leur phrase d'exemple sont éligibles.
  const contextWords = useMemo(
    () =>
      mode === "context"
        ? filteredWords.filter((word) => buildCloze(word) !== null)
        : [],
    [mode, filteredWords]
  );
  const sessionWords = mode === "context" ? contextWords : filteredWords;
  const contextBlocked =
    mode === "context" &&
    filteredWords.length > 0 &&
    (contextWords.length === 0 || !qcmStats.canQcmFrToEn);

  const handleStartSession = () => {
    if (sessionWords.length === 0 || contextBlocked) return;

    const shuffled = shuffleWords(sessionWords);
    const nextQueue = shuffled.map((word) => {
      seqRef.current += 1;
      return {
        uid: `${word.id}-${seqRef.current}`,
        word,
        direction: resolveDirection(mode, directionPref),
        isRetry: false,
      };
    });

    // Unlock speech synchronously inside onClick for iOS Safari, then speak once the card is rendered
    if (mode === "listening" && nextQueue[0]?.word?.english) {
      unlockSpeech();
      scheduleListeningSpeech(
        nextQueue[0].word.english,
        LISTENING_START_DELAY_MS,
        {
          accent: prefs.accent,
          rate: prefs.speechRate,
        }
      );
    } else {
      cancelPendingSpeech();
    }

    ratedUidRef.current = null;
    setQueue(nextQueue);
    setInitialCount(nextQueue.length);
    setSessionStats({
      completedCount: 0,
      totalRatings: 0,
      passedCount: 0,
      againCount: 0,
    });
    if (mode === "listening" && !qcmStats.canQcmEnToFr) {
      setListeningSubMode("typing");
    }
    setPhase("session");
  };

  const handleExitSession = useCallback(() => {
    cancelPendingSpeech();
    stopSpeech();
    setNowMs(Date.now());
    setPhase("setup");
  }, [cancelPendingSpeech]);

  const handleNewSession = useCallback(() => {
    cancelPendingSpeech();
    stopSpeech();
    setNowMs(Date.now());
    setPhase("setup");
  }, [cancelPendingSpeech]);

  const handleRate = useCallback(
    (rating) => {
      const currentItem = queue[0];
      if (!currentItem) return;
      if (ratedUidRef.current === currentItem.uid) return;
      ratedUidRef.current = currentItem.uid;

      const word = currentItem.word;
      const previousWord = word;
      const reviewResult = calculateNextReview(word, rating, new Date());
      const patch = {
        srs_interval: reviewResult.srs_interval,
        srs_ease: reviewResult.srs_ease,
        srs_reps: reviewResult.srs_reps,
        understanding: reviewResult.understanding,
        next_review_at: reviewResult.next_review_at,
        last_reviewed_at: reviewResult.last_reviewed_at,
      };
      const updatedWord = { ...word, ...patch };

      const rest = queue.slice(1);
      const nextQueue = rest.slice();

      if (rating === RATINGS.AGAIN) {
        seqRef.current += 1;
        const retryItem = {
          uid: `${word.id}-${seqRef.current}`,
          word: updatedWord,
          direction: resolveDirection(mode, directionPref),
          isRetry: true,
        };
        const insertIndex = Math.min(3, nextQueue.length);
        nextQueue.splice(insertIndex, 0, retryItem);
      }

      // Unlock speech synchronously inside click handler, then let the next card paint before speaking
      const nextItem = nextQueue[0];
      if (mode === "listening") {
        if (nextItem?.word?.english) {
          unlockSpeech();
          scheduleListeningSpeech(
            nextItem.word.english,
            LISTENING_NEXT_DELAY_MS,
            {
              accent: prefs.accent,
              rate: prefs.speechRate,
            }
          );
        } else {
          cancelPendingSpeech();
          stopSpeech();
        }
      } else {
        cancelPendingSpeech();
        stopSpeech();
      }

      // Update local state immediately for snappy UX
      setAllWords((prev) =>
        prev.map((w) => (w.id === word.id ? updatedWord : w))
      );

      setSessionStats((prev) => ({
        completedCount:
          prev.completedCount + (rating === RATINGS.AGAIN ? 0 : 1),
        totalRatings: prev.totalRatings + 1,
        passedCount: prev.passedCount + (rating === RATINGS.AGAIN ? 0 : 1),
        againCount: prev.againCount + (rating === RATINGS.AGAIN ? 1 : 0),
      }));

      setQueue(nextQueue);
      if (nextQueue.length === 0) {
        setNowMs(Date.now());
        setPhase("summary");
      }

      // Persist asynchronously without blocking the next card, serialized per word.id
      const inFlightMap = inFlightByWordRef.current;
      const previousTask = inFlightMap.get(word.id) ?? Promise.resolve();
      let task;
      task = previousTask
        .catch(() => {})
        .then(() => updateWord(word.id, patch))
        .then((saved) => {
          if (saved && inFlightMap.get(word.id) === task) {
            setAllWords((prev) =>
              prev.map((w) => (w.id === saved.id ? saved : w))
            );
          }
        })
        .catch(() => {
          if (inFlightMap.get(word.id) === task) {
            setAllWords((prev) =>
              prev.map((w) => (w.id === word.id ? previousWord : w))
            );
          }
          toast.error("Impossible d'enregistrer la révision.");
        })
        .finally(() => {
          if (inFlightMap.get(word.id) === task) {
            inFlightMap.delete(word.id);
          }
        });
      inFlightMap.set(word.id, task);

      recordActivity({ reviews: 1 });
    },
    [
      queue,
      mode,
      directionPref,
      prefs.accent,
      prefs.speechRate,
      toast,
      cancelPendingSpeech,
      scheduleListeningSpeech,
    ]
  );

  const handleAudioAccentChange = useCallback(
    (accent) => {
      updatePrefs({ accent });
    },
    [updatePrefs]
  );

  const handleAudioRateChange = useCallback(
    (speechRate) => {
      updatePrefs({ speechRate });
    },
    [updatePrefs]
  );

  if (loading) {
    return <RevisionSkeleton />;
  }

  if (error) {
    return (
      <div className={styles.page}>
        <section className={styles.stateCard} role="alert">
          <div className={`${styles.stateIconWrap} ${styles.stateIconDanger}`}>
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <h1 className={styles.stateTitle}>Chargement interrompu</h1>
          <p className={styles.stateText}>{error}</p>
          <div className={styles.stateActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={loadWords}
            >
              <RefreshCw size={17} aria-hidden="true" />
              <span>Réessayer</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Active session view
  if (phase === "session" && queue[0]) {
    const currentItem = queue[0];
    const displayedCardIndex = Math.min(
      sessionStats.completedCount + 1,
      Math.max(1, initialCount)
    );
    const progressPct =
      initialCount > 0
        ? Math.min(100, (sessionStats.completedCount / initialCount) * 100)
        : 0;

    return (
      <div className={styles.sessionPage}>
        <header className={styles.sessionHeader}>
          <button
            type="button"
            className={styles.exitBtn}
            onClick={handleExitSession}
            aria-label="Quitter la session"
          >
            <X size={20} aria-hidden="true" />
          </button>

          <div className={styles.progressArea}>
            <div className={styles.progressTop}>
              <span className={styles.progressCounter}>
                {displayedCardIndex} / {initialCount}
              </span>
              <span className={styles.progressModeTag}>
                {MODE_LABELS[mode]}
              </span>
            </div>
            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-label="Progression de la session"
              aria-valuemin={0}
              aria-valuemax={initialCount}
              aria-valuenow={sessionStats.completedCount}
            >
              <div
                className={styles.progressFill}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {mode === "classic" && (
            <div
              className={styles.subModeToggle}
              role="group"
              aria-label="Style de réponse"
            >
              <button
                type="button"
                className={`${styles.subModeBtn} ${
                  classicSubMode === "flashcard" ? styles.subModeBtnActive : ""
                }`}
                onClick={() => setClassicSubMode("flashcard")}
                aria-pressed={classicSubMode === "flashcard"}
              >
                Flashcard
              </button>
              <button
                type="button"
                className={`${styles.subModeBtn} ${
                  classicSubMode === "typing" ? styles.subModeBtnActive : ""
                }`}
                onClick={() => setClassicSubMode("typing")}
                aria-pressed={classicSubMode === "typing"}
              >
                Saisie
              </button>
            </div>
          )}

          {mode === "listening" && qcmStats.canQcmEnToFr && (
            <div
              className={styles.subModeToggle}
              role="group"
              aria-label="Mode de réponse en écoute"
            >
              <button
                type="button"
                className={`${styles.subModeBtn} ${
                  listeningSubMode === "qcm" ? styles.subModeBtnActive : ""
                }`}
                onClick={() => setListeningSubMode("qcm")}
                aria-pressed={listeningSubMode === "qcm"}
              >
                QCM
              </button>
              <button
                type="button"
                className={`${styles.subModeBtn} ${
                  listeningSubMode === "typing" ? styles.subModeBtnActive : ""
                }`}
                onClick={() => setListeningSubMode("typing")}
                aria-pressed={listeningSubMode === "typing"}
              >
                Saisie
              </button>
            </div>
          )}
        </header>

        <RevisionCard
          key={currentItem.uid}
          item={currentItem}
          mode={mode}
          classicSubMode={classicSubMode}
          listeningSubMode={listeningSubMode}
          allWords={allWords}
          audioAccent={prefs.accent}
          audioRate={prefs.speechRate}
          isAudioPending={isAudioPending}
          onCancelPendingSpeech={cancelPendingSpeech}
          onAudioAccentChange={handleAudioAccentChange}
          onAudioRateChange={handleAudioRateChange}
          onRate={handleRate}
        />
      </div>
    );
  }

  // Summary screen
  if (phase === "summary") {
    const successRate =
      sessionStats.totalRatings > 0
        ? Math.round(
            (sessionStats.passedCount / sessionStats.totalRatings) * 100
          )
        : 100;

    return (
      <div className={styles.summaryWrap}>
        <section className={styles.summaryCard} aria-labelledby="summary-title">
          <div className={`${styles.stateIconWrap} ${styles.stateIconSuccess}`}>
            <Trophy size={26} aria-hidden="true" />
          </div>

          <div className={styles.summaryHeader}>
            <h1 id="summary-title" className={styles.summaryTitle}>
              Session terminée
            </h1>
            <p className={styles.summarySubtitle}>
              {sessionStats.completedCount}{" "}
              {pluralize(
                sessionStats.completedCount,
                "mot révisé",
                "mots révisés"
              )}{" "}
              en mode {MODE_LABELS[mode]}.
            </p>
          </div>

          <div className={styles.summaryStats}>
            <div className={styles.statTile}>
              <span className={styles.statValue}>
                {sessionStats.completedCount}
              </span>
              <span className={styles.statLabel}>Cartes révisées</span>
            </div>

            <div className={styles.statTile}>
              <span className={`${styles.statValue} ${styles.statValueSuccess}`}>
                {successRate}%
              </span>
              <span className={styles.statLabel}>Réussite</span>
            </div>

            <div className={styles.statTile}>
              <span
                className={`${styles.statValue} ${
                  sessionStats.againCount > 0 ? styles.statValueWarning : ""
                }`}
              >
                {sessionStats.againCount}
              </span>
              <span className={styles.statLabel}>À revoir</span>
            </div>
          </div>

          <div className={styles.summaryActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleNewSession}
            >
              <RotateCcw size={18} aria-hidden="true" />
              <span>Nouvelle session</span>
            </button>
            <Link to="/" className={styles.secondaryBtn}>
              <HomeIcon size={18} aria-hidden="true" />
              <span>Retour à l&apos;accueil</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // Pre-session setup screen
  const showQcmFallbackBanner =
    mode === "qcm" && filteredWords.length > 0 && !qcmStats.canQcmForSelection;

  const showListeningUnsupportedBanner =
    mode === "listening" && filteredWords.length > 0 && !speechSupported;

  return (
    <div className={styles.page}>
      <header className={styles.headerBlock}>
        <h1 className={styles.title}>Réviser</h1>
        <p className={styles.subtitle}>
          Choisissez un mode et lancez votre session en un geste.
        </p>
      </header>

      <section className={styles.section} aria-labelledby="mode-selector-label">
        <span id="mode-selector-label" className={styles.sectionLabel}>
          Mode de révision
        </span>
        <div
          className={styles.modeGrid}
          role="radiogroup"
          aria-labelledby="mode-selector-label"
        >
          {MODES.map((item) => {
            const Icon = item.icon;
            const isActive = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                className={`${styles.modeCard} ${
                  isActive ? styles.modeCardActive : ""
                }`}
                onClick={() => setMode(item.id)}
              >
                <span className={styles.modeIconWrap}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className={styles.modeBody}>
                  <span className={styles.modeName}>{item.label}</span>
                  <span className={styles.modeDesc}>{item.description}</span>
                </span>
                <span className={styles.modeCheck} aria-hidden="true">
                  <Check size={13} strokeWidth={3} />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={styles.configCard} aria-label="Paramètres de session">
        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>Portée</span>
          <div className={styles.segmented} role="group" aria-label="Portée">
            <button
              type="button"
              className={`${styles.segmentBtn} ${
                scope === "due" ? styles.segmentBtnActive : ""
              }`}
              onClick={() => handleScopeChange("due")}
              aria-pressed={scope === "due"}
            >
              <span>À réviser</span>
              <span className={styles.countBadge}>{dueWords.length}</span>
            </button>
            <button
              type="button"
              className={`${styles.segmentBtn} ${
                scope === "perfect" ? styles.segmentBtnActive : ""
              }`}
              onClick={() => handleScopeChange("perfect")}
              aria-pressed={scope === "perfect"}
            >
              <span>Maîtrisés</span>
              <span className={styles.countBadge}>{perfectWords.length}</span>
            </button>
          </div>
        </div>

        {availableCategories.length > 0 && (
          <div className={styles.controlGroup}>
            <label htmlFor="revision-category" className={styles.controlLabel}>
              Catégorie
            </label>
            <div className={styles.selectWrap}>
              <select
                id="revision-category"
                className={styles.select}
                value={activeCategory}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="all">
                  Toutes les catégories ({scopedWords.length})
                </option>
                {availableCategories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name} ({cat.count})
                  </option>
                ))}
              </select>
              <ChevronDown
                size={18}
                className={styles.selectChevron}
                aria-hidden="true"
              />
            </div>
          </div>
        )}

        {mode !== "listening" && mode !== "context" && (
          <div className={styles.controlGroup}>
            <span className={styles.controlLabel}>Sens</span>
            <div
              className={`${styles.segmented} ${styles.segmentedThree}`}
              role="group"
              aria-label="Sens de traduction"
            >
              {DIRECTIONS.map((dir) => (
                <button
                  key={dir.id}
                  type="button"
                  className={`${styles.segmentBtn} ${
                    directionPref === dir.id ? styles.segmentBtnActive : ""
                  }`}
                  onClick={() => setDirectionPref(dir.id)}
                  aria-pressed={directionPref === dir.id}
                >
                  {dir.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {showQcmFallbackBanner && (
        <div className={styles.infoBanner} role="status">
          <Info
            size={18}
            className={styles.infoBannerIcon}
            aria-hidden="true"
          />
          <p>
            Votre lexique compte moins de 4 mots distincts pour ce sens : la
            session basculera automatiquement en Flashcard.
          </p>
        </div>
      )}

      {showListeningUnsupportedBanner && (
        <div
          className={`${styles.infoBanner} ${styles.warningBanner}`}
          role="status"
        >
          <AlertCircle
            size={18}
            className={styles.infoBannerIcon}
            aria-hidden="true"
          />
          <p>
            La synthèse vocale n&apos;est pas prise en charge par ce navigateur.
            Un bouton « Afficher le mot » restera disponible sur chaque carte.
          </p>
        </div>
      )}

      {mode === "context" && filteredWords.length > 0 && (
        <div className={styles.infoBanner} role="status">
          <Info
            size={18}
            className={styles.infoBannerIcon}
            aria-hidden="true"
          />
          <p>
            {contextWords.length === 0
              ? "Aucun de ces mots n'apparaît dans sa phrase d'exemple : ajoutez une phrase d'exemple contenant le mot (dans le Lexique) pour l'utiliser ici."
              : !qcmStats.canQcmFrToEn
                ? "Il faut au moins 4 mots distincts dans votre lexique pour proposer des choix."
                : contextWords.length < filteredWords.length
                  ? `${contextWords.length} ${pluralize(contextWords.length, "mot est utilisable", "mots sont utilisables")} sur ${filteredWords.length} : les autres n'ont pas de phrase d'exemple contenant le mot.`
                  : "Chaque phrase est tirée de vos exemples ; le mot à retrouver est masqué."}
          </p>
        </div>
      )}

      {sessionWords.length > 0 && !contextBlocked ? (
        <button
          type="button"
          className={styles.startCta}
          onClick={handleStartSession}
        >
          <Play size={19} fill="currentColor" aria-hidden="true" />
          <span>
            Commencer ({sessionWords.length}{" "}
            {pluralize(sessionWords.length, "mot", "mots")})
          </span>
        </button>
      ) : contextBlocked ? null : allWords.length === 0 ? (
        <section className={styles.stateCard}>
          <div className={`${styles.stateIconWrap} ${styles.stateIconAccent}`}>
            <Layers size={24} aria-hidden="true" />
          </div>
          <h2 className={styles.stateTitle}>Votre lexique est encore vide</h2>
          <p className={styles.stateText}>
            Ajoutez quelques mots pour lancer votre première session ou
            entraînez-vous avec les exercices intégrés.
          </p>
          <div className={styles.stateActions}>
            <Link to="/vocabulary?add=1" className={styles.primaryBtn}>
              <Plus size={18} aria-hidden="true" />
              <span>Ajouter un mot</span>
            </Link>
            <Link to="/practice" className={styles.secondaryBtn}>
              <Sparkles size={17} aria-hidden="true" />
              <span>Pratiquer</span>
            </Link>
          </div>
        </section>
      ) : activeCategory !== "all" ? (
        <section className={styles.stateCard}>
          <div className={`${styles.stateIconWrap} ${styles.stateIconAccent}`}>
            <Layers size={24} aria-hidden="true" />
          </div>
          <h2 className={styles.stateTitle}>
            Aucun mot dans cette catégorie
          </h2>
          <p className={styles.stateText}>
            Affichez toutes les catégories pour lancer votre session.
          </p>
          <div className={styles.stateActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => setCategory("all")}
            >
              Toutes les catégories
            </button>
          </div>
        </section>
      ) : scope === "due" ? (
        <section className={styles.stateCard}>
          <div className={`${styles.stateIconWrap} ${styles.stateIconSuccess}`}>
            <CheckCircle2 size={25} aria-hidden="true" />
          </div>
          <h2 className={styles.stateTitle}>Tout est à jour !</h2>
          <p className={styles.stateText}>
            Aucun mot n&apos;est dû pour le moment. Vous pouvez revoir vos mots
            maîtrisés, pratiquer ou enrichir votre lexique.
          </p>
          <div className={styles.stateActions}>
            {perfectWords.length > 0 && (
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => handleScopeChange("perfect")}
              >
                <Layers size={17} aria-hidden="true" />
                <span>Revoir Maîtrisés ({perfectWords.length})</span>
              </button>
            )}
            <Link to="/practice" className={styles.secondaryBtn}>
              <Sparkles size={17} aria-hidden="true" />
              <span>Pratiquer</span>
            </Link>
            <Link to="/vocabulary?add=1" className={styles.secondaryBtn}>
              <Plus size={17} aria-hidden="true" />
              <span>Ajouter un mot</span>
            </Link>
          </div>
        </section>
      ) : (
        <section className={styles.stateCard}>
          <div className={`${styles.stateIconWrap} ${styles.stateIconAccent}`}>
            <Trophy size={24} aria-hidden="true" />
          </div>
          <h2 className={styles.stateTitle}>
            Aucun mot maîtrisé pour l&apos;instant
          </h2>
          <p className={styles.stateText}>
            Continuez vos révisions espacées : vos mots passeront
            automatiquement ici dès que leur intervalle dépassera 20 jours.
          </p>
          <div className={styles.stateActions}>
            {dueWords.length > 0 ? (
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => handleScopeChange("due")}
              >
                <Play size={16} fill="currentColor" aria-hidden="true" />
                <span>Réviser les mots dus ({dueWords.length})</span>
              </button>
            ) : (
              <Link to="/practice" className={styles.primaryBtn}>
                <Sparkles size={17} aria-hidden="true" />
                <span>Pratiquer</span>
              </Link>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
