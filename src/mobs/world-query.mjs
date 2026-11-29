import { BLOCK, chunkCoord } from '../voxel.mjs';
import { sectionForY } from '../depth.mjs';
import { biome130Block, isBiome130BlockId } from '../biome130-registry.mjs';
import { isPack2LiveId, pack2ShapeOf } from '../pack2-integration.mjs';
import { WATER_CANDIDATE_ID, waterVolumeContains } from '../block-packs/pack-2/water.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';

const EPSILON = 1e-5;
const EMPTY = Object.freeze({ boxes: [] });
const BLOCKED = Object.freeze({ biome: null, light: null, hazard: true, dayPhase: null, objects: [] });

export function validPoint(point) {
  return Array.isArray(point) && point.length === 3 &&
    point.every(value => Number.isFinite(value) && Math.abs(value) < 2 ** 26);
}

function validBody(body) {
  return body && body.radius >= .08 && body.radius <= 1.25 &&
    body.height >= .12 && body.height <= (body.dungeon===true ? 4.2 : 3.5);
}

function overlaps(body, cell, box) {
  return cell.every((value, axis) =>
    body[axis + 3] > value + box[axis] + EPSILON &&
    body[axis] < value + box[axis + 3] - EPSILON);
}

export function createWorldQuery(world, {
  resident, revision = () => 0, observe = () => BLOCKED, overlayRayHit, physical
} = {}) {
  if (typeof world?.get !== 'function' || typeof resident !== 'function' ||
      typeof revision !== 'function' || typeof observe !== 'function')
    throw new TypeError('World queries require a voxel reader and explicit residency');

  if(physical!==undefined&&(!physical||typeof physical.sectionAt!=='function'||
      typeof physical.inspectVolume!=='function'||typeof physical.extraOverlayBlocked!=='function'))
    throw new TypeError('Invalid opt-in physical query authority');
  function cellResident(x, y, z) {
    const section = physical===undefined?sectionForY(y):physical.sectionAt(y);
    return section !== null && resident(chunkCoord(x), chunkCoord(z), section) === true;
  }

  function shapeAt(x, y, z) {
    if (!cellResident(x, y, z)) return null;
    const id = world.get(x, y, z);
    if (id === BLOCK.AIR) return EMPTY;
    if (id === WATER_CANDIDATE_ID) return world.getPack2State?.(x,y,z) ? EMPTY : null;
    if (isPack2LiveId(id)) {
      const state = world.getPack2State?.(x, y, z);
      return state ? pack2ShapeOf(id, state) : null;
    }
    if (isBiome130BlockId(id)) {
      const shape = biome130Block(id, world.rotationAt?.(x, y, z) ?? 0);
      return shape.solid ? shape : EMPTY;
    }
    const mountain=world.mobMountainShape?.(id);
    if(mountain)return mountain.solid?mountain:EMPTY;
    return Number.isInteger(id) && id >= BLOCK.GRASS && id <= BLOCK.DEEPSTONE ? FULL_CUBE : null;
  }

  // Share the original collision reader, including actual shaped blocks.
  function expandedOverlayBlocked(bounds){
    let blocked=false;
    const pack3=world.pack3Runtime;
    if(pack3){
      const size=pack3.size?.();
      if(!Number.isSafeInteger(size)||size<0)return undefined;
      if(size>0){const fits=pack3.playerFits?.(bounds)?.fits;
        if(typeof fits!=='boolean')return undefined;blocked=blocked||!fits;}
    }
    if(world.manual14Layer&&typeof world.manual14Collision!=='function')return undefined;
    if(world.pack5Layer&&typeof world.pack5Collision!=='function')return undefined;
    for(const key of ['manual14Collision','pack5Collision']){
      if(world[key]===undefined)continue;
      if(typeof world[key]!=='function')return undefined;
      const hit=world[key](bounds);
      if(typeof hit!=='boolean')return undefined;
      blocked=blocked||hit;
    }
    const extra=physical.extraOverlayBlocked(bounds);
    return typeof extra==='boolean'?blocked||extra:undefined;
  }
  function waterStateAt(x,y,z){
    if(!cellResident(x,y,z))return undefined;
    if(world.get(x,y,z)!==WATER_CANDIDATE_ID)return null;
    return world.getPack2State?.(x,y,z)??undefined;
  }
  const geometry=physical===undefined?undefined:Object.freeze({
    resident:owner=>resident(owner.cx,owner.cz,owner.kind==='upper'?owner.section+1:owner.section)===true,
    shapeAt,overlayBlocked:expandedOverlayBlocked,revision,waterStateAt
  });
  function volume(point, body) {
    if(geometry)return physical.inspectVolume(point,body,geometry);
    if (!validPoint(point) || !validBody(body)) return 'unknown';
    const [x, y, z] = point;
    const { radius, height } = body;
    const bounds = [x - radius, y, z - radius, x + radius, y + height, z + radius];
    let solid = false;
    for (let bx = Math.floor(bounds[0] + EPSILON); bx <= Math.floor(bounds[3] - EPSILON); bx++) {
      for (let bz = Math.floor(bounds[2] + EPSILON); bz <= Math.floor(bounds[5] - EPSILON); bz++) {
        for (let by = Math.floor(bounds[1] + EPSILON); by <= Math.floor(bounds[4] - EPSILON); by++) {
          const shape = shapeAt(bx, by, bz);
          if (!shape) return 'unknown';
          if (!solid && shape.boxes.some(box => overlaps(bounds, [bx, by, bz], box))) solid = true;
        }
      }
    }
    if (solid || (world.pack3Runtime?.size?.() > 0 && !world.pack3Runtime.playerFits(bounds).fits) ||
        world.manual14Collision?.(bounds) || world.pack5Collision?.(bounds)) return 'solid';
    return 'clear';
  }

  function grounded(point, body) {
    return volume(point, body) === 'clear' &&
      volume([point[0], point[1] - .035, point[2]], body) === 'solid';
  }

  function lineOfSight(from, to) {
    if (!validPoint(from) || !validPoint(to)) return false;
    const vector = to.map((value, axis) => value - from[axis]);
    const distance = Math.hypot(...vector);
    if (distance > 24) return false;
    if (distance < EPSILON) return cellResident(...from.map(Math.floor));
    const hit = raycastShapes(from, vector, (x, y, z) => {
      const shape = shapeAt(x, y, z);
      return shape ? (shape.boxes.length ? shape : null) : FULL_CUBE;
    }, distance);
    if (hit && hit.distance < distance - EPSILON) return false;
    for (const layer of [world.pack3Runtime, world.manual14Layer]) {
      if (layer?.size?.() > 0 && layer.target?.(from, vector, distance)) return false;
    }
    // Pack 5 can be supplied an authoritative host ray service. Without it,
    // a populated Pack 5 overlay cannot certify that an attack ray is clear.
    if (world.pack5Collision && !overlayRayHit) return false;
    return !overlayRayHit?.(from, vector, distance);
  }

  function medium(point) {
    if (!validPoint(point)) return 'unknown';
    const cell = point.map(Math.floor);
    if (!cellResident(...cell)) return 'unknown';
    if (world.get(...cell) !== WATER_CANDIDATE_ID) return 'air';
    const state = world.getPack2State?.(...cell);
    if (!state) return 'unknown';
    try {
      return waterVolumeContains(state, point.map((value, axis) => value - cell[axis])) ? 'water' : 'air';
    } catch (error) {
      if (error instanceof TypeError || error instanceof RangeError) return 'unknown';
      throw error;
    }
  }

  function environment(point) {
    if (!validPoint(point) || !cellResident(...point.map(Math.floor))) return BLOCKED;
    const sample = observe([...point]);
    if (!sample || typeof sample !== 'object') return BLOCKED;
    return {
      biome: typeof sample.biome === 'string' ? sample.biome : null,
      light: Number.isFinite(sample.light) && sample.light >= 0 && sample.light <= 1 ? sample.light : null,
      hazard: sample.hazard !== false,
      climbable: sample.climbable === true,
      dayPhase: ['dawn', 'day', 'dusk', 'night'].includes(sample.dayPhase) ? sample.dayPhase : null,
      objects: Array.isArray(sample.objects) ? sample.objects.slice(0, 8) : []
    };
  }

  return Object.freeze({ volume, grounded, lineOfSight, environment, medium, revision,
    residentAt: point => validPoint(point) && cellResident(...point.map(Math.floor)),
    ...(geometry?{expansionGeometry:geometry}:{}) });
}
