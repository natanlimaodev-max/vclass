import type { AvatarController } from "./AvatarController";
import type { Emotion } from "./emotions";
import { emotionAt, emotionCues, firstEmotion, type Alignment, type EmotionCue } from "./emotionTags";
import { playWithLipSync } from "./lipSync";

export interface ExpressiveSpeech {
  audio: Blob;
  cues: EmotionCue[];
}

/** Generate speech for a text with audio tags, along with when each emotion starts. */
export async function fetchExpressiveSpeech(text: string): Promise<ExpressiveSpeech> {
  const res = await fetch("/api/tts/expressive", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "Could not generate audio");
  const { audioBase64, alignment } = data as { audioBase64: string; alignment: Alignment | null };
  const bytes = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0));
  return {
    audio: new Blob([bytes], { type: "audio/mpeg" }),
    cues: alignment ? emotionCues(alignment) : [],
  };
}

/**
 * Speech for the conversation. If the expressive voice fails, use the plain one:
 * it has no timings, so the face keeps the first emotion for the whole line.
 */
export async function fetchConversationSpeech(text: string): Promise<ExpressiveSpeech> {
  try {
    return await fetchExpressiveSpeech(text);
  } catch (err) {
    console.warn("Expressive voice failed, using the plain voice:", err);
  }
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? "Could not generate audio");
  }
  return { audio: await res.blob(), cues: [{ time: 0, emotion: firstEmotion(text) }] };
}

/** Play the speech while the avatar moves its mouth and changes its face along with it. */
export async function playExpressiveSpeech(
  { audio, cues }: ExpressiveSpeech,
  controller: AvatarController,
  onEmotion?: (emotion: Emotion) => void
): Promise<void> {
  let current: Emotion | null = null;
  const show = (emotion: Emotion) => {
    if (emotion === current) return;
    current = emotion;
    controller.setEmotion(emotion);
    onEmotion?.(emotion);
  };
  try {
    await playWithLipSync(
      audio,
      (v) => controller.setMouth(v),
      (time) => show(emotionAt(cues, time))
    );
  } finally {
    show("neutral");
  }
}
