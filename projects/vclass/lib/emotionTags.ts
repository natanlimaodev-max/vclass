import type { Emotion } from "./emotions";

/**
 * ElevenLabs audio tags ("[happy] You did it!") and the face each one gets.
 * The same tag drives the voice and the face, so they can't disagree.
 */
const TAG_EMOTION: Record<string, Emotion> = {
  neutral: "neutral", calm: "relaxed", relaxed: "relaxed", thoughtful: "relaxed", warmly: "relaxed",
  happy: "happy", excited: "happy", laughs: "happy", cheerfully: "happy",
  angry: "angry", annoyed: "angry", frustrated: "angry",
  sad: "sad", crying: "sad", disappointed: "sad", sighs: "sad",
  surprised: "surprised", shocked: "surprised", gasps: "surprised",
};

export interface Alignment {
  characters: string[];
  character_start_times_seconds: number[];
}

export interface EmotionCue {
  /** Seconds from the start of the audio. */
  time: number;
  emotion: Emotion;
}

// Only Latin letters: furigana readings such as 今日 [きょう] use brackets too.
const TAG = /\[([a-z ]+)\]/gi;

/** The text as it should be shown: without the audio tags, keeping the furigana. */
export const stripAudioTags = (text: string): string =>
  text.replace(/[ \t]*\[[a-z ]+\][ \t]*/gi, " ").trim();

/** The text as it should be spoken: without the furigana readings, keeping the audio tags. */
export const stripReadings = (text: string): string =>
  text.replace(/\s*\[(?![a-z ]+\])[^\]]+\]/gi, "");

/** The first emotion of a text, for voices that can't tell when each one starts. */
export function firstEmotion(text: string): Emotion {
  for (const match of text.matchAll(TAG)) {
    const emotion = TAG_EMOTION[match[1].trim().toLowerCase()];
    if (emotion) return emotion;
  }
  return "neutral";
}

/** When each emotion starts in the audio, from the character timings ElevenLabs returns. */
export function emotionCues({ characters, character_start_times_seconds: times }: Alignment): EmotionCue[] {
  // An entry may hold more than one UTF-16 unit, so map string positions back to entries.
  const entryAt = characters.flatMap((c, i) => Array<number>(c.length).fill(i));
  const cues: EmotionCue[] = [];
  for (const match of characters.join("").matchAll(TAG)) {
    const emotion = TAG_EMOTION[match[1].trim().toLowerCase()];
    // Tags that say nothing about the mood, such as [whispers], keep the current face.
    if (emotion) cues.push({ time: times[entryAt[match.index]] ?? 0, emotion });
  }
  return cues;
}

/** The emotion being spoken at a given moment. */
export function emotionAt(cues: EmotionCue[], time: number): Emotion {
  let current: Emotion = "neutral";
  for (const cue of cues) {
    if (cue.time > time) break;
    current = cue.emotion;
  }
  return current;
}
