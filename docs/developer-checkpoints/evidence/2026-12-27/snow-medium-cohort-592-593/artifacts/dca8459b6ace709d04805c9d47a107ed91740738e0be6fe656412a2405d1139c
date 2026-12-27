import { waterCell } from '../../block-packs/pack-2/water.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../world-height.mjs';
import { chunkCoord, worldKey } from '../../voxel.mjs';

const STEP_SECONDS = .075;
const feedDirection = Object.freeze({ north: [0,-1], east: [1,0], south: [0,1], west: [-1,0] });

export function openNaturalSpillway(plan, { canDrawSource, isClear }){
  const direction = feedDirection[plan.flow];
  const cells = [plan.feed, ...plan.drop];
  const [x, y, z] = cells[0];
  if (!direction || cells.length < 2 || cells.length > 17 ||
      !plan.drop.every((point, index) =>
        point[0] === x + direction[0] && point[1] === y - index && point[2] === z + direction[1])){
    throw new Error('Natural spillway requires a single verified gravity course');
  }
  const source = waterCell(), falling = waterCell({ level:1, flow:plan.flow, falling:true });
  const indices = new Map(), buckets = new Map();
  cells.forEach(([x,y,z], index) => {
    const key = worldKey(x,y,z);
    indices.set(key,index);
    const bucket = runtimeMeshKey(chunkCoord(x),chunkCoord(z),runtimeSectionForY(y));
    if (!buckets.has(bucket)) buckets.set(bucket,[]);
    buckets.get(bucket).push([key,index]);
  });
  // Reopen the natural equilibrium against the player's current terrain.
  // The world and Pack 2 sidecars continue to own all durable edits.
  let fed = canDrawSource() === true;
  const wet = cells.map(cell => fed = fed && isClear(cell) === true);
  let elapsed = 0;

  function stateAt(index){
    if (!wet[index] || !isClear(cells[index])) return null;
    return index === 0 ? source : falling;
  }

  function advance(seconds){
    if (!Number.isFinite(seconds) || seconds <= 0) return [];
    elapsed += Math.min(seconds,.3);
    if (elapsed < STEP_SECONDS) return [];
    const changed = new Set();
    while (elapsed >= STEP_SECONDS){
      elapsed -= STEP_SECONDS;
      for (let index = cells.length-1; index >= 0; index--){
        // Read the prior upstream cell. Updating downstream first makes
        // both the wet front and drainage move with gravity.
        const supply = index ? wet[index-1] : canDrawSource() === true;
        const next = supply && isClear(cells[index]) === true;
        if (wet[index] === next) continue;
        wet[index] = next;
        changed.add(index);
      }
    }
    return [...changed].map(index=>cells[index]);
  }

  return Object.freeze({
    advance,
    state(x,y,z){ return stateAt(indices.get(worldKey(x,y,z))); },
    entries(cx,cz,section){
      const bucket = buckets.get(runtimeMeshKey(cx,cz,section)) ?? [];
      return bucket.flatMap(([key,index])=>{
        const state = stateAt(index);
        return state ? [[key,state]] : [];
      });
    },
  });
}
