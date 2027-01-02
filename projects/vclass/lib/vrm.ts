import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { VRMExpression, VRMExpressionMorphTargetBind, VRMLoaderPlugin, VRM } from "@pixiv/three-vrm";
import { FACES, FEELINGS, eyesOf, mouthOf } from "./emotions";

interface MeshJson {
  extras?: { targetNames?: string[] };
  primitives: { extras?: { targetNames?: string[] } }[];
}

/**
 * The ready-made expressions move eyes and mouth together, which locks the mouth
 * while talking. VRoid models also carry the separate shapes, so register the
 * upper face and the mouth of each emotion as expressions of their own.
 */
function splitFaces(vrm: VRM, meshes: MeshJson[]) {
  const manager = vrm.expressionManager;
  const bind = manager?.getExpression("aa")?.binds.find((b) => b instanceof VRMExpressionMorphTargetBind);
  if (!manager || !bind) return;
  const names = meshes
    .map((m) => m.extras?.targetNames ?? m.primitives[0]?.extras?.targetNames ?? [])
    .find((list) => list.some((n) => n.endsWith("Fcl_MTH_A")));
  if (!names) return;

  const add = (name: string, shapes: string[]) => {
    const expression = new VRMExpression(name);
    for (const shape of shapes) {
      const index = names.findIndex((n) => n.endsWith(shape));
      if (index >= 0) {
        expression.addBind(new VRMExpressionMorphTargetBind({ primitives: bind.primitives, index, weight: 1 }));
      }
    }
    vrm.scene.add(expression);
    manager.registerExpression(expression);
  };
  for (const feeling of FEELINGS) {
    const { shape } = FACES[feeling];
    // VRoid has no "Fun" eyes of its own: the calm face is brows and mouth only.
    add(eyesOf(feeling), [`Fcl_BRW_${shape}`, `Fcl_EYE_${shape}`]);
    add(mouthOf(feeling), [`Fcl_MTH_${shape}`]);
  }
}

export async function loadVRM(url: string): Promise<VRM> {
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));

  const gltf = await loader.loadAsync(url);
  const vrm: VRM = gltf.userData.vrm;

  splitFaces(vrm, gltf.parser.json.meshes ?? []);
  vrm.scene.rotation.y = Math.PI;

  return vrm;
}
