import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  LayoutGrid,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { GRAMMAR_DRILLS, GRAMMAR_TOPICS } from "../data/grammarDrills";
import { useToast } from "../context/toastContext";
import { recordActivity, upsertItemProgress } from "../lib/vocabApi";
import styles from "./GrammarDrill.module.css";

const DRILL_LENGTH = 8;

const TOPIC_MAP = new Map(GRAMMAR_TOPICS.map((topic) => [topic.id, topic]));

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selectPrioritizedQuestions(pool, progressMap, maxCount) {
  const unseen = [];
  const struggling = [];
  const learning = [];
  const mastered = [];

  for (const question of shuffleArray(pool)) {
    const record = progressMap.get(question.id);
    if (!record || (record.attempts ?? 0) === 0) {
      unseen.push(question);
    } else if (record.status === "mastered") {
      mastered.push({
        question,
        ts: Date.parse(record.last_practiced_at) || 0,
      });
    } else if ((record.correct_count ?? 0) < (record.attempts ?? 0)) {
      struggling.push({
        question,
        accuracy: (record.correct_count ?? 0) / Math.max(1, record.attempts),
        ts: Date.parse(record.last_practiced_at) || 0,
      });
    } else {
      learning.push({
        question,
        ts: Date.parse(record.last_practiced_at) || 0,
      });
    }
  }

  struggling.sort((a, b) => a.accuracy - b.accuracy || a.ts - b.ts);
  learning.sort((a, b) => a.ts - b.ts);
  mastered.sort((a, b) => a.ts - b.ts);

  const ordered = [
    ...unseen,
    ...struggling.map((entry) => entry.question),
    ...learning.map((entry) => entry.question),
    ...mastered.map((entry) => entry.question),
  ];

  return ordered.slice(0, Math.min(maxCount, ordered.length));
}

function getLevelClass(level) {
  if (level === "B1") return styles.levelB1;
  if (level === "C1") return styles.levelC1;
  return styles.levelB2;
}

function renderPrompt(prompt, answered, correctAnswer) {
  const segments = prompt.split("___");
  if (segments.length === 1) {
    return prompt;
  }

  const blankCount = segments.length - 1;
  const answerParts =
    blankCount > 1 && correctAnswer.includes("/")
      ? correctAnswer.split("/").map((part) => part.trim())
      : null;

  return segments.map((segment, index) => {
    const isLast = index === segments.length - 1;
    if (isLast) {
      return <Fragment key={index}>{segment}</Fragment>;
    }

    let filledValue = "···";
    if (answered) {
      if (answerParts && answerParts[index]) {
        filledValue = answerParts[index];
      } else if (correctAnswer.startsWith("(")) {
        filledValue = "∅";
      } else {
        filledValue = correctAnswer;
      }
    }

    return (
      <Fragment key={index}>
        {segment}
        <span
          className={`${styles.blankSlot} ${
            answered ? styles.blankFilled : ""
          }`}
        >
          {filledValue}
        </span>
      </Fragment>
    );
  });
}

