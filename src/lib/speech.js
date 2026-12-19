let cachedVoices = [];
let sequenceToken = 0;
// Référence gardée pour éviter que le navigateur ne supprime l'énoncé (et son onend) avant la fin de la lecture.
const activeUtterances = new Set();

export function isSpeechSupported() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

function refreshVoices() {
  if (!isSpeechSupported()) {
    cachedVoices = [];
    return cachedVoices;
  }
  const voices = window.speechSynthesis.getVoices();
  if (Array.isArray(voices) && voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

export function initVoices() {
  if (!isSpeechSupported()) {
    return () => {};
  }

  refreshVoices();

  const handleVoicesChanged = () => {
    refreshVoices();
  };

  if (typeof window.speechSynthesis.addEventListener === "function") {
    window.speechSynthesis.addEventListener("voiceschanged", handleVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener(
        "voiceschanged",
        handleVoicesChanged
      );
    };
  }

  window.speechSynthesis.onvoiceschanged = handleVoicesChanged;
  return () => {
    if (window.speechSynthesis.onvoiceschanged === handleVoicesChanged) {
      window.speechSynthesis.onvoiceschanged = null;
    }
  };
}

function pickVoice(voices, accent) {
  if (!Array.isArray(voices) || voices.length === 0) {
    return null;
  }

  const target = accent.toLowerCase();
  const normalizedMatches = (voice, expected) =>
    typeof voice.lang === "string" &&
    voice.lang.replace("_", "-").toLowerCase() === expected;

  const exact = voices.find((v) => normalizedMatches(v, target));
  if (exact) return exact;

  const prefix = voices.find(
    (v) =>
      typeof v.lang === "string" &&
      v.lang.replace("_", "-").toLowerCase().startsWith(target)
  );
  if (prefix) return prefix;

  const anyEnglish = voices.find(
    (v) =>
      typeof v.lang === "string" &&
      v.lang.replace("_", "-").toLowerCase().startsWith("en")
  );
  return anyEnglish || null;
}

export function speakEnglish(text, { accent = "en-US", rate = 1 } = {}) {
  if (!isSpeechSupported()) {
    return false;
  }

  const cleaned = typeof text === "string" ? text.trim() : "";
  if (!cleaned) {
    return false;
  }

  const safeAccent = accent === "en-GB" ? "en-GB" : "en-US";
  const safeRate = Number.isFinite(rate) ? Math.min(2, Math.max(0.5, rate)) : 1;

  // Synchronous cancel + speak inside user gesture for iOS Safari compatibility
  sequenceToken += 1;
  window.speechSynthesis.cancel();

  const utterance = new window.SpeechSynthesisUtterance(cleaned);
  utterance.lang = safeAccent;
  utterance.rate = safeRate;

  const voices = cachedVoices.length > 0 ? cachedVoices : refreshVoices();
  const voice = pickVoice(voices, safeAccent);
  if (voice) {
    utterance.voice = voice;
  }

  window.speechSynthesis.speak(utterance);
  return true;
}

const SPEAKER_PITCH = { M: 0.8, W: 1.25 };
const MALE_VOICE = /\b(male|david|mark|george|daniel|james|alex|fred|aaron|arthur|guy|ryan|thomas)\b/i;
const FEMALE_VOICE = /\b(female|zira|samantha|susan|karen|serena|moira|victoria|hazel|jenny|aria|emma|libby|sonia|catherine)\b/i;

// Deux voix différentes quand le système en propose plusieurs (la hauteur seule est ignorée par certaines voix).
function pickSpeakerVoices(voices, accent) {
  const base = pickVoice(voices, accent);
  const english = (Array.isArray(voices) ? voices : []).filter(
    (v) =>
      typeof v.lang === "string" &&
      v.lang.replace("_", "-").toLowerCase().startsWith(accent.toLowerCase())
  );
  const male = english.find((v) => MALE_VOICE.test(v.name ?? ""));
  const female = english.find((v) => FEMALE_VOICE.test(v.name ?? ""));
  const other = (excluded) => english.find((v) => v !== excluded) ?? null;

  return {
    M: male ?? (female ? other(female) : null) ?? base,
    W: female ?? (male ? other(male) : null) ?? base,
    default: base,
  };
}

/**
 * Lit une suite de segments { text, speaker? } l'un après l'autre (listening TOEIC).
 * speaker "M" = voix plus grave, "W" = voix plus aiguë (même voix système, hauteur différente).
 * Renvoie false si la synthèse vocale est indisponible ou s'il n'y a rien à lire.
 * Tout nouvel appel (ou stopSpeech / speakEnglish) interrompt la lecture en cours.
 */
export function speakSequence(
  segments,
  { accent = "en-US", rate = 1, gapMs = 450, onEnd } = {}
) {
  if (!isSpeechSupported() || !Array.isArray(segments)) {
    return false;
  }

  const queue = segments
    .map((segment) => ({
      text: typeof segment?.text === "string" ? segment.text.trim() : "",
      speaker: segment?.speaker ?? null,
    }))
    .filter((segment) => segment.text);
  if (queue.length === 0) {
    return false;
  }

  const safeAccent = accent === "en-GB" ? "en-GB" : "en-US";
  const safeRate = Number.isFinite(rate) ? Math.min(2, Math.max(0.5, rate)) : 1;
  const voices = cachedVoices.length > 0 ? cachedVoices : refreshVoices();
  const speakerVoices = pickSpeakerVoices(voices, safeAccent);

  sequenceToken += 1;
  const token = sequenceToken;
  window.speechSynthesis.cancel();

  let index = 0;
  const playNext = () => {
    if (token !== sequenceToken) return;
    if (index >= queue.length) {
      onEnd?.();
      return;
    }

    const { text, speaker } = queue[index];
    index += 1;

    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = safeAccent;
    utterance.rate = safeRate;
    utterance.pitch = SPEAKER_PITCH[speaker] ?? 1;
    const voice = speakerVoices[speaker] ?? speakerVoices.default;
    if (voice) utterance.voice = voice;

    activeUtterances.add(utterance);
    utterance.onend = () => {
      activeUtterances.delete(utterance);
      if (token === sequenceToken) window.setTimeout(playNext, gapMs);
    };
    utterance.onerror = () => {
      activeUtterances.delete(utterance);
      if (token === sequenceToken) onEnd?.();
    };
    window.speechSynthesis.speak(utterance);
  };

  playNext();
  return true;
}

export function unlockSpeech() {
  if (!isSpeechSupported()) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(" ");
    utterance.volume = 0;
    utterance.rate = 10;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeech() {
  sequenceToken += 1;
  activeUtterances.clear();
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
