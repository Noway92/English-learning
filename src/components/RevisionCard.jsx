import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Info,
  RotateCcw,
  Volume2,
  XCircle,
} from "lucide-react";
import { checkAnswer } from "../lib/answerCheck";
import { buildCloze, buildClozeOptions } from "../lib/cloze";
import { buildQcmOptions } from "../lib/qcm";
import { isSpeechSupported, speakEnglish } from "../lib/speech";
import { previewIntervals, RATINGS } from "../lib/srs";
import styles from "./RevisionCard.module.css";

const QCM_LETTERS = ["A", "B", "C", "D"];

const RATING_CONFIG = [
  {
    key: RATINGS.AGAIN,
    label: "À revoir",
    shortcut: "1",
    className: styles.ratingAgain,
  },
  {
    key: RATINGS.HARD,
    label: "Difficile",
    shortcut: "2",
    className: styles.ratingHard,
  },
  {
    key: RATINGS.GOOD,
    label: "Bien",
    shortcut: "3",
    className: styles.ratingGood,
  },
  {
    key: RATINGS.EASY,
    label: "Facile",
    shortcut: "4",
    className: styles.ratingEasy,
  },
];

export default function RevisionCard({
  item,
  mode,
  classicSubMode,
  listeningSubMode,
  allWords,
  audioAccent,
  audioRate,
  isAudioPending = false,
  onCancelPendingSpeech,
  onAudioAccentChange,
  onAudioRateChange,
  onRate,
}) {
  const { word, direction, isRetry } = item;
  const [wordsSnapshot] = useState(() => allWords);
  const [wordSnapshot] = useState(() => word);
  const [revealed, setRevealed] = useState(false);
  const [userInput, setUserInput] = useState("");
  const [typingResult, setTypingResult] = useState(null);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState(null);
  const [showListeningText, setShowListeningText] = useState(false);
  const inputRef = useRef(null);

  const speechSupported = isSpeechSupported();
  const effectiveDirection =
    mode === "listening"
      ? "en-to-fr"
      : mode === "context"
        ? "fr-to-en"
        : direction;
  const promptText =
    effectiveDirection === "en-to-fr" ? word.english : word.french;
  const answerText =
    effectiveDirection === "en-to-fr" ? word.french : word.english;
  const promptLang = effectiveDirection === "en-to-fr" ? "EN" : "FR";
  const answerLang = effectiveDirection === "en-to-fr" ? "FR" : "EN";

  const cloze = useMemo(
    () => (mode === "context" ? buildCloze(wordSnapshot) : null),
    [mode, wordSnapshot]
  );

  const wantsQcm =
    mode === "qcm" ||
    (mode === "listening" && listeningSubMode === "qcm") ||
    (mode === "context" && cloze !== null);

  const qcmOptions = useMemo(() => {
    if (!wantsQcm) return null;
    if (mode === "context") {
      return buildClozeOptions(wordSnapshot, wordsSnapshot);
    }
    return buildQcmOptions(wordSnapshot, wordsSnapshot, effectiveDirection);
  }, [wantsQcm, mode, wordSnapshot, wordsSnapshot, effectiveDirection]);

  const effectiveMode = useMemo(() => {
    if (mode === "listening") return "listening";
    if (mode === "context") {
      return cloze && qcmOptions ? "context" : "flashcard";
    }
    if (mode === "qcm") {
      return qcmOptions ? "qcm" : "flashcard";
    }
    return classicSubMode === "typing" ? "typing" : "flashcard";
  }, [mode, cloze, qcmOptions, classicSubMode]);

  const listeningAnswerKind =
    mode === "listening" && listeningSubMode === "qcm" && qcmOptions
      ? "qcm"
      : "typing";

  const intervals = useMemo(() => previewIntervals(word), [word]);

  const hasContext = Boolean(word.example_en || word.example_fr || word.notes);
  const accentShort = audioAccent === "en-GB" ? "UK" : "US";

  const handleSpeakWord = (event) => {
    event?.stopPropagation();
    onCancelPendingSpeech?.();
    speakEnglish(word.english, { accent: audioAccent, rate: audioRate });
  };

  const handleSpeakExample = (event) => {
    event?.stopPropagation();
    if (word.example_en) {
      onCancelPendingSpeech?.();
      speakEnglish(word.example_en, { accent: audioAccent, rate: audioRate });
    }
  };

  const handleSelectRate = (nextRate) => {
    onCancelPendingSpeech?.();
    onAudioRateChange(nextRate);
    if (speechSupported && word.english) {
      speakEnglish(word.english, { accent: audioAccent, rate: nextRate });
    }
  };

  const handleSelectAccent = (nextAccent) => {
    onCancelPendingSpeech?.();
    onAudioAccentChange(nextAccent);
    if (speechSupported && word.english) {
      speakEnglish(word.english, { accent: nextAccent, rate: audioRate });
    }
  };

  const handleCardBodyClick = (event) => {
    if (effectiveMode !== "flashcard" || revealed) return;
    if (event.target instanceof Element && event.target.closest("button")) {
      return;
    }
    setRevealed(true);
  };

  const handleTypingSubmit = (event) => {
    event.preventDefault();
    if (revealed) return;
    const trimmed = userInput.trim();
    const result = checkAnswer(trimmed, answerText);
    setTypingResult({ ...result, submittedValue: trimmed });
    setRevealed(true);
    inputRef.current?.blur();
  };

  const handleDontKnow = () => {
    if (revealed) return;
    setTypingResult({
      status: "wrong",
      matchedVariant: null,
      submittedValue: "",
    });
    setRevealed(true);
    inputRef.current?.blur();
  };

  const handleSelectQcm = (index) => {
    if (revealed) return;
    setSelectedOptionIndex(index);
    setRevealed(true);
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return;
      }

      const target = event.target;
      const isEditable =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isEditable) return;

      const isNativeControl =
        target instanceof HTMLElement &&
        (target.tagName === "BUTTON" || target.tagName === "A");

      if (event.code === "Space" || event.key === " ") {
        if (isNativeControl) return;
        const canSpeakNow =
          speechSupported &&
          Boolean(word.english) &&
          (mode === "listening" ||
            revealed ||
            effectiveDirection === "en-to-fr");
        if (canSpeakNow) {
          event.preventDefault();
          onCancelPendingSpeech?.();
          speakEnglish(word.english, { accent: audioAccent, rate: audioRate });
        }
        return;
      }

      if (event.key === "Enter") {
        if (isNativeControl) return;
        if (!revealed && effectiveMode === "flashcard") {
          event.preventDefault();
          setRevealed(true);
        }
        return;
      }

      if (revealed) {
        if (event.key === "1") {
          event.preventDefault();
          onRate(RATINGS.AGAIN);
        } else if (event.key === "2") {
          event.preventDefault();
          onRate(RATINGS.HARD);
        } else if (event.key === "3") {
          event.preventDefault();
          onRate(RATINGS.GOOD);
        } else if (event.key === "4") {
          event.preventDefault();
          onRate(RATINGS.EASY);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    audioAccent,
    audioRate,
    effectiveDirection,
    effectiveMode,
    mode,
    onCancelPendingSpeech,
    onRate,
    revealed,
    speechSupported,
    word.english,
  ]);

  const showFrontAudio =
    effectiveMode !== "listening" &&
    effectiveDirection === "en-to-fr" &&
    speechSupported &&
    Boolean(word.english);

  const showQcmList =
    (effectiveMode === "qcm" ||
      effectiveMode === "context" ||
      (effectiveMode === "listening" && listeningAnswerKind === "qcm")) &&
    Array.isArray(qcmOptions);

  const showTypingForm =
    !revealed &&
    (effectiveMode === "typing" ||
      (effectiveMode === "listening" && listeningAnswerKind === "typing"));

  const showBackAudio =
    speechSupported &&
    Boolean(word.english) &&
    effectiveMode !== "listening" &&
    !(effectiveMode === "qcm" && effectiveDirection === "en-to-fr");

  const showTranslationWord = effectiveMode !== "qcm";
  const showTranslationBlock = showTranslationWord || showBackAudio;
  const showAnswerSection =
    revealed && (Boolean(typingResult) || showTranslationBlock || hasContext);

  return (
    <div className={styles.wrapper}>
      <article
        className={`${styles.card} ${
          effectiveMode === "flashcard" && !revealed ? styles.cardTappable : ""
        }`}
        onClick={handleCardBodyClick}
      >
        <div className={styles.metaRow}>
          <div className={styles.metaLeft}>
            <span className={styles.langBadge}>
              {effectiveMode === "listening"
                ? "Écoute · EN → FR"
                : effectiveMode === "context"
                  ? "En contexte"
                  : `${promptLang} → ${answerLang}`}
            </span>
            {word.category && (
              <span className={styles.categoryChip}>{word.category}</span>
            )}
          </div>

          {isRetry && (
            <span className={styles.retryBadge}>
              <RotateCcw size={12} aria-hidden="true" />
              <span>À revoir</span>
            </span>
          )}
        </div>

        {effectiveMode === "listening" ? (
          <div className={styles.listeningBlock}>
            <button
              type="button"
              className={`${styles.listenHeroBtn} ${
                isAudioPending ? styles.listenHeroBtnPending : ""
              }`}
              onClick={handleSpeakWord}
              disabled={!speechSupported}
              aria-label="Écouter le mot en anglais"
            >
              <Volume2 size={34} aria-hidden="true" />
            </button>

            <span className={styles.listenLabel}>
              {!speechSupported
                ? "Audio indisponible"
                : isAudioPending
                  ? "Prêt…"
                  : "Appuyez pour réécouter"}
            </span>

            {!speechSupported && (
              <p className={styles.speechNotice} role="status">
                La synthèse vocale n&apos;est pas disponible sur ce navigateur.
                Affichez le mot pour continuer.
              </p>
            )}

            <div className={styles.listenControls}>
              <div
                className={styles.pillGroup}
                role="group"
                aria-label="Vitesse de lecture"
              >
                <button
                  type="button"
                  className={`${styles.pillBtn} ${
                    audioRate === 1 ? styles.pillBtnActive : ""
                  }`}
                  onClick={() => handleSelectRate(1)}
                  aria-pressed={audioRate === 1}
                >
                  1×
                </button>
                <button
                  type="button"
                  className={`${styles.pillBtn} ${
                    audioRate === 0.75 ? styles.pillBtnActive : ""
                  }`}
                  onClick={() => handleSelectRate(0.75)}
                  aria-pressed={audioRate === 0.75}
                >
                  0.75×
                </button>
              </div>

              <div
                className={styles.pillGroup}
                role="group"
                aria-label="Accent anglais"
              >
                <button
                  type="button"
                  className={`${styles.pillBtn} ${
                    audioAccent === "en-US" ? styles.pillBtnActive : ""
                  }`}
                  onClick={() => handleSelectAccent("en-US")}
                  aria-pressed={audioAccent === "en-US"}
                >
                  US
                </button>
                <button
                  type="button"
                  className={`${styles.pillBtn} ${
                    audioAccent === "en-GB" ? styles.pillBtnActive : ""
                  }`}
                  onClick={() => handleSelectAccent("en-GB")}
                  aria-pressed={audioAccent === "en-GB"}
                >
                  UK
                </button>
              </div>
            </div>

            {!revealed &&
              (showListeningText ? (
                <p className={styles.listeningWordReveal}>{word.english}</p>
              ) : (
                <button
                  type="button"
                  className={styles.revealTextBtn}
                  onClick={() => setShowListeningText(true)}
                >
                  <Eye size={16} aria-hidden="true" />
                  <span>Afficher le mot</span>
                </button>
              ))}
          </div>
        ) : (
          <div className={styles.promptBlock}>
            {effectiveMode === "context" && cloze ? (
              <>
                <p className={styles.clozeSentence}>
                  {cloze.before}
                  <span
                    className={`${styles.clozeBlank} ${
                      revealed ? styles.clozeBlankFilled : ""
                    }`}
                    {...(revealed ? {} : { role: "img", "aria-label": "blanc" })}
                  >
                    {revealed ? cloze.blank : "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"}
                  </span>
                  {cloze.after}
                </p>
                <span className={styles.clozeHint}>
                  Indice : {word.french}
                </span>
              </>
            ) : (
              <p className={styles.promptWord}>{promptText}</p>
            )}

            {showFrontAudio && (
              <button
                type="button"
                className={styles.audioButton}
                onClick={handleSpeakWord}
                aria-label={`Écouter ${word.english}`}
              >
                <Volume2 size={18} aria-hidden="true" />
                <span>Écouter</span>
                <span className={styles.audioAccentTag}>{accentShort}</span>
              </button>
            )}

            {effectiveMode === "flashcard" && !revealed && (
              <span className={styles.tapHint}>
                Touchez la carte ou le bouton pour voir la réponse
              </span>
            )}
          </div>
        )}

        {effectiveMode === "flashcard" && !revealed && (
          <button
            type="button"
            className={styles.revealPrimaryBtn}
            onClick={() => setRevealed(true)}
          >
            <span>Voir la réponse</span>
          </button>
        )}

        {showTypingForm && (
          <form className={styles.typingForm} onSubmit={handleTypingSubmit}>
            <label htmlFor={`answer-${item.uid}`} className="sr-only">
              Votre réponse
            </label>
            <input
              ref={inputRef}
              id={`answer-${item.uid}`}
              type="text"
              className={styles.typingInput}
              value={userInput}
              onChange={(event) => setUserInput(event.target.value)}
              placeholder={
                effectiveDirection === "en-to-fr"
                  ? "Traduction en français..."
                  : "Mot en anglais..."
              }
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="off"
              enterKeyHint="done"
            />
            <div className={styles.typingActions}>
              <button type="submit" className={styles.submitBtn}>
                Vérifier
              </button>
              <button
                type="button"
                className={styles.skipBtn}
                onClick={handleDontKnow}
              >
                Je ne sais pas
              </button>
            </div>
          </form>
        )}

        {showQcmList && (
          <div
            className={styles.qcmGrid}
            role="group"
            aria-label="Choix de réponse"
          >
            {qcmOptions.map((option, index) => {
              const isSelected = selectedOptionIndex === index;
              let stateClass = "";
              let statusIcon = null;

              if (revealed) {
                if (option.isCorrect) {
                  stateClass = styles.qcmCorrect;
                  statusIcon = (
                    <CheckCircle2
                      size={20}
                      className={styles.qcmStatusIcon}
                      aria-hidden="true"
                    />
                  );
                } else if (isSelected) {
                  stateClass = styles.qcmWrong;
                  statusIcon = (
                    <XCircle
                      size={20}
                      className={styles.qcmStatusIcon}
                      aria-hidden="true"
                    />
                  );
                } else {
                  stateClass = styles.qcmMuted;
                }
              }

              return (
                <button
                  key={`${item.uid}-opt-${index}`}
                  type="button"
                  className={`${styles.qcmOption} ${stateClass}`}
                  onClick={() => handleSelectQcm(index)}
                  disabled={revealed}
                >
                  <span className={styles.qcmLetter} aria-hidden="true">
                    {QCM_LETTERS[index]}
                  </span>
                  <span className={styles.qcmLabel}>{option.label}</span>
                  {statusIcon}
                </button>
              );
            })}
          </div>
        )}

        {showAnswerSection && (
          <div className={styles.answerSection} aria-live="polite">
            {typingResult && (
              <div
                className={`${styles.feedbackBanner} ${
                  typingResult.status === "exact"
                    ? styles.feedbackExact
                    : typingResult.status === "close"
                      ? styles.feedbackClose
                      : styles.feedbackWrong
                }`}
              >
                {typingResult.status === "exact" ? (
                  <CheckCircle2
                    size={20}
                    className={styles.feedbackIcon}
                    aria-hidden="true"
                  />
                ) : typingResult.status === "close" ? (
                  <AlertTriangle
                    size={20}
                    className={styles.feedbackIcon}
                    aria-hidden="true"
                  />
                ) : (
                  <XCircle
                    size={20}
                    className={styles.feedbackIcon}
                    aria-hidden="true"
                  />
                )}
                <div className={styles.feedbackBody}>
                  <p className={styles.feedbackTitle}>
                    {typingResult.status === "exact"
                      ? "Exact !"
                      : typingResult.status === "close"
                        ? "Presque !"
                        : "À revoir"}
                  </p>
                  {typingResult.status === "close" && (
                    <p className={styles.feedbackDetail}>
                      Forme exacte :{" "}
                      <strong>
                        {typingResult.matchedVariant || answerText}
                      </strong>
                    </p>
                  )}
                  {typingResult.status === "wrong" && (
                    <p className={styles.feedbackDetail}>
                      {typingResult.submittedValue ? (
                        <>
                          Votre réponse : {typingResult.submittedValue} · Bonne
                          réponse : <strong>{answerText}</strong>
                        </>
                      ) : (
                        <>
                          Bonne réponse : <strong>{answerText}</strong>
                        </>
                      )}
                    </p>
                  )}
                </div>
              </div>
            )}

            {showTranslationBlock && (
              <div className={styles.translationBlock}>
                {showTranslationWord &&
                  (effectiveMode === "listening" ? (
                    <div className={styles.answerPairRow}>
                      <span className={styles.answerEnglishSub}>
                        {word.english}
                      </span>
                      <p className={styles.answerWord}>{word.french}</p>
                    </div>
                  ) : (
                    <p className={styles.answerWord}>{answerText}</p>
                  ))}

                {showBackAudio && (
                  <div className={styles.answerAudioRow}>
                    <button
                      type="button"
                      className={styles.audioButton}
                      onClick={handleSpeakWord}
                      aria-label={`Écouter ${word.english}`}
                    >
                      <Volume2 size={18} aria-hidden="true" />
                      <span>Écouter le mot</span>
                      <span className={styles.audioAccentTag}>
                        {accentShort}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {hasContext && (
              <div className={styles.contextBox}>
                {(word.example_en || word.example_fr) && (
                  <div className={styles.exampleBlock}>
                    <div className={styles.exampleTexts}>
                      {word.example_en && (
                        <p className={styles.exampleEn}>
                          &laquo;&nbsp;{word.example_en}&nbsp;&raquo;
                        </p>
                      )}
                      {word.example_fr && (
                        <p className={styles.exampleFr}>{word.example_fr}</p>
                      )}
                    </div>
                    {word.example_en && speechSupported && (
                      <button
                        type="button"
                        className={styles.exampleAudioBtn}
                        onClick={handleSpeakExample}
                        aria-label="Écouter la phrase d'exemple"
                      >
                        <Volume2 size={17} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}

                {word.notes && (
                  <div
                    className={`${styles.notesRow} ${
                      !word.example_en && !word.example_fr
                        ? styles.notesRowOnly
                        : ""
                    }`}
                  >
                    <Info
                      size={15}
                      className={styles.notesIcon}
                      aria-hidden="true"
                    />
                    <p>{word.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </article>

      {revealed && (
        <div
          className={styles.ratingSection}
          role="group"
          aria-label="Évaluer votre mémorisation"
        >
          <p className={styles.ratingPrompt}>Comment avez-vous trouvé ce mot ?</p>
          <div className={styles.ratingGrid}>
            {RATING_CONFIG.map((cfg) => (
              <button
                key={cfg.key}
                type="button"
                className={`${styles.ratingBtn} ${cfg.className}`}
                onClick={() => onRate(cfg.key)}
              >
                <span className={styles.ratingKey} aria-hidden="true">
                  {cfg.shortcut}
                </span>
                <span className={styles.ratingLabel}>{cfg.label}</span>
                <span className={styles.ratingInterval}>
                  {intervals[cfg.key]}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={styles.shortcutHint} aria-hidden="true">
        {speechSupported && (
          <span className={styles.shortcutItem}>
            <kbd className={styles.kbd}>Espace</kbd>
            <span>Audio</span>
          </span>
        )}
        {effectiveMode === "flashcard" && !revealed && (
          <span className={styles.shortcutItem}>
            <kbd className={styles.kbd}>Entrée</kbd>
            <span>Voir la réponse</span>
          </span>
        )}
        {revealed && (
          <span className={styles.shortcutItem}>
            <kbd className={styles.kbd}>1</kbd>–
            <kbd className={styles.kbd}>4</kbd>
            <span>Noter</span>
          </span>
        )}
      </div>
    </div>
  );
}
