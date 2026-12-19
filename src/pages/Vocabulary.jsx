import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import WordModal from "../components/WordModal";
import PackImportCard from "../components/PackImportCard";
import { usePrefs } from "../context/prefsContext";
import { useToast } from "../context/toastContext";
import { mergeCategories } from "../lib/categories";
import { isSpeechSupported, speakEnglish } from "../lib/speech";
import { deleteWord, fetchAllWords } from "../lib/vocabApi";
import styles from "./Vocabulary.module.css";

const UNDERSTANDING_CHIPS = [
  {
    value: "all",
    label: "Tous",
    activeClass: styles.chipActiveAll,
    dotClass: "",
  },
  {
    value: "bad",
    label: "À apprendre",
    activeClass: styles.chipActiveBad,
    dotClass: styles.dotBad,
  },
  {
    value: "medium",
    label: "Moyen",
    activeClass: styles.chipActiveMedium,
    dotClass: styles.dotMedium,
  },
  {
    value: "good",
    label: "Bien",
    activeClass: styles.chipActiveGood,
    dotClass: styles.dotGood,
  },
  {
    value: "perfect",
    label: "Maîtrisés",
    activeClass: styles.chipActivePerfect,
    dotClass: styles.dotPerfect,
  },
];

const UNDERSTANDING_META = {
  bad: { label: "À apprendre", badgeClass: styles.badgeBad },
  medium: { label: "Moyen", badgeClass: styles.badgeMedium },
  good: { label: "Bien", badgeClass: styles.badgeGood },
  perfect: { label: "Maîtrisé", badgeClass: styles.badgePerfect },
};

const REVIEW_PRIORITY = {
  bad: 0,
  medium: 1,
  good: 2,
  perfect: 3,
};