export default function GrammarDrill({
  levelFilter,
  progressMap,
  onProgressUpdated,
  onSessionChange,
}) {
  const { showToast } = useToast();
  const [activeSession, setActiveSession] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [results, setResults] = useState([]);
  const [showSummary, setShowSummary] = useState(false);

  const isDrillActive = activeSession !== null && !showSummary;

  useEffect(() => {
    onSessionChange(isDrillActive);
  }, [isDrillActive, onSessionChange]);

  useEffect(() => {
    return () => {
      onSessionChange(false);
    };
  }, [onSessionChange]);

  const levelPool = useMemo(() => {
    if (levelFilter === "ALL") return GRAMMAR_DRILLS;
    return GRAMMAR_DRILLS.filter((q) => q.level === levelFilter);
  }, [levelFilter]);

  const masteredInLevel = useMemo(() => {
    let count = 0;
    for (const q of levelPool) {
      if (progressMap.get(q.id)?.status === "mastered") {
        count += 1;
      }
    }
    return count;
  }, [levelPool, progressMap]);

  const topicStats = useMemo(() => {
    return GRAMMAR_TOPICS.map((topic) => {
      const questions = levelPool.filter((q) => q.topic === topic.id);
      let mastered = 0;
      for (const q of questions) {
        if (progressMap.get(q.id)?.status === "mastered") {
          mastered += 1;
        }
      }
      const pct =
        questions.length > 0 ? Math.round((mastered / questions.length) * 100) : 0;
      return {
        topic,
        questions,
        availableCount: questions.length,
        masteredCount: mastered,
        pct,
      };
    });
  }, [levelPool, progressMap]);

  const launchDrill = useCallback(
    (topicId) => {
      const pool = topicId
        ? levelPool.filter((q) => q.topic === topicId)
        : levelPool;

      if (pool.length === 0) return;

      const selected = selectPrioritizedQuestions(
        pool,
        progressMap,
        DRILL_LENGTH
      );

      const prepared = selected.map((question) => ({
        question,
        correctAnswer: question.choices[question.answerIndex],
        choices: shuffleArray(
          question.choices.map((label, idx) => ({
            label,
            isCorrect: idx === question.answerIndex,
          }))
        ),
      }));

      setActiveSession({
        topicId: topicId ?? null,
        title: topicId
          ? TOPIC_MAP.get(topicId)?.label ?? "Grammaire"
          : "Mix intelligent",
        questions: prepared,
      });
      setCurrentIndex(0);
      setSelectedChoice(null);
      setResults([]);
      setShowSummary(false);
    },
    [levelPool, progressMap]
  );

  const exitDrill = useCallback(() => {
    setActiveSession(null);
    setSelectedChoice(null);
    setShowSummary(false);
  }, []);

  const handleSelectChoice = useCallback(
    (choiceIdx) => {
      if (!activeSession || selectedChoice !== null) return;
      const current = activeSession.questions[currentIndex];
      if (!current) return;

      const isCorrect = Boolean(current.choices[choiceIdx]?.isCorrect);
      setSelectedChoice(choiceIdx);
      setResults((prev) => [
        ...prev,
        {
          question: current.question,
          correctAnswer: current.correctAnswer,
          isCorrect,
        },
      ]);

      const previousRecord = progressMap.get(current.question.id);
      const nextAttempts = (previousRecord?.attempts ?? 0) + 1;
      const nextCorrect =
        (previousRecord?.correct_count ?? 0) + (isCorrect ? 1 : 0);
      const status = isCorrect && nextCorrect >= 2 ? "mastered" : "learning";

      const nextRecord = {
        module: "grammar",
        item_id: current.question.id,
        status,
        attempts: nextAttempts,
        correct_count: nextCorrect,
        last_practiced_at: new Date().toISOString(),
      };

      onProgressUpdated(current.question.id, nextRecord);
      upsertItemProgress(nextRecord).catch(() => {
        onProgressUpdated(current.question.id, previousRecord);
        showToast("Impossible d'enregistrer ta progression.", "error");
      });
      recordActivity({ practice: 1 });
    },
    [
      activeSession,
      currentIndex,
      onProgressUpdated,
      progressMap,
      selectedChoice,
      showToast,
    ]
  );

  const handleNext = useCallback(() => {
    if (!activeSession) return;
    if (currentIndex + 1 >= activeSession.questions.length) {
      setShowSummary(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedChoice(null);
    }
  }, [activeSession, currentIndex]);

  // =========================================================================
  // ACTIVE DRILL VIEW
  // =========================================================================
  if (activeSession) {
    if (showSummary) {
      const total = results.length;
      const correctCount = results.filter((entry) => entry.isCorrect).length;
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
      const missed = results.filter((entry) => !entry.isCorrect);

      return (
        <div className={styles.session}>
          <div className={styles.sessionHeader}>
            <button
              type="button"
              className={styles.exitButton}
              onClick={exitDrill}
              aria-label="Retour aux thèmes"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <div className={styles.sessionProgressWrap}>
              <div className={styles.sessionLabelRow}>
                <span className={styles.sessionTopicName}>
                  {activeSession.title}
                </span>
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
              {accuracy === 100
                ? "Sans faute !"
                : accuracy >= 75
                  ? "Très solide !"
                  : "Bon entraînement"}
            </h2>
            <p className={styles.summarySubtitle}>
              {accuracy}% de réussite sur {activeSession.title}.
            </p>
          </section>

          {missed.length > 0 && (
            <section className={styles.recapSection}>
              <h3 className={styles.recapHeading}>
                Points à revoir ({missed.length})
              </h3>
              <ul className={styles.recapList}>
                {missed.map(({ question, correctAnswer }) => (
                  <li key={question.id} className={styles.recapItem}>
                    <p className={styles.recapPrompt}>{question.prompt}</p>
                    <p className={styles.recapAnswer}>
                      Réponse : {correctAnswer}
                    </p>
                    <p className={styles.recapExplanation}>
                      {question.explanation_fr}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className={styles.summaryActions}>
            <button
              type="button"
              className={styles.primaryCta}
              onClick={() => launchDrill(activeSession.topicId)}
            >
              <RotateCcw size={17} aria-hidden="true" />
              <span>Nouvelle série</span>
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={exitDrill}
            >
              <LayoutGrid size={17} aria-hidden="true" />
              <span>Retour aux thèmes</span>
            </button>
          </div>
        </div>
      );
    }

    const current = activeSession.questions[currentIndex];
    if (!current) return null;

    const { question, choices, correctAnswer } = current;
    const isAnswered = selectedChoice !== null;
    const isUserCorrect =
      isAnswered && Boolean(choices[selectedChoice]?.isCorrect);
    const topicLabel = TOPIC_MAP.get(question.topic)?.label ?? "Grammaire";
    const progressPct =
      ((currentIndex + (isAnswered ? 1 : 0)) /
        Math.max(1, activeSession.questions.length)) *
      100;

    return (
      <div className={styles.session}>
        <div className={styles.sessionHeader}>
          <button
            type="button"
            className={styles.exitButton}
            onClick={exitDrill}
            aria-label="Quitter le drill"
          >
            <X size={20} aria-hidden="true" />
          </button>
          <div className={styles.sessionProgressWrap}>
            <div className={styles.sessionLabelRow}>
              <span className={styles.sessionTopicName}>
                {activeSession.title}
              </span>
              <span className={styles.sessionCounter}>
                {currentIndex + 1} / {activeSession.questions.length}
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

        <section className={styles.questionCard}>
          <div className={styles.badges}>
            <span className={`${styles.badge} ${getLevelClass(question.level)}`}>
              {question.level}
            </span>
            <span className={`${styles.badge} ${styles.topicBadge}`}>
              {topicLabel}
            </span>
          </div>

          <p className={styles.promptText}>
            {renderPrompt(question.prompt, isAnswered, correctAnswer)}
          </p>

          <div
            className={styles.choicesList}
            role="group"
            aria-label="Choix de réponse"
          >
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
                      className={styles.iconCorrect}
                      aria-hidden="true"
                    />
                  )}
                  {isAnswered && !choice.isCorrect && idx === selectedChoice && (
                    <XCircle
                      size={18}
                      className={styles.iconWrong}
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
            className={`${styles.explanationBox} ${
              isUserCorrect ? styles.explanationCorrect : styles.explanationWrong
            }`}
            aria-live="polite"
          >
            <div className={styles.explanationHeader}>
              {isUserCorrect ? (
                <>
                  <CheckCircle2
                    size={18}
                    className={styles.iconCorrect}
                    aria-hidden="true"
                  />
                  <span className={styles.verdictCorrect}>Bonne réponse !</span>
                </>
              ) : (
                <>
                  <XCircle
                    size={18}
                    className={styles.iconWrong}
                    aria-hidden="true"
                  />
                  <span className={styles.verdictWrong}>
                    Réponse attendue : {correctAnswer}
                  </span>
                </>
              )}
            </div>

            <span className={styles.explanationLabel}>Explication</span>
            <p className={styles.explanationText}>{question.explanation_fr}</p>

            <button
              type="button"
              className={styles.primaryCta}
              onClick={handleNext}
            >
              <span>
                {currentIndex + 1 >= activeSession.questions.length
                  ? "Voir le bilan"
                  : "Suivant"}
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </section>
        )}
      </div>
    );
  }

  // =========================================================================
  // SELECTION VIEW
  // =========================================================================
  const mixCount = Math.min(DRILL_LENGTH, levelPool.length);
  const overallPct =
    levelPool.length > 0 ? (masteredInLevel / levelPool.length) * 100 : 0;

  return (
    <div className={styles.root}>
      <section className={styles.mixCard} aria-labelledby="smart-mix-title">
        <div className={styles.mixContent}>
          <div className={styles.mixTop}>
            <span className={styles.mixEyebrow}>Recommandé</span>
            <h2 id="smart-mix-title" className={styles.mixTitle}>
              Mix intelligent
            </h2>
            <p className={styles.mixSubtitle}>
              Priorise les pièges jamais vus ou ratés sur les 6 thèmes
              {levelFilter === "ALL" ? " (B1–C1)." : ` (niveau ${levelFilter}).`}
            </p>
          </div>

          <div className={styles.mixStats}>
            <div className={styles.mixStatsRow}>
              <span>Maîtrise globale</span>
              <span className={styles.mixStatsValue}>
                {masteredInLevel} / {levelPool.length} questions
              </span>
            </div>
            <div className={styles.progressTrack} aria-hidden="true">
              <div
                className={styles.progressFill}
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className={styles.mixActionWrap}>
          <button
            type="button"
            className={styles.primaryCta}
            onClick={() => launchDrill(null)}
            disabled={mixCount === 0}
          >
            <Sparkles size={17} aria-hidden="true" />
            <span>Mix intelligent ({mixCount})</span>
          </button>
        </div>
      </section>

      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Par thème</h2>
        <span className={styles.sectionHint}>6 pièges francophones</span>
      </div>

      <div className={styles.topicsGrid}>
        {topicStats.map(
          ({ topic, availableCount, masteredCount, pct }) => {
            const seriesSize = Math.min(DRILL_LENGTH, availableCount);
            const isDisabled = availableCount === 0;

            return (
              <button
                key={topic.id}
                type="button"
                className={styles.topicCard}
                onClick={() => launchDrill(topic.id)}
                disabled={isDisabled}
              >
                <div className={styles.topicHeader}>
                  <div className={styles.topicTitleGroup}>
                    <span className={styles.topicLabel}>{topic.label}</span>
                    <span className={styles.topicDescription}>
                      {topic.description}
                    </span>
                  </div>
                  <ChevronRight
                    size={18}
                    className={styles.topicChevron}
                    aria-hidden="true"
                  />
                </div>

                <div className={styles.topicFooter}>
                  <div className={styles.topicMetaRow}>
                    <span className={styles.topicMastery}>
                      {isDisabled
                        ? "Indisponible pour ce niveau"
                        : `${masteredCount}/${availableCount} maîtrisées (${pct}%)`}
                    </span>
                    <span className={styles.topicAvailable}>
                      {seriesSize}{" "}
                      {seriesSize > 1 ? "questions" : "question"}
                    </span>
                  </div>
                  <div className={styles.progressTrack} aria-hidden="true">
                    <div
                      className={styles.progressFill}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          }
        )}
      </div>
    </div>
  );
}
