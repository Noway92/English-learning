import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Headphones,
  Plus,
  RotateCcw,
  Square,
  Timer,
  Trophy,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { findPackEntry, normalizePackKey } from "../data/toeicPack";
import { usePrefs } from "../context/prefsContext";
import { useToast } from "../context/toastContext";
import { isSpeechSupported, speakSequence, stopSpeech } from "../lib/speech";
import {
  EXAMS,
  LISTENING_PARTS,
  SCOPES,
  SECONDS_PER_QUESTION,
  TOEIC_PART_LABELS,
  buildExam,
  examDurationSeconds,
  examStats,
  formatClock,
  scoreExam,
  unitIdsOf,
} from "../lib/toeicExam";
import { addWord, recordActivity } from "../lib/vocabApi";
import PackImportCard from "./PackImportCard";
import styles from "./ToeicExam.module.css";

const STORAGE_KEY = "vocab_toeic_v2";
const WARNING_SECONDS = 60;

const AUDIO_HINTS = {
  2: "Écoutez la question puis les trois réponses (A, B, C), puis choisissez.",
  3: "Écoutez la conversation, puis répondez aux questions.",
  4: "Écoutez l'exposé, puis répondez aux questions.",
};

function readStore() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return {
      best: parsed && typeof parsed.best === "object" && parsed.best ? parsed.best : {},
      seen: Array.isArray(parsed?.seen) ? parsed.seen : [],
    };
  } catch {
    return { best: {}, seen: [] };
  }
}

function writeStore(store) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Stockage indisponible (navigation privée) : meilleurs scores et questions vues ne sont pas gardés.
  }
}

function pluralize(count, singular, plural) {
  return count > 1 ? plural : singular;
}

// "allow someone to + base verb" -> "allow someone to" (libellé court pour les boutons)
function shortLabel(english) {
  return english.replace(/\s\+.*$/, "");
}

