/**
 * Free text-to-speech built into the browser. Used as a fallback when the
 * speech service fails (no credits, bad key, offline...).
 */
const LANGUAGE_TAGS: Record<string, string> = {
  japanese: "ja-JP",
  english: "en-US",
};

/** Some Android browsers report "ja_JP" instead of "ja-JP". */
const primaryTag = (lang: string) => lang.toLowerCase().split(/[-_]/)[0];

/** Best installed voice for a language tag: exact region first, then any region. */
export function pickVoice<V extends { lang: string }>(voices: V[], tag: string): V | undefined {
  const exact = tag.toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase().replace("_", "-") === exact) ??
    voices.find((v) => primaryTag(v.lang) === primaryTag(tag))
  );
}

/** Split into sentences: Chrome cuts off long utterances after about 15 seconds. */
export function splitSentences(text: string): string[] {
  return (text.match(/[^。！？.!?\n]+[。！？.!?]*/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

/** Voices load asynchronously in Chrome; wait briefly for the first batch. */
function loadVoices(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const voices = synth.getVoices();
  if (voices.length > 0) return Promise.resolve(voices);
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      synth.removeEventListener("voiceschanged", done);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(done, 1000);
    synth.addEventListener("voiceschanged", done);
  });
}

function speakSentence(
  synth: SpeechSynthesis,
  text: string,
  tag: string,
  voice: SpeechSynthesisVoice | undefined
): Promise<void> {
  return new Promise((resolve, reject) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = tag;
    if (voice) utterance.voice = voice;

    // Browsers sometimes never fire "end"; don't leave the conversation stuck.
    const timer = setTimeout(() => {
      synth.cancel();
      resolve();
    }, 5000 + text.length * 400);

    utterance.onend = () => {
      clearTimeout(timer);
      resolve();
    };
    utterance.onerror = (e) => {
      clearTimeout(timer);
      // Interrupted by a newer utterance: not a failure.
      if (e.error === "canceled" || e.error === "interrupted") resolve();
      else reject(new Error(`Browser voice failed (${e.error})`));
    };
    synth.speak(utterance);
  });
}

/**
 * Speak with the browser's voice. The browser doesn't expose the audio, so the
 * mouth movement is simulated instead of following the sound.
 */
export async function speakWithBrowser(
  text: string,
  language: string,
  onMouth?: (value: number) => void
): Promise<void> {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    throw new Error("This browser has no built-in voice");
  }
  const synth = window.speechSynthesis;
  const tag = LANGUAGE_TAGS[language] ?? language;
  const voices = await loadVoices(synth);
  const voice = pickVoice(voices, tag);
  if (voices.length > 0 && !voice) {
    throw new Error(`No ${language} voice is installed on this device`);
  }

  synth.cancel();
  let frame = 0;
  if (onMouth) {
    const animate = (now: number) => {
      onMouth(synth.speaking ? Math.abs(Math.sin(now / 90)) * (0.4 + 0.3 * Math.sin(now / 370)) : 0);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
  }
  try {
    for (const sentence of splitSentences(text)) await speakSentence(synth, sentence, tag, voice);
  } finally {
    if (onMouth) {
      cancelAnimationFrame(frame);
      onMouth(0);
    }
  }
}
