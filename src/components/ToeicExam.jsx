import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  RotateCcw,
  Timer,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { TOEIC_PART_LABELS } from "../data/toeicExam";
import { findPackEntry, normalizePackKey } from "../data/toeicPack";
import { useToast } from "../context/toastContext";
import {
  EXAM_FORMATS,
  SECONDS_PER_QUESTION,
  buildExam,
  examDurationSeconds,
  formatClock,
  formatStats,
  scoreExam,
} from "../lib/toeicExam";
import { addWord, recordActivity } from "../lib/vocabApi";
import styles from "./ToeicExam.module.css";

const STORAGE_KEY = "vocab_toeic_v1";
const WARNING_SECONDS = 60;

function readBestScores() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveBestScores(scores) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // Stockage indisponible (navigation privée) : le meilleur score n'est simplement pas gardé.
  }
}

function pluralize(count, singular, plural) {
  return count > 1 ? plural : singular;
}

// "allow someone to + base verb" -> "allow someone to" (libellé court pour les boutons)
function shortLabel(english) {
  return english.replace(/\s\+.*$/, "");
}

function PromptWithBlank({ prompt, fill }) {
  const segments = prompt.split("___");
  if (segments.length === 1) return prompt;

  return segments.map((segment, index) => (
    <Fragment key={index}>
      {segment}
      {index < segments.length - 1 && (
        <span
          className={`${styles.blank} ${fill ? styles.blankFilled : ""}`}
          {...(fill ? {} : { role: "img", "aria-label": "blanc" })}
        >
          {fill ?? "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}
        </span>
      )}
    </Fragment>
  ));
}

function PassageText({ text, activeBlank }) {
  return text.split(/(\[\d\])/).map((chunk, index) => {
    const match = /^\[(\d)\]$/.exec(chunk);
    if (!match) return <Fragment key={index}>{chunk}</Fragment>;
    const isActive = Number(match[1]) === activeBlank;
    return (
      <span
        key={index}
        className={`${styles.marker} ${isActive ? styles.markerActive : ""}`}
      >
        {chunk}
      </span>
    );
  });
}

export default function ToeicExam({ existingSet, onWordAdded, onSessionChange }) {
  const toast = useToast();

  const [view, setView] = useState("home"); // "home" | "exam" | "results"
  const [timed, setTimed] = useState(true);
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [confirm, setConfirm] = useState(null); // null | "finish" | "quit"
  const [result, setResult] = useState(null);
  const [best, setBest] = useState(() => readBestScores());
  const [addingKeys, setAddingKeys] = useState(() => new Set());

  const examRef = useRef(null);
  const answersRef = useRef([]);
  const startedAtRef = useRef(0);
  const endAtRef = useRef(0);

  useEffect(() => {
    onSessionChange(view === "exam");
  }, [view, onSessionChange]);

  // Ramène en haut de page à chaque nouvelle question ou nouvel écran (texte long en Part 6/7).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view, index]);

  useEffect(() => {
    return () => onSessionChange(false);
  }, [onSessionChange]);

  const finishExam = useCallback(() => {
    const current = examRef.current;
    if (!current) return;

    const score = scoreExam(current.items, answersRef.current);
    setResult({
      ...score,
      formatId: current.formatId,
      label: current.label,
      timed: current.timed,
      durationSeconds: Math.round((Date.now() - startedAtRef.current) / 1000),
    });
    setBest((previous) => {
      const old = previous[current.formatId];
      if (typeof old === "number" && old >= score.percent) return previous;
      const next = { ...previous, [current.formatId]: score.percent };
      saveBestScores(next);
      return next;
    });
    recordActivity({ practice: score.answered });
    examRef.current = null;
    setConfirm(null);
    setView("results");
  }, []);

  useEffect(() => {
    if (view !== "exam" || !exam?.timed) return undefined;

    const intervalId = window.setInterval(() => {
      const left = Math.ceil((endAtRef.current - Date.now()) / 1000);
      if (left <= 0) {
        window.clearInterval(intervalId);
        setRemaining(0);
        finishExam();
      } else {
        setRemaining(left);
      }
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [view, exam, finishExam]);

  const startExam = useCallback(
    (formatId) => {
      const built = buildExam(formatId);
      if (!built) return;

      const prepared = { ...built, timed };
      const total = examDurationSeconds(prepared.items);
      const initialAnswers = prepared.items.map(() => null);

      examRef.current = prepared;
      answersRef.current = initialAnswers;
      startedAtRef.current = Date.now();
      endAtRef.current = Date.now() + total * 1000;

      setExam(prepared);
      setAnswers(initialAnswers);
      setIndex(0);
      setRemaining(total);
      setConfirm(null);
      setResult(null);
      setView("exam");
    },
    [timed]
  );

  const selectChoice = useCallback(
    (choiceIndex) => {
      const next = answersRef.current.slice();
      next[index] = choiceIndex;
      answersRef.current = next;
      setAnswers(next);
    },
    [index]
  );

  const backToHome = useCallback(() => {
    examRef.current = null;
    setExam(null);
    setResult(null);
    setConfirm(null);
    setView("home");
  }, []);

  const handleAddWord = useCallback(
    async (word) => {
      const entry = findPackEntry(word);
      if (!entry) return;
      const key = normalizePackKey(entry.english);
      if (existingSet.has(key) || addingKeys.has(key)) return;

      setAddingKeys((previous) => new Set(previous).add(key));
      try {
        await addWord(entry);
        onWordAdded(key);
        toast.success("Ajouté à votre lexique");
      } catch {
        toast.error("Impossible d'ajouter ce mot. Réessayez.");
      } finally {
        setAddingKeys((previous) => {
          const next = new Set(previous);
          next.delete(key);
          return next;
        });
      }
    },
    [addingKeys, existingSet, onWordAdded, toast]
  );

  // ---------------------------------------------------------------------------
  // EXAM
  // ---------------------------------------------------------------------------
  if (view === "exam" && exam) {
    const item = exam.items[index];
    const total = exam.items.length;
    const answeredCount = answers.filter((value) => value !== null).length;
    const unanswered = total - answeredCount;
    const isLast = index === total - 1;
    const activeBlank = Number(/\[(\d)\]/.exec(item.prompt)?.[1]) || null;
    const selected = answers[index];

    return (
      <div className={styles.session}>
        <div className={styles.sessionHeader}>
          <button
            type="button"
            className={styles.iconButton}
            onClick={() => setConfirm("quit")}
            aria-label="Abandonner l'examen"
          >
            <X size={20} aria-hidden="true" />
          </button>

          <div className={styles.progressWrap}>
            <div className={styles.progressRow}>
              <span className={styles.progressLabel}>{exam.label}</span>
              <span className={styles.progressCount}>
                {index + 1} / {total}
              </span>
            </div>
            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-label="Questions répondues"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={answeredCount}
            >
              <div
                className={styles.progressFill}
                style={{ width: `${(answeredCount / total) * 100}%` }}
              />
            </div>
          </div>

          {exam.timed && (
            <span
              className={`${styles.timer} ${
                remaining <= WARNING_SECONDS ? styles.timerWarning : ""
              }`}
              role="timer"
              aria-label="Temps restant"
            >
              <Timer size={15} aria-hidden="true" />
              {formatClock(remaining)}
            </span>
          )}
        </div>

        {confirm && (
          <section className={styles.confirmBox} role="alert">
            <p className={styles.confirmTitle}>
              {confirm === "finish"
                ? unanswered > 0
                  ? `${unanswered} ${pluralize(unanswered, "question reste", "questions restent")} sans réponse. Terminer l'examen ?`
                  : "Terminer l'examen et voir la correction ?"
                : "Abandonner cet examen ? Votre progression ne sera pas enregistrée."}
            </p>
            <div className={styles.confirmActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setConfirm(null)}
              >
                Continuer
              </button>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={confirm === "finish" ? finishExam : backToHome}
              >
                {confirm === "finish" ? "Terminer" : "Abandonner"}
              </button>
            </div>
          </section>
        )}

        <section className={styles.questionCard}>
          <div className={styles.badges}>
            <span className={styles.badge}>{TOEIC_PART_LABELS[item.part]}</span>
          </div>

          {item.passage && (
            <article className={styles.passage} aria-label={item.passage.title}>
              <h3 className={styles.passageTitle}>{item.passage.title}</h3>
              <p className={styles.passageText}>
                {item.part === 6 ? (
                  <PassageText text={item.passage.text} activeBlank={activeBlank} />
                ) : (
                  item.passage.text
                )}
              </p>
            </article>
          )}

          <p className={styles.prompt}>
            {item.part === 5 ? (
              <PromptWithBlank
                prompt={item.prompt}
                fill={selected !== null ? item.choices[selected].label : null}
              />
            ) : (
              item.prompt
            )}
          </p>

          <div className={styles.choices} role="group" aria-label="Réponses possibles">
            {item.choices.map((choice, choiceIndex) => {
              const isSelected = selected === choiceIndex;
              return (
                <button
                  key={choice.label}
                  type="button"
                  aria-pressed={isSelected}
                  className={`${styles.choice} ${isSelected ? styles.choiceSelected : ""}`}
                  onClick={() => selectChoice(choiceIndex)}
                >
                  <span className={styles.choiceLetter} aria-hidden="true">
                    {String.fromCharCode(65 + choiceIndex)}
                  </span>
                  <span>{choice.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className={styles.navRow}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
            disabled={index === 0}
          >
            <ArrowLeft size={17} aria-hidden="true" />
            <span>Précédent</span>
          </button>
          {isLast ? (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => setConfirm("finish")}
            >
              <Check size={17} aria-hidden="true" />
              <span>Terminer</span>
            </button>
          ) : (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => setIndex((value) => Math.min(total - 1, value + 1))}
            >
              <span>Suivant</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          )}
        </div>

        <nav className={styles.questionMap} aria-label="Navigation entre les questions">
          {exam.items.map((entry, entryIndex) => (
            <button
              key={entry.id}
              type="button"
              className={`${styles.mapChip} ${
                answers[entryIndex] !== null ? styles.mapChipDone : ""
              } ${entryIndex === index ? styles.mapChipCurrent : ""}`}
              onClick={() => setIndex(entryIndex)}
              aria-label={`Question ${entry.number}${answers[entryIndex] !== null ? ", répondue" : ""}`}
              aria-current={entryIndex === index ? "step" : undefined}
            >
              {entry.number}
            </button>
          ))}
        </nav>

        {!confirm && (
          <button
            type="button"
            className={styles.finishLink}
            onClick={() => setConfirm("finish")}
          >
            Terminer l&apos;examen maintenant
          </button>
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // RESULTS
  // ---------------------------------------------------------------------------
  if (view === "results" && result) {
    const parts = Object.entries(result.byPart);

    return (
      <div className={styles.session}>
        <section className={styles.scoreCard}>
          <span className={styles.scoreIcon} aria-hidden="true">
            <Trophy size={26} />
          </span>
          <p className={styles.scoreValue}>
            {result.correct}/{result.total}
          </p>
          <h2 className={styles.scoreTitle}>
            {result.percent >= 85
              ? "Excellent niveau !"
              : result.percent >= 65
                ? "Bon résultat"
                : "À consolider"}
          </h2>
          <p className={styles.scoreSubtitle}>
            {result.percent}% de réussite · {result.label}
            {result.timed ? "" : " · sans chrono"} · {formatClock(result.durationSeconds)}
          </p>
          {typeof best[result.formatId] === "number" && (
            <p className={styles.bestLine}>
              Meilleur score pour ce format : {best[result.formatId]}%
            </p>
          )}
        </section>

        {parts.length > 1 && (
          <section className={styles.partsCard} aria-label="Résultat par partie">
            {parts.map(([part, stats]) => {
              const pct = Math.round((stats.correct / stats.total) * 100);
              return (
                <div key={part} className={styles.partRow}>
                  <div className={styles.partRowTop}>
                    <span>{TOEIC_PART_LABELS[part]}</span>
                    <span className={styles.partScore}>
                      {stats.correct}/{stats.total}
                    </span>
                  </div>
                  <div className={styles.progressTrack} aria-hidden="true">
                    <div className={styles.progressFill} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {result.wrong.length > 0 ? (
          <section className={styles.reviewSection}>
            <h3 className={styles.reviewHeading}>
              À revoir ({result.wrong.length})
            </h3>
            <ul className={styles.reviewList}>
              {result.wrong.map(({ item, selected }) => {
                const entry = item.word ? findPackEntry(item.word) : null;
                const key = entry ? normalizePackKey(entry.english) : null;
                const inLexicon = key ? existingSet.has(key) : false;
                const adding = key ? addingKeys.has(key) : false;

                return (
                  <li key={item.id} className={styles.reviewItem}>
                    <div className={styles.badges}>
                      <span className={styles.badge}>
                        Q{item.number} · {TOEIC_PART_LABELS[item.part]}
                      </span>
                    </div>
                    {item.passage && (
                      <p className={styles.reviewPassage}>{item.passage.title}</p>
                    )}
                    <p className={styles.reviewPrompt}>
                      {item.part === 5 ? (
                        <PromptWithBlank prompt={item.prompt} fill={item.correctAnswer} />
                      ) : (
                        item.prompt
                      )}
                    </p>
                    <p className={styles.reviewLine}>
                      <XCircle size={16} className={styles.iconWrong} aria-hidden="true" />
                      <span>
                        {selected === null
                          ? "Sans réponse"
                          : `Votre réponse : ${item.choices[selected].label}`}
                      </span>
                    </p>
                    <p className={styles.reviewLine}>
                      <CheckCircle2 size={16} className={styles.iconCorrect} aria-hidden="true" />
                      <span>
                        Bonne réponse : <strong>{item.correctAnswer}</strong>
                      </span>
                    </p>
                    <p className={styles.reviewExplanation}>{item.explanation_fr}</p>
                    {entry &&
                      (inLexicon ? (
                        <span className={styles.inLexicon}>
                          <Check size={14} aria-hidden="true" />« {shortLabel(entry.english)} » est dans votre lexique
                        </span>
                      ) : (
                        <button
                          type="button"
                          className={styles.addButton}
                          onClick={() => handleAddWord(item.word)}
                          disabled={adding}
                        >
                          <Plus size={15} aria-hidden="true" />
                          <span>{adding ? "Ajout…" : `Ajouter « ${shortLabel(entry.english)} » au lexique`}</span>
                        </button>
                      ))}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <p className={styles.perfectNote}>Aucune erreur : rien à revoir.</p>
        )}

        <div className={styles.resultActions}>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => startExam(result.formatId)}
          >
            <RotateCcw size={17} aria-hidden="true" />
            <span>Nouvel examen (même format)</span>
          </button>
          <button type="button" className={styles.secondaryButton} onClick={backToHome}>
            <ClipboardCheck size={17} aria-hidden="true" />
            <span>Choisir un autre format</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // HOME
  // ---------------------------------------------------------------------------
  return (
    <div className={styles.root}>
      <section className={styles.introCard}>
        <span className={styles.introEyebrow}>Examens blancs</span>
        <h2 className={styles.introTitle}>TOEIC Reading</h2>
        <p className={styles.introText}>
          Questions construites sur le vocabulaire et les structures du pack TOEIC.
          Pas de correction pendant l&apos;examen : le bilan détaille chaque erreur en
          français et permet d&apos;ajouter les mots manquants à votre lexique.
        </p>
        <label className={styles.timerToggle}>
          <input
            type="checkbox"
            checked={timed}
            onChange={(event) => setTimed(event.target.checked)}
          />
          <span>Chronomètre (rythme TOEIC)</span>
        </label>
      </section>

      <div className={styles.formatList}>
        {EXAM_FORMATS.map((format) => {
          const { count, seconds } = formatStats(format);
          const minutes = Math.round(seconds / 60);
          const score = best[format.id];

          return (
            <button
              key={format.id}
              type="button"
              className={styles.formatCard}
              onClick={() => startExam(format.id)}
            >
              <div className={styles.formatTop}>
                <span className={styles.formatLabel}>{format.label}</span>
                {typeof score === "number" && (
                  <span className={styles.bestChip}>Meilleur : {score}%</span>
                )}
              </div>
              <span className={styles.formatDescription}>{format.description}</span>
              <span className={styles.formatMeta}>
                {count} questions · ~{minutes} min
                {timed ? "" : " (sans chrono)"}
              </span>
            </button>
          );
        })}
      </div>

      <p className={styles.footnote}>
        Rythme indicatif : {SECONDS_PER_QUESTION[5]} s par phrase (Part 5),{" "}
        {SECONDS_PER_QUESTION[6]} s par blanc (Part 6), {SECONDS_PER_QUESTION[7]} s par
        question de lecture (Part 7).
      </p>
    </div>
  );
}