function minutes(seconds) {
  return Math.max(1, Math.round(seconds / 60));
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

function Transcript({ lines, withSpeakers }) {
  return (
    <div className={styles.transcript}>
      {lines.map((line, index) => (
        <p key={index} className={styles.transcriptLine}>
          {withSpeakers && (
            <span className={styles.transcriptSpeaker}>
              {line.speaker === "W" ? "Femme" : "Homme"}
            </span>
          )}
          {line.text}
        </p>
      ))}
    </div>
  );
}

export default function ToeicExam({
  existingSet,
  lexiconReady = true,
  onWordAdded,
  onSessionChange,
}) {
  const toast = useToast();
  const { prefs } = usePrefs();
  const speechSupported = isSpeechSupported();

  const [view, setView] = useState("home"); // "home" | "detail" | "exam" | "results"
  const [selectedExamId, setSelectedExamId] = useState("ex1");
  const [timed, setTimed] = useState(true);
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [confirm, setConfirm] = useState(null); // null | "finish" | "quit"
  const [result, setResult] = useState(null);
  const [store, setStore] = useState(readStore);
  const [playingKey, setPlayingKey] = useState(null);
  const [showText, setShowText] = useState(false);
  const [addingKeys, setAddingKeys] = useState(() => new Set());

  const examRef = useRef(null);
  const answersRef = useRef([]);
  const startedAtRef = useRef(0);
  const endAtRef = useRef(0);
  const storeRef = useRef(store);

  useEffect(() => {
    storeRef.current = store;
    writeStore(store);
  }, [store]);

  useEffect(() => {
    onSessionChange(view === "exam");
  }, [view, onSessionChange]);

  useEffect(() => {
    return () => onSessionChange(false);
  }, [onSessionChange]);

  // Nouvel écran ou nouvelle question : retour en haut de page et arrêt de l'audio.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    return () => {
      stopSpeech();
      setPlayingKey(null);
    };
  }, [view, index]);

  const finishExam = useCallback(() => {
    const current = examRef.current;
    if (!current) return;

    const score = scoreExam(current.items, answersRef.current);
    const bestKey = `${current.examId}:${current.scopeId}`;

    setResult({
      ...score,
      examId: current.examId,
      scopeId: current.scopeId,
      label: current.label,
      timed: current.timed,
      bestKey,
      durationSeconds: Math.round((Date.now() - startedAtRef.current) / 1000),
    });
    setStore((previous) => {
      const old = previous.best[bestKey];
      return {
        best:
          typeof old === "number" && old >= score.percent
            ? previous.best
            : { ...previous.best, [bestKey]: score.percent },
        seen: [...new Set([...previous.seen, ...unitIdsOf(current.items)])],
      };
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
    (examId, scopeId) => {
      const built = buildExam(examId, scopeId, {
        seen: new Set(storeRef.current.seen),
      });
      if (!built) return;

      const prepared = { ...built, timed };
      const total = examDurationSeconds(prepared.items);
      const initialAnswers = prepared.items.map(() => null);

      examRef.current = prepared;
      answersRef.current = initialAnswers;
      startedAtRef.current = Date.now();
      endAtRef.current = Date.now() + total * 1000;

      setSelectedExamId(examId);
      setExam(prepared);
      setAnswers(initialAnswers);
      setIndex(0);
      setRemaining(total);
      setConfirm(null);
      setResult(null);
      setShowText(false);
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

  const goTo = useCallback((nextView) => {
    examRef.current = null;
    setExam(null);
    setResult(null);
    setConfirm(null);
    setView(nextView);
  }, []);

  const toggleAudio = useCallback(
    (key, segments) => {
      if (playingKey === key) {
        stopSpeech();
        setPlayingKey(null);
        return;
      }
      const started = speakSequence(segments, {
        accent: prefs.accent,
        rate: prefs.speechRate,
        onEnd: () => setPlayingKey((current) => (current === key ? null : current)),
      });
      setPlayingKey(started ? key : null);
    },
    [playingKey, prefs.accent, prefs.speechRate]
  );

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

  const handleWordsAdded = useCallback(
    (keys) => keys.forEach((key) => onWordAdded(key)),
    [onWordAdded]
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
    const isListening = LISTENING_PARTS.includes(item.part);
    const audioKey = item.part === 2 ? item.id : item.passage?.id;
    const textVisible = showText || !speechSupported;
    const showChoiceText = !item.hideChoiceText || textVisible;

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
                onClick={
                  confirm === "finish" ? finishExam : () => goTo("detail")
                }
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

          {isListening && (
            <div className={styles.audioBox}>
              <p className={styles.audioHint}>{AUDIO_HINTS[item.part]}</p>
              {speechSupported ? (
                <>
                  <button
                    type="button"
                    className={`${styles.audioButton} ${
                      playingKey === audioKey ? styles.audioButtonActive : ""
                    }`}
                    onClick={() => toggleAudio(audioKey, item.audio)}
                  >
                    {playingKey === audioKey ? (
                      <Square size={17} aria-hidden="true" />
                    ) : (
                      <Volume2 size={19} aria-hidden="true" />
                    )}
                    <span>{playingKey === audioKey ? "Arrêter" : "Écouter"}</span>
                  </button>
                  <span className="sr-only" role="status">
                    {playingKey === audioKey ? "Lecture en cours" : ""}
                  </span>
                  <label className={styles.textToggle}>
                    <input
                      type="checkbox"
                      checked={showText}
                      onChange={(event) => setShowText(event.target.checked)}
                    />
                    <span>Afficher le texte (aide, son coupé)</span>
                  </label>
                </>
              ) : (
                <p className={styles.audioFallback}>
                  La synthèse vocale n&apos;est pas disponible sur ce navigateur : le texte est
                  affiché à la place.
                </p>
              )}
              {textVisible && item.part !== 2 && (
                <Transcript lines={item.audio} withSpeakers={item.part === 3} />
              )}
            </div>
          )}

          {!isListening && item.passage && (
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

          {(item.part !== 2 || textVisible) && (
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
          )}

          <div className={styles.choices} role="group" aria-label="Réponses possibles">
            {item.choices.map((choice, choiceIndex) => {
              const isSelected = selected === choiceIndex;
              const letter = String.fromCharCode(65 + choiceIndex);
              return (
                <button
                  key={choice.label}
                  type="button"
                  aria-pressed={isSelected}
                  className={`${styles.choice} ${isSelected ? styles.choiceSelected : ""} ${
                    showChoiceText ? "" : styles.choiceLetterOnly
                  }`}
                  onClick={() => selectChoice(choiceIndex)}
                >
                  <span className={styles.choiceLetter} aria-hidden="true">
                    {letter}
                  </span>
                  {showChoiceText ? (
                    <span>{choice.label}</span>
                  ) : (
                    <span className="sr-only">Réponse {letter}</span>
                  )}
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
    const bestScore = store.best[result.bestKey];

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
          {typeof bestScore === "number" && (
            <p className={styles.bestLine}>Meilleur score pour ce choix : {bestScore}%</p>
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
            <h3 className={styles.reviewHeading}>À revoir ({result.wrong.length})</h3>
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
                      ) : item.part === 2 ? (
                        <>Question entendue : « {item.prompt} »</>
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
                    {item.part >= 3 && item.part <= 4 && item.passage?.lines && (
                      <details className={styles.transcriptDetails}>
                        <summary>Voir la transcription</summary>
                        <Transcript lines={item.passage.lines} withSpeakers={item.part === 3} />
                      </details>
                    )}
                    {entry &&
                      lexiconReady &&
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
                          <span>
                            {adding
                              ? "Ajout…"
                              : `Ajouter « ${shortLabel(entry.english)} » au lexique`}
                          </span>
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
            onClick={() => startExam(result.examId, result.scopeId)}
          >
            <RotateCcw size={17} aria-hidden="true" />
            <span>
              {result.examId === "mix" ? "Nouveau mix aléatoire" : "Refaire cet examen"}
            </span>
          </button>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => {
              setSelectedExamId(result.examId);
              goTo("detail");
            }}
          >
            <span>Autres parties</span>
          </button>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => goTo("home")}
          >
            <span>Tous les TOEIC</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // DETAIL : un TOEIC (fixe ou mix), examen complet ou une seule partie
  // ---------------------------------------------------------------------------
  if (view === "detail") {
    const selectedExam = EXAMS.find((item) => item.id === selectedExamId) ?? EXAMS[0];
    const isMix = selectedExam.kind === "mix";
    const fullStats = examStats("full");
    const fullBest = store.best[`${selectedExam.id}:full`];

    return (
      <div className={styles.root}>
        <button type="button" className={styles.backButton} onClick={() => goTo("home")}>
          <ArrowLeft size={17} aria-hidden="true" />
          <span>Tous les TOEIC</span>
        </button>

        <section className={styles.introCard}>
          <span className={isMix ? styles.tagMix : styles.tagFixed}>
            {isMix ? "Mix aléatoire" : "Contenu fixe"}
          </span>
          <h2 className={styles.introTitle}>{selectedExam.label}</h2>
          <p className={styles.introText}>
            {isMix
              ? "Questions tirées au hasard dans toute la banque, en priorité celles que vous n'avez pas encore vues. Ce mix change à chaque fois."
              : "Ce sont toujours les mêmes questions, ce qui permet de se comparer d'une fois sur l'autre. Seul l'ordre des questions et des réponses est mélangé."}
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

        <button
          type="button"
          className={styles.fullButton}
          onClick={() => startExam(selectedExam.id, "full")}
        >
          <span className={styles.formatTop}>
            <span className={styles.fullLabel}>Examen complet</span>
            {typeof fullBest === "number" && (
              <span className={styles.bestChipOnAccent}>Meilleur : {fullBest}%</span>
            )}
          </span>
          <span className={styles.fullMeta}>
            Écoute + lecture · {fullStats.count} questions · ~{minutes(fullStats.seconds)} min
            {timed ? "" : " (sans chrono)"}
          </span>
        </button>

        <h3 className={styles.sectionTitle}>Ou une seule partie</h3>
        <div className={styles.formatList}>
          {SCOPES.filter((scope) => scope.id !== "full").map((scope) => {
            const stats = examStats(scope.id);
            const best = store.best[`${selectedExam.id}:${scope.id}`];
            const isListeningScope = LISTENING_PARTS.includes(scope.parts[0]);

            return (
              <button
                key={scope.id}
                type="button"
                className={styles.formatCard}
                onClick={() => startExam(selectedExam.id, scope.id)}
              >
                <div className={styles.formatTop}>
                  <span className={styles.formatLabel}>
                    {isListeningScope ? (
                      <Headphones size={16} aria-hidden="true" />
                    ) : (
                      <BookOpen size={16} aria-hidden="true" />
                    )}
                    {scope.label}
                  </span>
                  {typeof best === "number" && (
                    <span className={styles.bestChip}>Meilleur : {best}%</span>
                  )}
                </div>
                <span className={styles.formatMeta}>
                  {stats.count} questions · ~{minutes(stats.seconds)} min
                </span>
              </button>
            );
          })}
        </div>

        {!speechSupported && (
          <p className={styles.footnote}>
            La synthèse vocale n&apos;est pas disponible ici : en écoute, le texte sera affiché
            à la place de l&apos;audio.
          </p>
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // HOME : pack + les 6 TOEIC
  // ---------------------------------------------------------------------------
  return (
    <div className={styles.root}>
      <section className={styles.introCard}>
        <span className={styles.introEyebrow}>Examens blancs</span>
        <h2 className={styles.introTitle}>TOEIC</h2>
        <p className={styles.introText}>
          Cinq examens fixes et un mix aléatoire, tous construits sur les mots du pack TOEIC.
          Écoute (Parts 2 à 4, lue par la voix de votre téléphone) et lecture (Parts 5 à 7).
          Pas de correction pendant l&apos;examen : le bilan explique chaque erreur en français.
        </p>
      </section>

      <PackImportCard
        existingSet={existingSet}
        ready={lexiconReady}
        onWordsAdded={handleWordsAdded}
      />

      <h3 className={styles.sectionTitle}>Choisissez un TOEIC</h3>
      <div className={styles.formatList}>
        {EXAMS.map((item) => {
          const stats = examStats("full");
          const best = store.best[`${item.id}:full`];
          const isMix = item.kind === "mix";

          return (
            <button
              key={item.id}
              type="button"
              className={`${styles.formatCard} ${isMix ? styles.formatCardMix : ""}`}
              onClick={() => {
                setSelectedExamId(item.id);
                setView("detail");
              }}
            >
              <div className={styles.formatTop}>
                <span className={styles.formatLabel}>{item.label}</span>
                {typeof best === "number" && (
                  <span className={styles.bestChip}>Meilleur : {best}%</span>
                )}
              </div>
              <span className={isMix ? styles.tagMix : styles.tagFixed}>
                {isMix ? "Mix aléatoire" : "Contenu fixe"}
              </span>
              <span className={styles.formatDescription}>
                {isMix
                  ? "Tirage au hasard, différent à chaque fois."
                  : "Toujours les mêmes questions."}
              </span>
              <span className={styles.formatMeta}>
                {stats.count} questions · ~{minutes(stats.seconds)} min
              </span>
            </button>
          );
        })}
      </div>

      <p className={styles.footnote}>
        Rythme indicatif : {SECONDS_PER_QUESTION[2]} s par question de Part 2,{" "}
        {SECONDS_PER_QUESTION[3]} s en Parts 3 et 4, {SECONDS_PER_QUESTION[5]} s par phrase,{" "}
        {SECONDS_PER_QUESTION[6]} s par blanc et {SECONDS_PER_QUESTION[7]} s par question de
        lecture.
      </p>
    </div>
  );
}
