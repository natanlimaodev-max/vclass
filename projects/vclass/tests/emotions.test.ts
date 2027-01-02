import { describe, expect, it } from "vitest";
import { EmotionBlender } from "@/lib/emotions";

const run = (blender: EmotionBlender, seconds: number, mouthOpen = 0) => {
  for (let t = 0; t < seconds; t += 1 / 60) blender.update(1 / 60, mouthOpen);
};

describe("EmotionBlender", () => {
  it("eases into an emotion instead of snapping", () => {
    const blender = new EmotionBlender();
    blender.set("happy");
    blender.update(1 / 60);
    expect(blender.weights.happy).toBeGreaterThan(0);
    expect(blender.weights.happy).toBeLessThan(0.3);
    run(blender, 2);
    expect(blender.weights.happy).toBe(1);
  });

  it("leaves the previous emotion when another one comes", () => {
    const blender = new EmotionBlender();
    blender.set("angry");
    run(blender, 2);
    blender.set("sad", 0.5);
    run(blender, 2);
    expect(blender.weights.angry).toBe(0);
    expect(blender.weights.sad).toBe(0.5);
  });

  it("hands the mouth over to the lip sync while talking, and takes it back after", () => {
    const blender = new EmotionBlender();
    blender.set("happy");
    run(blender, 2);
    expect(blender.mouthWeight("happy")).toBe(1);
    run(blender, 2, 0.8);
    expect(blender.mouthWeight("happy")).toBe(0.25);
    expect(blender.lipSyncRoom).toBe(0.75);
    expect(blender.weights.happy).toBe(1);
    run(blender, 2);
    expect(blender.mouthWeight("happy")).toBe(1);
  });

  it("does not take the mouth back in the short gap between words", () => {
    const blender = new EmotionBlender();
    blender.set("happy");
    run(blender, 2, 0.8);
    run(blender, 0.2);
    expect(blender.talking).toBe(1);
  });

  it("does not blink over closed eyes, and blinks again when neutral", () => {
    const blender = new EmotionBlender();
    blender.set("happy");
    run(blender, 2);
    expect(blender.blinkRoom).toBe(0);
    blender.set("neutral");
    run(blender, 2);
    expect(blender.blinkRoom).toBe(1);
    expect(blender.lipSyncRoom).toBe(1);
  });
});
