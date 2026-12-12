import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Flame,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import WordModal from "../components/WordModal";
import { usePrefs } from "../context/prefsContext";
import { mergeCategories } from "../lib/categories";
import { calculateStreak } from "../lib/streak";
import { fetchAllWords, fetchDailyActivity } from "../lib/vocabApi";
import styles from "./Home.module.css";

const MS_PER_DAY = 86_400_000;
const LEGACY_SENTINEL_YEARS = 50;

function formatTodayFrench() {
  try {
    const formatted = new Intl.DateTimeFormat("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date());
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  } catch {
    return "Aujourd'hui";
  }
}

function isWordDue(word, nowMs) {
  if (!word?.next_review_at) return true;
  const parsed = Date.parse(word.next_review_at);
  return Number.isNaN(parsed) || parsed <= nowMs;
}

function formatNextReviewHint(words, nowMs) {
  const maxReasonableMs = nowMs + LEGACY_SENTINEL_YEARS * 365 * MS_PER_DAY;
  let earliestMs = null;

  for (const word of words) {
    if (!word?.next_review_at) continue;
    const ts = Date.parse(word.next_review_at);
    if (Number.isNaN(ts) || ts <= nowMs || ts >= maxReasonableMs) continue;
    if (earliestMs === null || ts < earliestMs) {
      earliestMs = ts;
    }
  }

  if (earliestMs === null) {
    return null;
  }

  const diffDays = Math.max(1, Math.ceil((earliestMs - nowMs) / MS_PER_DAY));
  if (diffDays === 1) {
    return "Prochaine révision prévue demain.";
  }
  return `Prochaine révision prévue dans ${diffDays} jours.`;
}

function pluralize(count, singular, plural) {
  return count > 1 ? plural : singular;
}

function HomeSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Chargement du tableau de bord">
      <div className={styles.headerBlock}>
        <div className={`${styles.skeleton} ${styles.skeletonDate}`} />
        <div className={`${styles.skeleton} ${styles.skeletonTitle}`} />
      </div>

      <div className={`${styles.skeleton} ${styles.skeletonHero}`} />

      <div className={styles.metricsGrid}>
        <div className={`${styles.skeleton} ${styles.skeletonCard}`} />
        <div className={`${styles.skeleton} ${styles.skeletonCard}`} />
      </div>

      <div className={styles.actionsGrid}>
        <div className={`${styles.skeleton} ${styles.skeletonAction}`} />
        <div className={`${styles.skeleton} ${styles.skeletonAction}`} />
      </div>
    </div>
  );
}

