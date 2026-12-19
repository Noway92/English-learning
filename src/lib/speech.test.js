import { afterEach, describe, expect, it, vi } from "vitest";
import { speakSequence, stopSpeech, unlockSpeech } from "./speech";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("unlockSpeech", () => {
  it("returns false when speech synthesis is unavailable", () => {
    expect(unlockSpeech()).toBe(false);
  });

  it("cancels and speaks a silent micro-utterance when supported", () => {
    const cancel = vi.fn();
    const speak = vi.fn();
    class MockUtterance {
      constructor(text) {
        this.text = text;
        this.volume = 1;
        this.rate = 1;
      }
    }

    vi.stubGlobal("window", {
      speechSynthesis: { cancel, speak },
      SpeechSynthesisUtterance: MockUtterance,
    });

    expect(unlockSpeech()).toBe(true);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(cancel.mock.invocationCallOrder[0]).toBeLessThan(
      speak.mock.invocationCallOrder[0]
    );

    const utterance = speak.mock.calls[0][0];
    expect(utterance).toBeInstanceOf(MockUtterance);
    expect(utterance.text).toBe(" ");
    expect(utterance.volume).toBe(0);
    expect(utterance.rate).toBe(10);
  });

  it("returns false without throwing if speechSynthesis throws", () => {
    class MockUtterance {
      constructor(text) {
        this.text = text;
      }
    }

    vi.stubGlobal("window", {
      speechSynthesis: {
        cancel: vi.fn(),
        speak: vi.fn(() => {
          throw new Error("blocked");
        }),
      },
      SpeechSynthesisUtterance: MockUtterance,
    });

    expect(unlockSpeech()).toBe(false);
  });
});

describe("speakSequence", () => {
  class MockUtterance {
    constructor(text) {
      this.text = text;
    }
  }

  function stubSpeech() {
    const spoken = [];
    vi.stubGlobal("window", {
      speechSynthesis: {
        cancel: vi.fn(),
        getVoices: () => [],
        speak: (utterance) => spoken.push(utterance),
      },
      SpeechSynthesisUtterance: MockUtterance,
      setTimeout: (callback) => callback(),
    });
    return spoken;
  }

  it("returns false when speech is unavailable or nothing to read", () => {
    expect(speakSequence([{ text: "Hello" }])).toBe(false);
    stubSpeech();
    expect(speakSequence([{ text: "   " }])).toBe(false);
  });

  it("reads segments in order, with a pitch per speaker, then calls onEnd", () => {
    const spoken = stubSpeech();
    const onEnd = vi.fn();

    expect(
      speakSequence(
        [
          { text: "Hello", speaker: "M" },
          { text: "Hi there", speaker: "W" },
        ],
        { onEnd }
      )
    ).toBe(true);

    expect(spoken).toHaveLength(1);
    expect(spoken[0].text).toBe("Hello");
    expect(spoken[0].pitch).toBeLessThan(1);

    spoken[0].onend();
    expect(spoken).toHaveLength(2);
    expect(spoken[1].pitch).toBeGreaterThan(1);
    expect(onEnd).not.toHaveBeenCalled();

    spoken[1].onend();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("stops chaining once stopSpeech is called", () => {
    const spoken = stubSpeech();
    const onEnd = vi.fn();

    speakSequence([{ text: "One" }, { text: "Two" }], { onEnd });
    stopSpeech();
    spoken[0].onend();

    expect(spoken).toHaveLength(1);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("calls onEnd when a segment fails", () => {
    const spoken = stubSpeech();
    const onEnd = vi.fn();

    speakSequence([{ text: "One" }, { text: "Two" }], { onEnd });
    spoken[0].onerror();

    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveLength(1);
  });

  it("ignores the end of a sequence that was replaced by a new one", () => {
    const spoken = stubSpeech();
    const firstEnd = vi.fn();

    speakSequence([{ text: "Old one" }, { text: "Old two" }], { onEnd: firstEnd });
    speakSequence([{ text: "New" }]);
    spoken[0].onend();

    expect(spoken.map((u) => u.text)).toEqual(["Old one", "New"]);
    expect(firstEnd).not.toHaveBeenCalled();
  });

  it("uses two different voices for the two speakers when available", () => {
    const spoken = [];
    const voices = [
      { name: "Microsoft Zira", lang: "en-US" },
      { name: "Microsoft David", lang: "en-US" },
    ];
    vi.stubGlobal("window", {
      speechSynthesis: {
        cancel: vi.fn(),
        getVoices: () => voices,
        speak: (utterance) => spoken.push(utterance),
      },
      SpeechSynthesisUtterance: MockUtterance,
      setTimeout: (callback) => callback(),
    });

    speakSequence([
      { text: "Hello", speaker: "M" },
      { text: "Hi", speaker: "W" },
    ]);
    spoken[0].onend();

    expect(spoken[0].voice.name).toBe("Microsoft David");
    expect(spoken[1].voice.name).toBe("Microsoft Zira");
  });});