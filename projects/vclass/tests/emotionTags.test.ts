import { describe, expect, it } from "vitest";
import { emotionAt, emotionCues, stripAudioTags } from "@/lib/emotionTags";

/** One character every tenth of a second. */
const align = (text: string) => {
  const characters = Array.from(text);
  return { characters, character_start_times_seconds: characters.map((_, i) => i / 10) };
};

describe("emotion tags", () => {
  it("finds when each emotion starts", () => {
    expect(emotionCues(align("[happy] Hi! [sad] Bye."))).toEqual([
      { time: 0, emotion: "happy" },
      { time: 1.2, emotion: "sad" },
    ]);
  });

  it("ignores tags that are not a mood and accepts any casing", () => {
    expect(emotionCues(align("[whispers] Hey [Angry] Stop"))).toEqual([{ time: 1.5, emotion: "angry" }]);
  });

  it("keeps the timing right after an emoji", () => {
    expect(emotionCues(align("😀 [sad] Oh"))).toEqual([{ time: 0.2, emotion: "sad" }]);
  });

  it("picks the emotion of the moment", () => {
    const cues = [{ time: 1, emotion: "happy" as const }, { time: 2, emotion: "sad" as const }];
    expect([0, 1, 1.9, 5].map((t) => emotionAt(cues, t))).toEqual(["neutral", "happy", "happy", "sad"]);
  });

  it("hides the tags from the text", () => {
    expect(stripAudioTags("[happy] You did it! [sad] But I missed it.")).toBe("You did it! But I missed it.");
  });
});
