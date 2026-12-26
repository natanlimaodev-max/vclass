import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pickVoice, speakWithBrowser, splitSentences } from "@/lib/browserSpeech";

class FakeUtterance {
  lang = "";
  voice: unknown = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(readonly text: string) {}
}

function fakeSynth(langs: string[], onSpeak: (u: FakeUtterance) => void) {
  return {
    speaking: true,
    getVoices: () => langs.map((lang) => ({ lang })),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    cancel: vi.fn(),
    speak: vi.fn(onSpeak),
  };
}

beforeEach(() => {
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("pickVoice", () => {
  it("prefers the exact region, accepts underscores, then any region", () => {
    expect(pickVoice([{ lang: "en-GB" }, { lang: "en-US" }], "en-US")?.lang).toBe("en-US");
    expect(pickVoice([{ lang: "pt-BR" }, { lang: "ja_JP" }], "ja-JP")?.lang).toBe("ja_JP");
    expect(pickVoice([{ lang: "en-GB" }], "en-US")?.lang).toBe("en-GB");
    expect(pickVoice([{ lang: "pt-BR" }], "ja-JP")).toBeUndefined();
  });
});

describe("splitSentences", () => {
  it("splits Japanese and English text and drops blanks", () => {
    expect(splitSentences("はじめまして。お元気ですか？\n\nはい")).toEqual(["はじめまして。", "お元気ですか？", "はい"]);
    expect(splitSentences("Hi! How are you?")).toEqual(["Hi!", "How are you?"]);
    expect(splitSentences("  ")).toEqual([]);
  });
});

describe("speakWithBrowser", () => {
  it("speaks every sentence in the scenario language and closes the mouth", async () => {
    const synth = fakeSynth(["pt-BR", "ja-JP"], (u) => u.onend?.());
    vi.stubGlobal("window", { speechSynthesis: synth });
    const mouth = vi.fn();
    await speakWithBrowser("こんにちは。元気？", "japanese", mouth);
    const spoken = synth.speak.mock.calls.map(([u]) => u);
    expect(spoken.map((u) => u.text)).toEqual(["こんにちは。", "元気？"]);
    expect(spoken.every((u) => u.lang === "ja-JP")).toBe(true);
    expect(mouth).toHaveBeenLastCalledWith(0);
  });

  it("explains when the device has no voice for the language", async () => {
    vi.stubGlobal("window", { speechSynthesis: fakeSynth(["pt-BR"], () => {}) });
    await expect(speakWithBrowser("こんにちは", "japanese")).rejects.toThrow("No japanese voice");
  });

  it("rejects on a real failure but not when interrupted", async () => {
    vi.stubGlobal("window", { speechSynthesis: fakeSynth(["ja-JP"], (u) => u.onerror?.({ error: "not-allowed" })) });
    await expect(speakWithBrowser("はい", "japanese")).rejects.toThrow("not-allowed");
    vi.stubGlobal("window", { speechSynthesis: fakeSynth(["ja-JP"], (u) => u.onerror?.({ error: "interrupted" })) });
    await expect(speakWithBrowser("はい", "japanese")).resolves.toBeUndefined();
  });

  it("does not hang when the browser never reports the end", async () => {
    vi.useFakeTimers();
    const synth = fakeSynth(["ja-JP"], () => {});
    vi.stubGlobal("window", { speechSynthesis: synth });
    const done = speakWithBrowser("はい", "japanese");
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(done).resolves.toBeUndefined();
  });
});
