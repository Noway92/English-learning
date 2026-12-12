import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertCircle, ChevronDown, X } from "lucide-react";
import { useToast } from "../context/toastContext";
import { BASE_CATEGORIES } from "../lib/categories";
import { addWord, updateWord } from "../lib/vocabApi";
import styles from "./WordModal.module.css";

const UNDERSTANDING_OPTIONS = [
  {
    value: "bad",
    label: "À apprendre",
    dotClass: styles.dotBad,
    activeClass: styles.levelActiveBad,
  },
  {
    value: "medium",
    label: "Moyen",
    dotClass: styles.dotMedium,
    activeClass: styles.levelActiveMedium,
  },
  {
    value: "good",
    label: "Bien",
    dotClass: styles.dotGood,
    activeClass: styles.levelActiveGood,
  },
  {
    value: "perfect",
    label: "Maîtrisé",
    dotClass: styles.dotPerfect,
    activeClass: styles.levelActivePerfect,
  },
];

function normalizeUnderstanding(value) {
  if (
    value === "bad" ||
    value === "medium" ||
    value === "good" ||
    value === "perfect"
  ) {
    return value;
  }
  return "bad";
}

function WordModalContent({ word, categories, onClose, onSaved }) {
  const isEdit = Boolean(word?.id);
  const toast = useToast();
  const baseId = useId();
  const rootRef = useRef(null);
  const contextRef = useRef(null);
  const contextScrollRafRef = useRef(null);
  const focusScrollTimerRef = useRef(null);
  const englishInputRef = useRef(null);
  const frenchInputRef = useRef(null);

  const categoryOptions = useMemo(() => {
    const source =
      Array.isArray(categories) && categories.length > 0
        ? categories
        : BASE_CATEGORIES;
    const currentCategory =
      typeof word?.category === "string" ? word.category.trim() : "";

    if (currentCategory && !source.includes(currentCategory)) {
      return [...source, currentCategory];
    }
    return source;
  }, [categories, word]);

  const initialCategory = useMemo(() => {
    const raw = typeof word?.category === "string" ? word.category.trim() : "";
    if (raw) return raw;
    return categoryOptions[0] || "Other";
  }, [word, categoryOptions]);

  const hasInitialContext = Boolean(
    (typeof word?.example_en === "string" && word.example_en.trim()) ||
      (typeof word?.example_fr === "string" && word.example_fr.trim()) ||
      (typeof word?.notes === "string" && word.notes.trim())
  );

  const [english, setEnglish] = useState(() => word?.english ?? "");
  const [french, setFrench] = useState(() => word?.french ?? "");
  const [category, setCategory] = useState(() => initialCategory);
  const [understanding, setUnderstanding] = useState(() =>
    normalizeUnderstanding(word?.understanding)
  );
  const [exampleEn, setExampleEn] = useState(() => word?.example_en ?? "");
  const [exampleFr, setExampleFr] = useState(() => word?.example_fr ?? "");
  const [notes, setNotes] = useState(() => word?.notes ?? "");
  const [contextOpen, setContextOpen] = useState(() => hasInitialContext);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)")?.matches) {
      englishInputRef.current?.focus();
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
      if (contextScrollRafRef.current !== null) {
        window.cancelAnimationFrame(contextScrollRafRef.current);
        contextScrollRafRef.current = null;
      }
      if (focusScrollTimerRef.current !== null) {
        window.clearTimeout(focusScrollTimerRef.current);
        focusScrollTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const rootEl = rootRef.current;
    const vv = window.visualViewport;
    if (!rootEl || !vv) return;

    const syncViewport = () => {
      if (window.innerWidth < 768) {
        rootEl.style.height = `${vv.height}px`;
        rootEl.style.top = `${vv.offsetTop}px`;
        rootEl.style.bottom = "auto";
      } else {
        rootEl.style.height = "";
        rootEl.style.top = "";
        rootEl.style.bottom = "";
      }
    };

    syncViewport();
    vv.addEventListener("resize", syncViewport);
    vv.addEventListener("scroll", syncViewport);
    window.addEventListener("resize", syncViewport);

    return () => {
      vv.removeEventListener("resize", syncViewport);
      vv.removeEventListener("scroll", syncViewport);
      window.removeEventListener("resize", syncViewport);
      rootEl.style.height = "";
      rootEl.style.top = "";
      rootEl.style.bottom = "";
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, saving]);

  const filledContextCount =
    (exampleEn.trim() ? 1 : 0) +
    (exampleFr.trim() ? 1 : 0) +
    (notes.trim() ? 1 : 0);

  const handleBackdropClick = () => {
    if (!saving) {
      onClose();
    }
  };

  const handleToggleContext = () => {
    const nextOpen = !contextOpen;
    setContextOpen(nextOpen);

    if (contextScrollRafRef.current !== null) {
      window.cancelAnimationFrame(contextScrollRafRef.current);
      contextScrollRafRef.current = null;
    }

    if (nextOpen) {
      contextScrollRafRef.current = window.requestAnimationFrame(() => {
        contextScrollRafRef.current = null;
        contextRef.current?.scrollIntoView?.({
          behavior: "smooth",
          block: "nearest",
        });
      });
    }
  };

  const handleBodyFocusCapture = (event) => {
    if (window.innerWidth >= 768) return;
    const target = event.target;
    if (
      !(target instanceof HTMLElement) ||
      (target.tagName !== "INPUT" && target.tagName !== "TEXTAREA")
    ) {
      return;
    }

    if (focusScrollTimerRef.current !== null) {
      window.clearTimeout(focusScrollTimerRef.current);
    }
    focusScrollTimerRef.current = window.setTimeout(() => {
      focusScrollTimerRef.current = null;
      if (target.isConnected && document.activeElement === target) {
        target.scrollIntoView?.({ behavior: "smooth", block: "center" });
      }
    }, 150);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const cleanEnglish = english.trim();
    const cleanFrench = french.trim();

    if (!cleanEnglish) {
      setError("Veuillez saisir le mot ou l'expression en anglais.");
      englishInputRef.current?.focus();
      return;
    }

    if (!cleanFrench) {
      setError("Veuillez saisir la traduction en français.");
      frenchInputRef.current?.focus();
      return;
    }

    setError("");
    setSaving(true);

    const payload = {
      english: cleanEnglish,
      french: cleanFrench,
      category: category.trim() || "Other",
      understanding,
      example_en: exampleEn.trim() || null,
      example_fr: exampleFr.trim() || null,
      notes: notes.trim() || null,
    };

    if (isEdit && understanding === "bad" && word.understanding !== "bad") {
      payload.next_review_at = new Date().toISOString();
      payload.srs_reps = 0;
      payload.srs_interval = 0;
    }

    try {
      const savedWord = isEdit
        ? await updateWord(word.id, payload)
        : await addWord(payload);

      toast.success(isEdit ? "Mot mis à jour" : "Mot ajouté au lexique");
      onSaved?.(savedWord);
      onClose();
    } catch {
      setError(
        "Impossible d'enregistrer ce mot. Vérifiez votre connexion et réessayez."
      );
      setSaving(false);
    }
  };

  const titleId = `${baseId}-title`;
  const englishId = `${baseId}-english`;
  const frenchId = `${baseId}-french`;
  const categoryId = `${baseId}-category`;
  const levelLabelId = `${baseId}-level`;
  const exampleEnId = `${baseId}-example-en`;
  const exampleFrId = `${baseId}-example-fr`;
  const notesId = `${baseId}-notes`;
  const contextPanelId = `${baseId}-context`;

  return (
    <div ref={rootRef} className={styles.root} role="presentation">
      <div
        className={styles.backdrop}
        onClick={handleBackdropClick}
        aria-hidden="true"
      />
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className={styles.handleWrap} aria-hidden="true">
          <span className={styles.handle} />
        </div>

        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {isEdit ? "Modifier le mot" : "Ajouter un mot"}
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={saving}
            aria-label="Fermer la fenêtre"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.body} onFocusCapture={handleBodyFocusCapture}>
            {error && (
              <div className={styles.errorBanner} role="alert">
                <AlertCircle
                  size={17}
                  className={styles.errorIcon}
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor={englishId} className={styles.label}>
                <span>Anglais</span>
                <span className={styles.requiredMark} aria-hidden="true">
                  *
                </span>
              </label>
              <input
                ref={englishInputRef}
                id={englishId}
                type="text"
                className={styles.input}
                value={english}
                onChange={(event) => {
                  setEnglish(event.target.value);
                  if (error) setError("");
                }}
                placeholder="ex. breakthrough, look forward to..."
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                required
                disabled={saving}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor={frenchId} className={styles.label}>
                <span>Français</span>
                <span className={styles.requiredMark} aria-hidden="true">
                  *
                </span>
              </label>
              <input
                ref={frenchInputRef}
                id={frenchId}
                type="text"
                className={styles.input}
                value={french}
                onChange={(event) => {
                  setFrench(event.target.value);
                  if (error) setError("");
                }}
                placeholder="ex. percée, avoir hâte de..."
                autoComplete="off"
                required
                disabled={saving}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor={categoryId} className={styles.label}>
                Catégorie
              </label>
              <div className={styles.selectWrap}>
                <select
                  id={categoryId}
                  className={styles.select}
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  disabled={saving}
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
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

            <div className={styles.field}>
              <span id={levelLabelId} className={styles.label}>
                Niveau de maîtrise
              </span>
              <div
                className={styles.levelGrid}
                role="radiogroup"
                aria-labelledby={levelLabelId}
              >
                {UNDERSTANDING_OPTIONS.map((option) => {
                  const isSelected = understanding === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`${styles.levelPill} ${
                        isSelected ? option.activeClass : ""
                      }`}
                      onClick={() => setUnderstanding(option.value)}
                      disabled={saving}
                    >
                      <span
                        className={`${styles.levelDot} ${option.dotClass}`}
                        aria-hidden="true"
                      />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <section ref={contextRef} className={styles.contextSection}>
              <button
                type="button"
                className={styles.contextToggle}
                aria-expanded={contextOpen}
                aria-controls={contextPanelId}
                onClick={handleToggleContext}
                disabled={saving}
              >
                <span className={styles.contextToggleLeft}>
                  <span>Contexte (optionnel)</span>
                  {filledContextCount > 0 && (
                    <span className={styles.contextBadge}>
                      {filledContextCount}
                    </span>
                  )}
                </span>
                <ChevronDown
                  size={18}
                  className={`${styles.contextChevron} ${
                    contextOpen ? styles.contextChevronOpen : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {contextOpen && (
                <div id={contextPanelId} className={styles.contextFields}>
                  <div className={styles.field}>
                    <label htmlFor={exampleEnId} className={styles.label}>
                      Phrase d&apos;exemple (anglais)
                    </label>
                    <textarea
                      id={exampleEnId}
                      rows={2}
                      className={styles.textarea}
                      value={exampleEn}
                      onChange={(event) => setExampleEn(event.target.value)}
                      placeholder="ex. Scientists made a major breakthrough."
                      autoCorrect="off"
                      disabled={saving}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={exampleFrId} className={styles.label}>
                      Traduction de l&apos;exemple (français)
                    </label>
                    <textarea
                      id={exampleFrId}
                      rows={2}
                      className={styles.textarea}
                      value={exampleFr}
                      onChange={(event) => setExampleFr(event.target.value)}
                      placeholder="ex. Les scientifiques ont fait une percée majeure."
                      disabled={saving}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={notesId} className={styles.label}>
                      Notes
                    </label>
                    <textarea
                      id={notesId}
                      rows={2}
                      className={styles.textarea}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Registre, faux ami, préposition, astuce..."
                      disabled={saving}
                    />
                  </div>
                </div>
              )}
            </section>
          </div>

          <footer className={styles.footer}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={onClose}
              disabled={saving}
            >
              Annuler
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={saving}
            >
              {saving
                ? isEdit
                  ? "Enregistrement..."
                  : "Ajout..."
                : isEdit
                  ? "Enregistrer"
                  : "Ajouter au lexique"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

export default function WordModal({
  open,
  word = null,
  categories,
  onClose,
  onSaved,
  returnFocusRef,
}) {
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef?.current?.focus();
    }
  }, [open, returnFocusRef]);

  if (!open) {
    return null;
  }

  return (
    <WordModalContent
      key={word?.id ?? "new-word"}
      word={word}
      categories={categories}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
