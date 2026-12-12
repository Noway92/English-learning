let cachedVoices = [];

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
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
