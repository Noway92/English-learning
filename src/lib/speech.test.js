import { afterEach, describe, expect, it, vi } from "vitest";
import { unlockSpeech } from "./speech";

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