export default function Home() {
  const { prefs } = usePrefs();
  const [words, setWords] = useState([]);
  const [activityRows, setActivityRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const returnFocusRef = useRef(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [fetchedWords, fetchedActivity] = await Promise.all([
        fetchAllWords(),
        fetchDailyActivity(30),
      ]);
      setWords(fetchedWords);
      setActivityRows(fetchedActivity);
    } catch {
      setError("Impossible de charger votre tableau de bord.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const categories = useMemo(() => mergeCategories(words), [words]);

  const handleOpenAddWord = useCallback((event) => {
    returnFocusRef.current = event?.currentTarget ?? null;
    setAddModalOpen(true);
  }, []);

  const handleCloseAddWord = useCallback(() => {
    setAddModalOpen(false);
  }, []);

  const handleWordSaved = useCallback((savedWord) => {
    if (!savedWord) return;
    setWords((prev) => [savedWord, ...prev]);
  }, []);

  const stats = useMemo(() => {
    const nowMs = Date.now();
    let dueCount = 0;
    let toLearnCount = 0;
    let inProgressCount = 0;
    let masteredCount = 0;

    for (const word of words) {
      if (isWordDue(word, nowMs)) {
        dueCount += 1;
      }
      if (word.understanding === "perfect") {
        masteredCount += 1;
      } else if (
        word.understanding === "medium" ||
        word.understanding === "good"
      ) {
        inProgressCount += 1;
      } else {
        toLearnCount += 1;
      }
    }

    const totalWords = words.length;
    const nextReviewHint =
      dueCount === 0 && totalWords > 0
        ? formatNextReviewHint(words, nowMs)
        : null;

    return {
      totalWords,
      dueCount,
      toLearnCount,
      inProgressCount,
      masteredCount,
      nextReviewHint,
    };
  }, [words]);

  const streak = useMemo(
    () => calculateStreak(activityRows, new Date(), prefs.dailyGoal),
    [activityRows, prefs.dailyGoal]
  );

  const todayLabel = useMemo(() => formatTodayFrench(), []);

  if (loading) {
    return <HomeSkeleton />;
  }

  if (error) {
    return (
      <div className={styles.page}>
        <section className={styles.errorCard} role="alert">
          <div className={styles.errorIconWrap}>
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <h1 className={styles.errorTitle}>Chargement interrompu</h1>
          <p className={styles.errorText}>{error}</p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={loadDashboard}
          >
            <RefreshCw size={17} aria-hidden="true" />
            <span>Réessayer</span>
          </button>
        </section>
      </div>
    );
  }

  const goalProgress = Math.min(1, streak.todayCount / Math.max(1, prefs.dailyGoal));
  const ringRadius = 31;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - goalProgress);
  const remainingToday = Math.max(0, prefs.dailyGoal - streak.todayCount);

  const toLearnPct =
    stats.totalWords > 0 ? (stats.toLearnCount / stats.totalWords) * 100 : 0;
  const inProgressPct =
    stats.totalWords > 0 ? (stats.inProgressCount / stats.totalWords) * 100 : 0;
  const masteredPct =
    stats.totalWords > 0 ? (stats.masteredCount / stats.totalWords) * 100 : 0;

  return (
    <div className={styles.page}>
      <header className={styles.headerBlock}>
        <p className={styles.dateLabel}>{todayLabel}</p>
        <h1 className={styles.greeting}>Bonjour</h1>
      </header>

      <section className={styles.heroCard} aria-labelledby="hero-due-title">
        <div className={styles.heroTop}>
          <div className={styles.heroHeadingGroup}>
            <h2 id="hero-due-title" className={styles.heroEyebrow}>
              Révisions du jour
            </h2>

            {stats.totalWords === 0 ? (
              <p className={styles.heroZeroTitle}>
                Votre lexique est encore vide
              </p>
            ) : stats.dueCount > 0 ? (
              <div className={styles.heroCounterRow}>
                <span className={styles.heroNumber}>{stats.dueCount}</span>
                <span className={styles.heroNumberLabel}>
                  {pluralize(
                    stats.dueCount,
                    "mot à réviser",
                    "mots à réviser"
                  )}
                </span>
              </div>
            ) : (
              <div className={styles.heroDoneRow}>
                <CheckCircle2
                  size={24}
                  className={styles.heroDoneIcon}
                  aria-hidden="true"
                />
                <span className={styles.heroDoneTitle}>Tout est à jour</span>
              </div>
            )}
          </div>

          {stats.totalWords > 0 && stats.dueCount === 0 && (
            <p className={styles.heroSubtext}>
              {stats.nextReviewHint ??
                `${stats.totalWords} ${pluralize(
                  stats.totalWords,
                  "mot enregistré",
                  "mots enregistrés"
                )} dans votre lexique.`}
            </p>
          )}

          {stats.totalWords === 0 && (
            <p className={styles.heroSubtext}>
              Ajoutez un premier mot ou une expression pour démarrer vos
              révisions espacées.
            </p>
          )}
        </div>

        <div className={styles.heroActions}>
          {stats.dueCount > 0 ? (
            <Link to="/revision" className={styles.primaryCta}>
              <Play size={18} fill="currentColor" aria-hidden="true" />
              <span>Lancer la révision</span>
            </Link>
          ) : stats.masteredCount > 0 ? (
            <Link
              to="/revision?scope=perfect"
              className={styles.primaryCta}
            >
              <Layers size={18} aria-hidden="true" />
              <span>Revoir mes mots maîtrisés</span>
            </Link>
          ) : stats.totalWords === 0 ? (
            <button
              type="button"
              className={styles.primaryCta}
              onClick={handleOpenAddWord}
            >
              <Plus size={19} aria-hidden="true" />
              <span>Ajouter mon premier mot</span>
            </button>
          ) : (
            <Link to="/revision" className={styles.primaryCta}>
              <Layers size={18} aria-hidden="true" />
              <span>Ouvrir la révision</span>
            </Link>
          )}
        </div>
      </section>

      <div className={styles.metricsGrid}>
        <section className={styles.card} aria-labelledby="streak-card-title">
          <div className={styles.cardHeader}>
            <h2 id="streak-card-title" className={styles.cardTitle}>
              Rythme quotidien
            </h2>
            <span
              className={`${styles.streakPill} ${
                streak.currentStreak > 0 ? styles.streakPillActive : ""
              }`}
            >
              <Flame size={15} aria-hidden="true" />
              <span>
                {streak.currentStreak}{" "}
                {pluralize(streak.currentStreak, "jour", "jours")}
              </span>
            </span>
          </div>

          <div className={styles.goalBody}>
            <div
              className={styles.ringWrap}
              role="img"
              aria-label={`Objectif quotidien : ${streak.todayCount} sur ${prefs.dailyGoal}`}
            >
              <svg
                className={styles.ringSvg}
                viewBox="0 0 76 76"
                width="76"
                height="76"
                aria-hidden="true"
              >
                <circle
                  className={styles.ringTrack}
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  strokeWidth="7"
                  fill="none"
                />
                <circle
                  className={`${styles.ringProgress} ${
                    streak.goalReached ? styles.ringComplete : ""
                  }`}
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  strokeWidth="7"
                  fill="none"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  transform="rotate(-90 38 38)"
                />
              </svg>
              <div className={styles.ringLabel}>
                <span className={styles.ringInner}>
                  <span className={styles.ringValue}>{streak.todayCount}</span>
                  <span className={styles.ringGoal}>/{prefs.dailyGoal}</span>
                </span>
              </div>
            </div>

            <div className={styles.goalDetails}>
              {streak.goalReached ? (
                <p className={styles.goalReachedText}>Objectif atteint</p>
              ) : (
                <p className={styles.goalStatusText}>
                  Encore {remainingToday}{" "}
                  {pluralize(remainingToday, "activité", "activités")} aujourd&apos;hui
                </p>
              )}
              <p className={styles.goalHint}>
                {streak.currentStreak > 0
                  ? streak.longestStreak > streak.currentStreak
                    ? `Série en cours (record : ${streak.longestStreak} j)`
                    : "Série active, gardez le cap."
                  : "Une session aujourd'hui lance votre série."}
              </p>
            </div>
          </div>
        </section>

        <section className={styles.card} aria-labelledby="mastery-card-title">
          <div className={styles.cardHeader}>
            <h2 id="mastery-card-title" className={styles.cardTitle}>
              Maîtrise du lexique
            </h2>
            <span className={styles.totalCount}>
              {stats.totalWords}{" "}
              {pluralize(stats.totalWords, "mot", "mots")}
            </span>
          </div>

          <div
            className={styles.masteryBar}
            role="img"
            aria-label={`${stats.toLearnCount} à apprendre, ${stats.inProgressCount} en cours, ${stats.masteredCount} maîtrisés`}
          >
            {stats.totalWords > 0 ? (
              <>
                {stats.toLearnCount > 0 && (
                  <span
                    className={`${styles.barSegment} ${styles.segmentToLearn}`}
                    style={{ width: `${toLearnPct}%` }}
                  />
                )}
                {stats.inProgressCount > 0 && (
                  <span
                    className={`${styles.barSegment} ${styles.segmentInProgress}`}
                    style={{ width: `${inProgressPct}%` }}
                  />
                )}
                {stats.masteredCount > 0 && (
                  <span
                    className={`${styles.barSegment} ${styles.segmentMastered}`}
                    style={{ width: `${masteredPct}%` }}
                  />
                )}
              </>
            ) : (
              <span className={styles.barEmpty} />
            )}
          </div>

          <dl className={styles.masteryLegend}>
            <div className={styles.legendItem}>
              <dd className={styles.legendValueRow}>
                <span
                  className={`${styles.dot} ${styles.dotToLearn}`}
                  aria-hidden="true"
                />
                <span className={styles.legendValue}>{stats.toLearnCount}</span>
              </dd>
              <dt className={styles.legendLabel}>À apprendre</dt>
            </div>
            <div className={styles.legendItem}>
              <dd className={styles.legendValueRow}>
                <span
                  className={`${styles.dot} ${styles.dotInProgress}`}
                  aria-hidden="true"
                />
                <span className={styles.legendValue}>
                  {stats.inProgressCount}
                </span>
              </dd>
              <dt className={styles.legendLabel}>En cours</dt>
            </div>
            <div className={styles.legendItem}>
              <dd className={styles.legendValueRow}>
                <span
                  className={`${styles.dot} ${styles.dotMastered}`}
                  aria-hidden="true"
                />
                <span className={styles.legendValue}>{stats.masteredCount}</span>
              </dd>
              <dt className={styles.legendLabel}>Maîtrisés</dt>
            </div>
          </dl>
        </section>
      </div>

      <section className={styles.actionsGrid} aria-label="Raccourcis rapides">
        <Link to="/practice" className={styles.actionCard}>
          <span className={`${styles.actionIcon} ${styles.actionIconAccent}`}>
            <Sparkles size={20} aria-hidden="true" />
          </span>
          <span className={styles.actionBody}>
            <span className={styles.actionTitle}>Pratiquer</span>
            <span className={styles.actionSubtitle}>
              Phrasal verbs &amp; Grammaire B1–C1
            </span>
          </span>
          <ChevronRight
            size={18}
            className={styles.actionChevron}
            aria-hidden="true"
          />
        </Link>

        <button
          type="button"
          className={styles.actionCard}
          onClick={handleOpenAddWord}
        >
          <span className={`${styles.actionIcon} ${styles.actionIconSuccess}`}>
            <Plus size={20} aria-hidden="true" />
          </span>
          <span className={styles.actionBody}>
            <span className={styles.actionTitle}>Ajouter un mot</span>
            <span className={styles.actionSubtitle}>
              Enrichir votre lexique personnel
            </span>
          </span>
          <ChevronRight
            size={18}
            className={styles.actionChevron}
            aria-hidden="true"
          />
        </button>
      </section>

      <WordModal
        open={addModalOpen}
        word={null}
        categories={categories}
        onClose={handleCloseAddWord}
        onSaved={handleWordSaved}
        returnFocusRef={returnFocusRef}
      />
    </div>
  );
}
