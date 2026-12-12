import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Info,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trophy,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { PHRASAL_VERBS } from "../data/phrasalVerbs";
import { usePrefs } from "../context/prefsContext";
import { useToast } from "../context/toastContext";
import {
  isSpeechSupported,
  speakEnglish,
  stopSpeech,
} from "../lib/speech";
import {
  addWord,
  recordActivity,
  upsertItemProgress,
} from "../lib/vocabApi";
import styles from "./PhrasalPractice.module.css";

const QUIZ_LENGTH = 8;

const KIND_FILTERS = [
  { id: "all", label: "Tous" },
  { id: "phrasal_verb", label: "Phrasal verbs" },
  { id: "idiom", label: "Idioms" },
];

function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickPrioritizedPool(pool, progressMap, maxCount) {
  const unseen = [];
  const struggling = [];
  const learning = [];
  const mastered = [];

  for (const item of shuffleArray(pool)) {
    const record = progressMap.get(item.id);
    if (!record || (record.attempts ?? 0) === 0) {
      unseen.push(item);
    } else if (record.status === "mastered") {
      mastered.push({ item, ts: Date.parse(record.last_practiced_at) || 0 });
    } else if ((record.correct_count ?? 0) < (record.attempts ?? 0)) {
      struggling.push({
        item,
        accuracy: (record.correct_count ?? 0) / Math.max(1, record.attempts),
        ts: Date.parse(record.last_practiced_at) || 0,
      });
    } else {
      learning.push({ item, ts: Date.parse(record.last_practiced_at) || 0 });
    }
  }

  struggling.sort((a, b) => a.accuracy - b.accuracy || a.ts - b.ts);
  learning.sort((a, b) => a.ts - b.ts);
  mastered.sort((a, b) => a.ts - b.ts);

  const ordered = [
    ...unseen,
    ...struggling.map((entry) => entry.item),
    ...learning.map((entry) => entry.item),
    ...mastered.map((entry) => entry.item),
  ];

  return ordered.slice(0, Math.min(maxCount, ordered.length));
}

function getLevelClass(level) {
  if (level === "B1") return styles.levelB1;
  if (level === "C1") return styles.levelC1;
  return styles.levelB2;
}

function getKindLabel(kind) {
  return kind === "idiom" ? "Idiom" : "Phrasal verb";
}

