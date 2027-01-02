export const EMOTIONS = ["neutral", "happy", "angry", "sad", "surprised", "relaxed"] as const;
export type Emotion = (typeof EMOTIONS)[number];
export type Feeling = Exclude<Emotion, "neutral">;

interface Face {
  /** Expression name in three-vrm; VRM 0.x presets are renamed on load (Joy → happy, Sorrow → sad). */
  expression: string;
  /** Ending of the matching VRoid shapes: Fcl_BRW_Joy, Fcl_EYE_Joy, Fcl_MTH_Joy. */
  shape: string;
  /** How much of the emotion's mouth stays while talking; the lip sync takes the rest. */
  talkingMouth: number;
  /** How much of the blink remains, since some emotions already close the eyes. */
  blink: number;
}

export const FACES: Record<Feeling, Face> = {
  happy: { expression: "happy", shape: "Joy", talkingMouth: 0.25, blink: 0 },
  angry: { expression: "angry", shape: "Angry", talkingMouth: 0.5, blink: 0.8 },
  sad: { expression: "sad", shape: "Sorrow", talkingMouth: 0.35, blink: 0.8 },
  // Not a VRM 0.x preset, so it keeps the name it has in the file.
  surprised: { expression: "Surprised", shape: "Surprised", talkingMouth: 0.15, blink: 1 },
  relaxed: { expression: "relaxed", shape: "Fun", talkingMouth: 0.5, blink: 0.7 },
};
export const FEELINGS = Object.keys(FACES) as Feeling[];

/** Names of the split expressions that loadVRM adds to VRoid models. */
export const eyesOf = (feeling: Feeling) => `${feeling}Eyes`;
export const mouthOf = (feeling: Feeling) => `${feeling}Mouth`;

/** The mouth counts as talking until it has been quiet for this long, so word gaps don't flicker. */
const TALK_HOLD_SECONDS = 0.35;

/** Blends between emotions over time, so the face never snaps from one to the other. */
export class EmotionBlender {
  readonly weights: Record<Feeling, number> = { happy: 0, angry: 0, sad: 0, surprised: 0, relaxed: 0 };
  /** 0 = quiet, 1 = talking. */
  talking = 0;
  private quietFor = Infinity;
  private target: Emotion = "neutral";
  private intensity = 1;

  /** `speed` is how fast the face follows: higher is quicker (7 takes about 0.4s). */
  constructor(private speed = 7) {}

  set(emotion: Emotion, intensity = 1) {
    this.target = emotion;
    this.intensity = Math.max(0, Math.min(1, intensity));
  }

  update(deltaTime: number, mouthOpen = 0) {
    const ease = (from: number, goal: number, speed: number) => {
      const next = from + (goal - from) * (1 - Math.exp(-speed * deltaTime));
      return Math.abs(goal - next) < 0.001 ? goal : next;
    };
    for (const key of FEELINGS) {
      this.weights[key] = ease(this.weights[key], key === this.target ? this.intensity : 0, this.speed);
    }
    this.quietFor = mouthOpen > 0.02 ? 0 : this.quietFor + deltaTime;
    this.talking = ease(this.talking, this.quietFor < TALK_HOLD_SECONDS ? 1 : 0, this.speed * 2);
  }

  /** Weight of the emotion's own mouth, which gives way to the lip sync while talking. */
  mouthWeight(feeling: Feeling): number {
    return this.weights[feeling] * (1 - this.talking * (1 - FACES[feeling].talkingMouth));
  }

  /** How much the lip sync can open the mouth on top of the emotion's own. */
  get lipSyncRoom(): number {
    return Math.max(0, 1 - FEELINGS.reduce((sum, key) => sum + this.mouthWeight(key), 0));
  }

  /** How much the eyes can still close in a blink. */
  get blinkRoom(): number {
    return Math.max(0, 1 - FEELINGS.reduce((sum, key) => sum + this.weights[key] * (1 - FACES[key].blink), 0));
  }
}