function normalizeUnderstandingKey(value) {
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

function parseTimestamp(value, fallback) {
  if (!value) return fallback;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function pluralizeWord(count) {
  return count > 1 ? "mots" : "mot";
}

function ConfirmDeleteDialog({ word, deleting, onCancel, onConfirm }) {
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    if (!word) return undefined;

    cancelButtonRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [word]);

  useEffect(() => {
    if (!word) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !deleting) {
        event.preventDefault();
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [word, deleting, onCancel]);

  if (!word) return null;

  return (
    <div className={styles.confirmRoot} role="presentation">
      <div
        className={styles.confirmBackdrop}
        onClick={() => {
          if (!deleting) onCancel();
        }}
        aria-hidden="true"
      />
      <div
        className={styles.confirmDialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        aria-describedby="confirm-delete-desc"
      >
        <div className={styles.confirmHeader}>
          <span className={styles.confirmIconWrap} aria-hidden="true">
            <Trash2 size={20} />
          </span>
          <div className={styles.confirmHeading}>
            <h2 id="confirm-delete-title" className={styles.confirmTitle}>
              Supprimer ce mot ?
            </h2>
            <p id="confirm-delete-desc" className={styles.confirmDescription}>
              <span className={styles.confirmWordName}>
                « {word.english} »
              </span>{" "}
              sera retiré définitivement de votre lexique.
            </p>
          </div>
        </div>

        <div className={styles.confirmActions}>
          <button
            ref={cancelButtonRef}
            type="button"
            className={styles.confirmCancelButton}
            onClick={onCancel}
            disabled={deleting}
          >
            Annuler
          </button>
          <button
            type="button"
            className={styles.confirmDeleteButton}
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? "Suppression..." : "Supprimer"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Vocabulary() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { prefs } = usePrefs();
  const toast = useToast();

  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUnderstanding, setSelectedUnderstanding] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sortBy, setSortBy] = useState("recent");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState(null);
  const [wordToDelete, setWordToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const addButtonRef = useRef(null);
  const returnFocusRef = useRef(null);

  const loadWords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAllWords();
      setWords(data);
    } catch {
      setError("Impossible de charger votre lexique.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWords();
  }, [loadWords]);

  useEffect(() => {
    if (searchParams.get("add") === "1") {
      setEditingWord(null);
      returnFocusRef.current = addButtonRef.current;
      setModalOpen(true);

      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("add");
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const categories = useMemo(() => mergeCategories(words), [words]);

  const countsByUnderstanding = useMemo(() => {
    const counts = {
      all: words.length,
      bad: 0,
      medium: 0,
      good: 0,
      perfect: 0,
    };

    for (const word of words) {
      const key = normalizeUnderstandingKey(word.understanding);
      counts[key] += 1;
    }

    return counts;
  }, [words]);

  const filteredWords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = words.filter((word) => {
      if (selectedUnderstanding !== "all") {
        const key = normalizeUnderstandingKey(word.understanding);
        if (key !== selectedUnderstanding) return false;
      }

      if (selectedCategory) {
        const wordCategory =
          typeof word.category === "string" && word.category.trim()
            ? word.category.trim()
            : "Other";
        if (wordCategory !== selectedCategory) return false;
      }

      if (!query) return true;

      const en = typeof word.english === "string" ? word.english.toLowerCase() : "";
      const fr = typeof word.french === "string" ? word.french.toLowerCase() : "";
      const ex =
        typeof word.example_en === "string" ? word.example_en.toLowerCase() : "";

      return en.includes(query) || fr.includes(query) || ex.includes(query);
    });

    if (sortBy === "alpha") {
      return [...matched].sort((a, b) =>
        (a.english ?? "").localeCompare(b.english ?? "", "en", {
          sensitivity: "base",
        })
      );
    }

    if (sortBy === "review") {
      return [...matched].sort((a, b) => {
        const prioA = REVIEW_PRIORITY[normalizeUnderstandingKey(a.understanding)];
        const prioB = REVIEW_PRIORITY[normalizeUnderstandingKey(b.understanding)];
        if (prioA !== prioB) return prioA - prioB;

        const nextA = parseTimestamp(a.next_review_at, 0);
        const nextB = parseTimestamp(b.next_review_at, 0);
        if (nextA !== nextB) return nextA - nextB;

        const createdA = parseTimestamp(a.created_at, 0);
        const createdB = parseTimestamp(b.created_at, 0);
        return createdB - createdA;
      });
    }

    return matched;
  }, [words, searchQuery, selectedUnderstanding, selectedCategory, sortBy]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      selectedUnderstanding !== "all" ||
      selectedCategory !== ""
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedUnderstanding("all");
    setSelectedCategory("");
  }, []);

  const handleOpenAdd = useCallback(() => {
    setEditingWord(null);
    returnFocusRef.current = addButtonRef.current;
    setModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((word, triggerElement) => {
    setEditingWord(word);
    returnFocusRef.current = triggerElement ?? null;
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setEditingWord(null);
  }, []);

  const handleWordSaved = useCallback((savedWord) => {
    if (!savedWord) return;
    setWords((prev) => {
      const exists = prev.some((item) => item.id === savedWord.id);
      if (exists) {
        return prev.map((item) =>
          item.id === savedWord.id ? savedWord : item
        );
      }
      return [savedWord, ...prev];
    });
  }, []);

  const handleSpeak = useCallback(
    (text) => {
      const started = speakEnglish(text, {
        accent: prefs.accent,
        rate: prefs.speechRate,
      });
      if (!started && !isSpeechSupported()) {
        toast.info("La lecture audio n'est pas disponible sur ce navigateur.");
      }
    },
    [prefs.accent, prefs.speechRate, toast]
  );

  const handleRequestDelete = useCallback((word) => {
    setWordToDelete(word);
  }, []);

  const handleCancelDelete = useCallback(() => {
    if (!deleting) {
      setWordToDelete(null);
    }
  }, [deleting]);

  const handleConfirmDelete = useCallback(async () => {
    if (!wordToDelete || deleting) return;
    setDeleting(true);
    const targetId = wordToDelete.id;
    try {
      await deleteWord(targetId);
      setWords((prev) => prev.filter((item) => item.id !== targetId));
      setWordToDelete(null);
      toast.success("Mot supprimé");
    } catch {
      toast.error("Impossible de supprimer ce mot. Réessayez.");
    } finally {
      setDeleting(false);
    }
  }, [wordToDelete, deleting, toast]);

  const counterText = loading
    ? "Chargement..."
    : hasActiveFilters
      ? `${filteredWords.length} sur ${words.length} ${pluralizeWord(words.length)}`
      : `${words.length} ${pluralizeWord(words.length)}`;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerTitleGroup}>
          <h1 className={styles.title}>Lexique</h1>
          <p className={styles.subtitle}>{counterText}</p>
        </div>

        <button
          ref={addButtonRef}
          type="button"
          className={styles.addButton}
          onClick={handleOpenAdd}
        >
          <Plus size={18} aria-hidden="true" />
          <span>Ajouter</span>
        </button>
      </header>

      {!loading && !error && (
        <PackImportCard
          words={words}
          onImported={(saved) => setWords((prev) => [...saved, ...prev])}
        />
      )}

      {!error && (
        <section className={styles.toolbar} aria-label="Recherche et filtres">
          <div className={styles.controlsRow}>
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
                placeholder="Rechercher un mot, une traduction ou un exemple..."
                aria-label="Rechercher dans le lexique"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearSearchButton}
                  onClick={() => setSearchQuery("")}
                  aria-label="Effacer la recherche"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className={styles.selectsGrid}>
              <div className={`${styles.selectWrap} ${styles.selectWrapCategory}`}>
                <select
                  className={styles.selectControl}
                  aria-label="Filtrer par catégorie"
                  value={selectedCategory}
                  onChange={(event) => setSelectedCategory(event.target.value)}
                >
                  <option value="">Toutes catégories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className={styles.selectChevron}
                  aria-hidden="true"
                />
              </div>

              <div className={`${styles.selectWrap} ${styles.selectWrapSort}`}>
                <select
                  className={styles.selectControl}
                  aria-label="Trier les mots"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="recent">Récents</option>
                  <option value="alpha">A → Z</option>
                  <option value="review">À revoir d&apos;abord</option>
                </select>
                <ChevronDown
                  size={16}
                  className={styles.selectChevron}
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <div
            className={styles.chipsScroller}
            role="group"
            aria-label="Filtrer par niveau de maîtrise"
          >
            {UNDERSTANDING_CHIPS.map((chip) => {
              const isSelected = selectedUnderstanding === chip.value;
              const count = countsByUnderstanding[chip.value] ?? 0;
              return (
                <button
                  key={chip.value}
                  type="button"
                  aria-pressed={isSelected}
                  className={`${styles.chip} ${
                    isSelected ? chip.activeClass : ""
                  }`}
                  onClick={() => setSelectedUnderstanding(chip.value)}
                >
                  {chip.dotClass && (
                    <span
                      className={`${styles.chipDot} ${chip.dotClass}`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{chip.label}</span>
                  <span className={styles.chipCount}>{count}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {loading ? (
        <div
          className={styles.skeletonList}
          aria-busy="true"
          aria-label="Chargement du lexique"
        >
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className={styles.skeletonCard} />
          ))}
        </div>
      ) : error ? (
        <section className={styles.stateCard} role="alert">
          <div className={`${styles.stateIconWrap} ${styles.stateIconDanger}`}>
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <h2 className={styles.stateTitle}>Chargement interrompu</h2>
          <p className={styles.stateText}>{error}</p>
          <button
            type="button"
            className={styles.stateButton}
            onClick={loadWords}
          >
            <RefreshCw size={17} aria-hidden="true" />
            <span>Réessayer</span>
          </button>
        </section>
      ) : words.length === 0 ? (
        <section className={styles.stateCard}>
          <div className={styles.stateIconWrap}>
            <BookOpen size={24} aria-hidden="true" />
          </div>
          <h2 className={styles.stateTitle}>Votre lexique est vide</h2>
          <p className={styles.stateText}>
            Enregistrez votre premier mot ou expression pour démarrer vos
            révisions espacées.
          </p>
          <button
            type="button"
            className={styles.stateButton}
            onClick={handleOpenAdd}
          >
            <Plus size={18} aria-hidden="true" />
            <span>Ajouter un premier mot</span>
          </button>
        </section>
      ) : filteredWords.length === 0 ? (
        <section className={styles.stateCard}>
          <div className={styles.stateIconWrap}>
            <Search size={24} aria-hidden="true" />
          </div>
          <h2 className={styles.stateTitle}>Aucun résultat</h2>
          <p className={styles.stateText}>
            Aucun mot ne correspond à votre recherche ou aux filtres sélectionnés.
          </p>
          <button
            type="button"
            className={`${styles.stateButton} ${styles.stateButtonSecondary}`}
            onClick={handleResetFilters}
          >
            <span>Réinitialiser les filtres</span>
          </button>
        </section>
      ) : (
        <div className={styles.listContainer}>
          <div className={styles.tableHeader} aria-hidden="true">
            <span className={styles.tableColEnglish}>Anglais</span>
            <span>Français</span>
            <span>Catégorie</span>
            <span>Maîtrise</span>
            <span className={styles.tableColActions}>Actions</span>
          </div>

          <ul className={styles.wordList}>
            {filteredWords.map((word) => {
              const levelKey = normalizeUnderstandingKey(word.understanding);
              const levelMeta = UNDERSTANDING_META[levelKey];
              const categoryLabel =
                typeof word.category === "string" && word.category.trim()
                  ? word.category.trim()
                  : "Other";
              const hasExampleEn =
                typeof word.example_en === "string" &&
                word.example_en.trim().length > 0;
              const hasExampleFr =
                typeof word.example_fr === "string" &&
                word.example_fr.trim().length > 0;

              return (
                <li key={word.id} className={styles.wordCard}>
                  <span className={styles.englishText}>{word.english}</span>

                  <button
                    type="button"
                    className={styles.audioButton}
                    onClick={() => handleSpeak(word.english)}
                    aria-label={`Écouter ${word.english}`}
                    title="Écouter la prononciation"
                  >
                    <Volume2 size={19} aria-hidden="true" />
                  </button>

                  <span className={styles.frenchText}>{word.french}</span>

                  {hasExampleEn && (
                    <div className={styles.exampleBlock}>
                      <span className={styles.exampleEn}>
                        {word.example_en.trim()}
                      </span>
                      {hasExampleFr && (
                        <span className={styles.exampleFr}>
                          {word.example_fr.trim()}
                        </span>
                      )}
                    </div>
                  )}

                  <div className={styles.metaGroup}>
                    <div className={styles.understandingCell}>
                      <span
                        className={`${styles.badge} ${levelMeta.badgeClass}`}
                      >
                        {levelMeta.label}
                      </span>
                    </div>
                    <div className={styles.categoryCell}>
                      <span
                        className={styles.categoryTag}
                        title={categoryLabel}
                      >
                        {categoryLabel}
                      </span>
                    </div>
                  </div>

                  <div className={styles.actionsGroup}>
                    <button
                      type="button"
                      className={styles.iconAction}
                      onClick={(event) =>
                        handleOpenEdit(word, event.currentTarget)
                      }
                      aria-label={`Modifier ${word.english}`}
                      title="Modifier"
                    >
                      <Pencil size={17} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={`${styles.iconAction} ${styles.iconActionDanger}`}
                      onClick={() => handleRequestDelete(word)}
                      aria-label={`Supprimer ${word.english}`}
                      title="Supprimer"
                    >
                      <Trash2 size={17} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <WordModal
        open={modalOpen}
        word={editingWord}
        categories={categories}
        onClose={handleCloseModal}
        onSaved={handleWordSaved}
        returnFocusRef={returnFocusRef}
      />

      <ConfirmDeleteDialog
        word={wordToDelete}
        deleting={deleting}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