export default function PhrasalPractice({
  levelFilter,
  progressMap,
  existingSet,
  onWordAdded,
  onProgressUpdated,
  onSessionChange,
}) {
  const { prefs } = usePrefs();
  const toast = useToast();
  const speechAvailable = isSpeechSupported();

  const [mode, setMode] = useState("explore");
  const [kindFilter, setKindFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [addingIds, setAddingIds] = useState(() => new Set());
  const addingIdsRef = useRef(new Set());

  // Quiz state
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [results, setResults] = useState([]);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    onSessionChange(mode === "quiz" && !showSummary);
  }, [mode, showSummary, onSessionChange]);

  useEffect(() => {
    return () => {
      stopSpeech();
      onSessionChange(false);
    };
  }, [onSessionChange]);

  const levelPool = useMemo(() => {
    if (levelFilter === "ALL") return PHRASAL_VERBS;
    return PHRASAL_VERBS.filter((item) => item.level === levelFilter);
  }, [levelFilter]);

  const kindPool = useMemo(() => {
    if (kindFilter === "all") return levelPool;
    return levelPool.filter((item) => item.kind === kindFilter);
  }, [levelPool, kindFilter]);

  const filteredItems = useMemo(() => {
    const query = normalizeSearch(search);
    if (!query) return kindPool;
    return kindPool.filter((item) => {
      const haystack = normalizeSearch(
        `${item.expression} ${item.french} ${item.example_en} ${item.example_fr} ${item.note}`
      );
      return haystack.includes(query);
    });
  }, [kindPool, search]);

  const masteredInLevel = useMemo(() => {
    let count = 0;
    for (const item of levelPool) {
      if (progressMap.get(item.id)?.status === "mastered") {
        count += 1;
      }
    }
    return count;
  }, [levelPool, progressMap]);

  const quizCount = Math.min(QUIZ_LENGTH, kindPool.length);

  const handleSpeak = useCallback(
    (item) => {
      speakEnglish(`${item.expression}. ${item.example_en}`, {
        accent: prefs.accent,
        rate: prefs.speechRate,
      });
    },
    [prefs.accent, prefs.speechRate]
  );

  const handleAddToLexicon = useCallback(
    async (item) => {
      const normalized = item.expression.trim().toLowerCase();
      if (existingSet.has(normalized) || addingIdsRef.current.has(item.id)) {
        return;
      }

      addingIdsRef.current.add(item.id);
      setAddingIds(new Set(addingIdsRef.current));

      try {
        await addWord({
          english: item.expression,
          french: item.french,
          category: item.kind === "idiom" ? "Idioms" : "Phrasal verbs",
          understanding: "bad",
          example_en: item.example_en,
          example_fr: item.example_fr,
          notes: item.note,
        });
        onWordAdded(normalized);
        toast.success(`« ${item.expression} » ajouté au lexique.`);
      } catch {
        toast.error("Impossible d'ajouter cette expression au lexique.");
      } finally {
        addingIdsRef.current.delete(item.id);
        setAddingIds(new Set(addingIdsRef.current));
      }
    },
    [existingSet, onWordAdded, toast]
  );

  const startQuiz = useCallback(() => {
    if (kindPool.length === 0) return;
    stopSpeech();

    const selected = pickPrioritizedPool(kindPool, progressMap, QUIZ_LENGTH);
    const prepared = selected.map((item) => ({
      item,
      choices: shuffleArray([
        { label: item.french, isCorrect: true },
        ...item.distractors.map((label) => ({ label, isCorrect: false })),
      ]),
    }));

    setQuizQuestions(prepared);
    setQuizIndex(0);
    setSelectedChoice(null);
    setResults([]);
    setShowSummary(false);
    setMode("quiz");
  }, [kindPool, progressMap]);

  const exitQuiz = useCallback(() => {
    stopSpeech();
    setMode("explore");
    setShowSummary(false);
    setSelectedChoice(null);
  }, []);

  const handleSelectChoice = useCallback(
    (choiceIndex) => {
      if (selectedChoice !== null) return;
      const current = quizQuestions[quizIndex];
      if (!current) return;

      const chosen = current.choices[choiceIndex];
      const isCorrect = Boolean(chosen?.isCorrect);
      setSelectedChoice(choiceIndex);
      setResults((prev) => [...prev, { item: current.item, isCorrect }]);

      const previousRecord = progressMap.get(current.item.id);
      const nextAttempts = (previousRecord?.attempts ?? 0) + 1;
      const nextCorrect =
        (previousRecord?.correct_count ?? 0) + (isCorrect ? 1 : 0);
      const status = isCorrect && nextCorrect >= 2 ? "mastered" : "learning";

      const nextRecord = {
        module: "phrasal_verbs",
        item_id: current.item.id,
        status,
        attempts: nextAttempts,
        correct_count: nextCorrect,
        last_practiced_at: new Date().toISOString(),
      };

      onProgressUpdated(current.item.id, nextRecord);
      upsertItemProgress(nextRecord).catch(() => {
        onProgressUpdated(current.item.id, previousRecord);
        toast.showToast("Impossible d'enregistrer ta progression.", "error");
      });
      recordActivity({ practice: 1 });
    },
    [
      onProgressUpdated,
      progressMap,
      quizIndex,
      quizQuestions,
      selectedChoice,
      toast,
    ]
  );

  const handleNextQuestion = useCallback(() => {
    stopSpeech();
    if (quizIndex + 1 >= quizQuestions.length) {
      setShowSummary(true);
    } else {
      setQuizIndex((prev) => prev + 1);
      setSelectedChoice(null);
    }
  }, [quizIndex, quizQuestions.length]);

  const renderLexiconButton = (item, compact = false) => {
    const normalized = item.expression.trim().toLowerCase();
    const isAdded = existingSet.has(normalized);
    const isAdding = addingIds.has(item.id);

    if (compact) {
      return (
        <button
          type="button"
          className={`${styles.recapLexiconBtn} ${
            isAdded ? styles.recapLexiconBtnAdded : ""
          }`}
          onClick={() => handleAddToLexicon(item)}
          disabled={isAdded || isAdding}
        >
          {isAdded ? (
            <>
              <Check size={14} aria-hidden="true" />
              <span>Dans mon lexique</span>
            </>
          ) : isAdding ? (
            <span>Ajout…</span>
          ) : (
            <>
              <Plus size={14} aria-hidden="true" />
              <span>Mon lexique</span>
            </>
          )}
        </button>
      );
    }

    return (
      <button
        type="button"
        className={`${styles.lexiconButton} ${
          isAdded ? styles.lexiconButtonAdded : ""
        }`}
        onClick={() => handleAddToLexicon(item)}
        disabled={isAdded || isAdding}
      >
        {isAdded ? (
          <span>Dans mon lexique ✓</span>
        ) : isAdding ? (
          <span>Ajout…</span>
        ) : (
          <>
            <Plus size={16} aria-hidden="true" />
            <span>Mon lexique</span>
          </>
        )}
      </button>
    );
  };

  // =========================================================================
  // QUIZ MODE
  // =========================================================================
  if (mode === "quiz") {
    if (showSummary) {
      const correctCount = results.filter((entry) => entry.isCorrect).length;
      const total = results.length;
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

      return (
        <div className={styles.session}>
          <div className={styles.sessionHeader}>
            <button
              type="button"
              className={styles.exitButton}
              onClick={exitQuiz}
              aria-label="Quitter le bilan"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <div className={styles.sessionProgressWrap}>
              <div className={styles.sessionLabelRow}>
                <span>Quiz terminé</span>
                <span className={styles.sessionCounter}>
                  {total} / {total}
                </span>
              </div>
              <div className={styles.sessionBar}>
                <div
                  className={styles.sessionBarFill}
                  style={{ width: "100%" }}
                />
              </div>
            </div>
          </div>

          <section className={styles.summaryCard}>
            <span className={styles.summaryIcon} aria-hidden="true">
              <Trophy size={26} />
            </span>
            <p className={styles.summaryScore}>
              {correctCount}/{total}
            </p>
            <h2 className={styles.summaryTitle}>
              {accuracy >= 80
                ? "Excellente série !"
                : accuracy >= 50
                  ? "Bon entraînement"
                  : "Continuez sur cette lancée"}
            </h2>
            <p className={styles.summarySubtitle}>
              {accuracy}% de bonnes réponses — ajoutez les expressions utiles à
              votre lexique personnel.
            </p>
          </section>

          <ul className={styles.recapList} aria-label="Expressions de la série">
            {results.map(({ item, isCorrect }) => (
              <li key={item.id} className={styles.recapRow}>
                <div className={styles.recapInfo}>
                  {isCorrect ? (
                    <CheckCircle2
                      size={18}
                      className={styles.choiceStatusIconCorrect}
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      size={18}
                      className={styles.choiceStatusIconWrong}
                      aria-hidden="true"
                    />
                  )}
                  <div className={styles.recapText}>
                    <span className={styles.recapExpr}>{item.expression}</span>
                    <span className={styles.recapFrench}>{item.french}</span>
                  </div>
                </div>
                {renderLexiconButton(item, true)}
              </li>
            ))}
          </ul>

          <div className={styles.summaryActions}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={startQuiz}
            >
              <RotateCcw size={17} aria-hidden="true" />
              <span>Nouvelle série</span>
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={exitQuiz}
            >
              <BookOpen size={17} aria-hidden="true" />
              <span>Retour à l&apos;exploration</span>
            </button>
          </div>
        </div>
      );
    }

    const current = quizQuestions[quizIndex];
    if (!current) return null;

    const { item, choices } = current;
    const isAnswered = selectedChoice !== null;
    const isUserCorrect =
      isAnswered && Boolean(choices[selectedChoice]?.isCorrect);
    const progressPct =
      ((quizIndex + (isAnswered ? 1 : 0)) / Math.max(1, quizQuestions.length)) *
      100;

    return (
      <div className={styles.session}>
        <div className={styles.sessionHeader}>
          <button
            type="button"
            className={styles.exitButton}
            onClick={exitQuiz}
            aria-label="Quitter le quiz"
          >
            <X size={20} aria-hidden="true" />
          </button>
          <div className={styles.sessionProgressWrap}>
            <div className={styles.sessionLabelRow}>
              <span>Quiz Phrasal verbs &amp; Idioms</span>
              <span className={styles.sessionCounter}>
                {quizIndex + 1} / {quizQuestions.length}
              </span>
            </div>
            <div className={styles.sessionBar}>
              <div
                className={styles.sessionBarFill}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <section className={styles.quizCard}>
          <div className={styles.quizPromptTop}>
            <div className={styles.badges}>
              <span className={`${styles.badge} ${getLevelClass(item.level)}`}>
                {item.level}
              </span>
              <span className={`${styles.badge} ${styles.kindBadge}`}>
                {getKindLabel(item.kind)}
              </span>
            </div>
            {speechAvailable && (
              <button
                type="button"
                className={styles.audioButton}
                onClick={() => handleSpeak(item)}
                aria-label={`Écouter ${item.expression}`}
              >
                <Volume2 size={16} aria-hidden="true" />
                <span>Écouter</span>
              </button>
            )}
          </div>

          <div className={styles.quizExpressionRow}>
            <h2 className={styles.quizExpression}>{item.expression}</h2>
          </div>

          <p className={styles.quizContext}>&laquo; {item.example_en} &raquo;</p>

          <p className={styles.quizQuestionHint}>
            Choisissez la traduction la plus juste
          </p>

          <div className={styles.choicesList} role="group" aria-label="Choix de traduction">
            {choices.map((choice, idx) => {
              let stateClass = "";
              if (isAnswered) {
                if (choice.isCorrect) {
                  stateClass = styles.choiceCorrect;
                } else if (idx === selectedChoice) {
                  stateClass = styles.choiceWrong;
                } else {
                  stateClass = styles.choiceDimmed;
                }
              }

              return (
                <button
                  key={choice.label}
                  type="button"
                  className={`${styles.choiceButton} ${stateClass}`}
                  onClick={() => handleSelectChoice(idx)}
                  disabled={isAnswered}
                >
                  <span>{choice.label}</span>
                  {isAnswered && choice.isCorrect && (
                    <CheckCircle2
                      size={18}
                      className={styles.choiceStatusIconCorrect}
                      aria-hidden="true"
                    />
                  )}
                  {isAnswered && !choice.isCorrect && idx === selectedChoice && (
                    <XCircle
                      size={18}
                      className={styles.choiceStatusIconWrong}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {isAnswered && (
          <section
            className={`${styles.feedbackPanel} ${
              isUserCorrect ? styles.feedbackCorrect : styles.feedbackWrong
            }`}
            aria-live="polite"
          >
            <div className={styles.feedbackHeader}>
              {isUserCorrect ? (
                <>
                  <CheckCircle2
                    size={18}
                    className={styles.choiceStatusIconCorrect}
                    aria-hidden="true"
                  />
                  <span className={styles.feedbackTitleCorrect}>
                    Bonne réponse !
                  </span>
                </>
              ) : (
                <>
                  <XCircle
                    size={18}
                    className={styles.choiceStatusIconWrong}
                    aria-hidden="true"
                  />
                  <span className={styles.feedbackTitleWrong}>
                    Sens correct : {item.french}
                  </span>
                </>
              )}
            </div>

            <p className={styles.feedbackTranslation}>{item.example_fr}</p>
            <p className={styles.feedbackNote}>{item.note}</p>

            <div className={styles.feedbackActions}>
              {renderLexiconButton(item)}
              <button
                type="button"
                className={styles.primaryButton}
                onClick={handleNextQuestion}
              >
                <span>
                  {quizIndex + 1 >= quizQuestions.length
                    ? "Voir le bilan"
                    : "Suivant"}
                </span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </section>
        )}
      </div>
    );
  }

  // =========================================================================
  // EXPLORE MODE
  // =========================================================================
  const masteryPct =
    levelPool.length > 0 ? (masteredInLevel / levelPool.length) * 100 : 0;

  return (
    <div className={styles.root}>
      <section className={styles.topBar} aria-label="Modes et progression">
        <div className={styles.modeRow}>
          <button
            type="button"
            className={`${styles.modeButton} ${styles.modeButtonActive}`}
            aria-pressed="true"
          >
            <BookOpen size={16} aria-hidden="true" />
            <span>Explorer</span>
          </button>
          <button
            type="button"
            className={`${styles.modeButton} ${styles.modeQuizCta}`}
            onClick={startQuiz}
            disabled={quizCount === 0}
          >
            <Play size={15} fill="currentColor" aria-hidden="true" />
            <span>Quiz rapide ({quizCount})</span>
          </button>
        </div>

        <div className={styles.progressMeta}>
          <div className={styles.progressRow}>
            <span>
              Progression{" "}
              {levelFilter === "ALL" ? "B1–C1" : `niveau ${levelFilter}`}
            </span>
            <span className={styles.progressCount}>
              {masteredInLevel} / {levelPool.length} maîtrisés
            </span>
          </div>
          <div className={styles.progressTrack} aria-hidden="true">
            <div
              className={styles.progressFill}
              style={{ width: `${masteryPct}%` }}
            />
          </div>
        </div>
      </section>

      <div className={styles.controls}>
        <div className={styles.searchWrap}>
          <Search
            size={18}
            className={styles.searchIcon}
            aria-hidden="true"
          />
          <input
            type="text"
            inputMode="search"
            className={styles.searchInput}
            placeholder="Rechercher une expression ou un sens…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-label="Rechercher parmi les phrasal verbs et idioms"
          />
          {search && (
            <button
              type="button"
              className={styles.clearSearchButton}
              onClick={() => setSearch("")}
              aria-label="Effacer la recherche"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className={styles.kindRow}>
          <div className={styles.kindChips} role="group" aria-label="Filtrer par type">
            {KIND_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`${styles.chip} ${
                  kindFilter === filter.id ? styles.chipActive : ""
                }`}
                onClick={() => setKindFilter(filter.id)}
                aria-pressed={kindFilter === filter.id}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <span className={styles.resultCount}>
            {filteredItems.length}{" "}
            {filteredItems.length > 1 ? "expressions" : "expression"}
          </span>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>Aucune expression trouvée</h2>
          <p className={styles.emptyText}>
            Essayez un autre mot-clé ou élargissez le filtre de niveau ou de
            type.
          </p>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => {
              setSearch("");
              setKindFilter("all");
            }}
          >
            Réinitialiser les filtres
          </button>
        </section>
      ) : (
        <div className={styles.cardsGrid}>
          {filteredItems.map((item) => {
            const isMastered = progressMap.get(item.id)?.status === "mastered";

            return (
              <article key={item.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <div className={styles.cardHeaderRow}>
                    <h2 className={styles.expression}>{item.expression}</h2>
                    <div className={styles.badges}>
                      <span
                        className={`${styles.badge} ${getLevelClass(
                          item.level
                        )}`}
                      >
                        {item.level}
                      </span>
                      <span className={`${styles.badge} ${styles.kindBadge}`}>
                        {getKindLabel(item.kind)}
                      </span>
                      {isMastered && (
                        <span
                          className={`${styles.badge} ${styles.masteredBadge}`}
                        >
                          <Check size={11} aria-hidden="true" />
                          <span>Maîtrisé</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <p className={styles.french}>{item.french}</p>
                </div>

                <div className={styles.exampleBox}>
                  <p className={styles.exampleEn}>{item.example_en}</p>
                  <p className={styles.exampleFr}>{item.example_fr}</p>
                </div>

                <p className={styles.noteLine}>
                  <Info
                    size={14}
                    className={styles.noteIcon}
                    aria-hidden="true"
                  />
                  <span>{item.note}</span>
                </p>

                <div className={styles.cardActions}>
                  {speechAvailable && (
                    <button
                      type="button"
                      className={styles.audioButton}
                      onClick={() => handleSpeak(item)}
                      aria-label={`Écouter ${item.expression}`}
                    >
                      <Volume2 size={16} aria-hidden="true" />
                      <span>Écouter</span>
                    </button>
                  )}
                  {renderLexiconButton(item)}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
