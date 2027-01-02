import type { VRM } from "@pixiv/three-vrm";
import { VRMHumanBoneName } from "@pixiv/three-vrm";
import { EmotionBlender, FACES, FEELINGS, eyesOf, mouthOf, type Emotion } from "./emotions";

const BLINK_SECONDS = 0.12;

export class AvatarController {
  private vrm: VRM;
  private emotions = new EmotionBlender();
  private mouth = 0;
  private blinkTimer = 0;
  private nextBlink = this.randomBlinkInterval();

  constructor(vrm: VRM) {
    this.vrm = vrm;
    this.applyRestPose();
  }

  private applyRestPose() {
    const set = (name: VRMHumanBoneName, rot: { x?: number; y?: number; z?: number }) => {
      const bone = this.vrm.humanoid?.getNormalizedBoneNode(name);
      if (!bone) return;
      if (rot.x !== undefined) bone.rotation.x = rot.x;
      if (rot.y !== undefined) bone.rotation.y = rot.y;
      if (rot.z !== undefined) bone.rotation.z = rot.z;
    };
    set(VRMHumanBoneName.LeftUpperArm,  { z:  1.2 });
    set(VRMHumanBoneName.RightUpperArm, { z: -1.2 });
    set(VRMHumanBoneName.LeftLowerArm,  { z:  0.2 });
    set(VRMHumanBoneName.RightLowerArm, { z: -0.2 });
  }

  setMouth(value: number) {
    this.mouth = Math.max(0, Math.min(1, value));
  }

  /** Change the facial expression; the face eases into it over the next frames. */
  setEmotion(emotion: Emotion, intensity = 1) {
    this.emotions.set(emotion, intensity);
  }

  update(deltaTime: number) {
    this.blinkTimer += deltaTime;
    if (this.blinkTimer >= this.nextBlink + BLINK_SECONDS) {
      this.blinkTimer = 0;
      this.nextBlink = this.randomBlinkInterval();
    }
    const blinking = this.blinkTimer >= this.nextBlink;

    this.emotions.update(deltaTime, this.mouth);
    const mgr = this.vrm.expressionManager;
    if (mgr) {
      for (const feeling of FEELINGS) {
        if (mgr.getExpression(eyesOf(feeling))) {
          mgr.setValue(eyesOf(feeling), this.emotions.weights[feeling]);
          mgr.setValue(mouthOf(feeling), this.emotions.mouthWeight(feeling));
        } else {
          // Model without separate shapes: the whole face has to give way to the lip sync.
          mgr.setValue(FACES[feeling].expression, this.emotions.mouthWeight(feeling));
        }
      }
      mgr.setValue("aa", this.mouth * this.emotions.lipSyncRoom);
      mgr.setValue("blink", blinking ? this.emotions.blinkRoom : 0);
    }
    this.vrm.update(deltaTime);
  }

  private randomBlinkInterval() {
    return 2 + Math.random() * 4;
  }
}
