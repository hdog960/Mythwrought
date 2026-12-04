import { prepareCandidateEffects } from '../nonblock/candidate-effects.mjs';
import { BLOCK } from '../voxel.mjs';

const clearIce = 275;

// Original shrine presentation from Frostbound 9546093f7.
export function prepareFrostfireShrineEffects(world, shrine) {
  const { anchor: [x, y, z] } = shrine;
  const layout = ['flame', 'flicker'].map(effect => ({ sceneId: 'scene48:' + effect, anchor: shrine.anchor }));
  const sample = prepareCandidateEffects(layout);
  return state => {
    if (world.get(x, y - 1, z) !== clearIce || world.get(x, y, z) !== BLOCK.AIR || world.get(x, y + 1, z) !== BLOCK.AIR)
      return { instances: 0, vertices: new Float32Array() };
    const result = sample(state);
    for (let i = 0; i < result.vertices.length; i += 9) {
      result.vertices[i + 3] *= .43;
      result.vertices[i + 4] = .67 + result.vertices[i + 4] * .26;
      result.vertices[i + 5] = 1;
    }
    return result;
  };
}
