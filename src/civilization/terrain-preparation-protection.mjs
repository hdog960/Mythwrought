import { isBiome130BlockId } from '../biome130-registry.mjs';
import { LEGACY_WORLD_MIN_Y, WORLD_MAX_Y } from '../depth.mjs';
import { keepLegacyGroveTree } from '../manual-biomes/environment-v7.mjs';
import { environmentGround, WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { isCandidateGeologyMaterial } from '../living-underworld/protected-entrance-envelope.mjs';
import { MOUNTAIN_V8_MATERIAL, mountainV8Material } from '../manual-biomes/mountain-v8-materials.mjs';
import { veilreachPlant } from '../veilreach/flora.mjs';
import { BLOCK, baseBlock, collides, terrainHeight, worldKey } from '../voxel.mjs';
import { PHYSICAL_MAX_Y, physicalCellY } from '../world-height.mjs';
import { settlementCellProtected } from './site-discovery.mjs';

const neighbors = [[0, 0, 0], [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1]];
const districtLandmarks = ['court', 'rotunda', 'rotundaApproach', 'twinwood', 'canopyGate', 'archwood', 'fallenGiant'];
const districtSourceCells = new WeakMap();
const blocked = (reason, at, material) => ({ ok: false, reason, at, material });
const validCell = at => Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger) && physicalCellY(at[1]);
const knownMaterial = id => Number.isSafeInteger(id) && (id >= BLOCK.AIR && id <= BLOCK.DEEPSTONE ||
  isBiome130BlockId(id) || !!environmentGround(id) || !!mountainV8Material(id) || !!veilreachPlant(id));
const isOrdinarySolid = id => id !== BLOCK.AIR &&
  (isCandidateGeologyMaterial(id) || mountainV8Material(id)?.terrain === true);

const ordinaryVegetation = new Map([
  [MOUNTAIN_V8_MATERIAL.flower, MOUNTAIN_V8_MATERIAL['flower-petal']],
  [MOUNTAIN_V8_MATERIAL.heather, MOUNTAIN_V8_MATERIAL['heather-tip']],
]);

export const settlementVegetationPair = (stem, bloom) => ordinaryVegetation.get(stem) === bloom && ordinaryVegetation.has(stem);

function legacySourceAt(base, [x, y, z], action) {
  const raw = baseBlock(x, y, z, base.seed);
  if (y >= LEGACY_WORLD_MIN_Y + 2 && raw === BLOCK.AIR && y < terrainHeight(x, z, base.seed) - 2)
    return 'generated-cave';
  if (y < LEGACY_WORLD_MIN_Y || y > WORLD_MAX_Y) return null;
  const legacy = base.legacyBlockAt(x, y, z);
  if (!knownMaterial(legacy)) return 'unknown-legacy-source';
  if (legacy !== raw) return 'legacy-landmark';
  const district = base.liveDistrictAt(x, z);
  if (!district || typeof district.get !== 'function') return 'unknown-district-source';
  const generated = district.get(x, y, z, legacy);
  if (!knownMaterial(generated)) return 'unknown-district-source';
  if (generated !== legacy) {
    if (action === 'fill' && base.suppressesOrdinaryGroveCell?.(x, y, z, district, generated) === true) return null;
    return 'district-feature';
  }
  // Named source geometry can use the same numeric stone as the natural
  // baseline; a material equality check alone does not prove ownership.
  if (!districtSourceCells.has(district)) {
    if (!Array.isArray(district.trees)) return 'unknown-district-source';
    const plans = [...district.trees, ...districtLandmarks.map(name => district[name]).filter(Boolean)];
    if (plans.some(plan => !Array.isArray(plan.cells) ||
      plan.cells.some(cell => !Array.isArray(cell) || cell.length < 4 || !validCell(cell.slice(0, 3)))))
      return 'unknown-district-source';
    districtSourceCells.set(district, new Set(plans.flatMap(plan => plan.cells.map(([a, b, c]) => worldKey(a, b, c)))));
  }
  return districtSourceCells.get(district).has(worldKey(x, y, z)) ? 'district-feature' : null;
}

function readOwners(world, knownEmptyOwners) {
  const readers = [
    { name: 'manual14', owner: world.manual14Layer, occupancy: 'get', carriesBearing: true },
    { name: 'pack3', owner: world.pack3Runtime, occupancy: 'get', carriesBearing: false },
    { name: 'pack5', owner: world.pack5Layer, occupancy: 'cell', carriesBearing: true },
  ];
  return readers.every(({ name, owner, occupancy, carriesBearing }) => owner == null ?
    knownEmptyOwners.includes(name) : typeof owner[occupancy] === 'function' &&
      (owner.seed === undefined || owner.seed === world.seed) &&
      (owner.world === undefined || owner.world === world) &&
      (!carriesBearing || typeof owner.supportsLegacyCell === 'function')) ? readers.filter(row => row.owner != null) : null;
}

function placedSourceAt(world, base, readers, at, reservedAt) {
  const [x, y, z] = at, key = worldKey(x, y, z);
  if (base.edits.has(key) || world.edits.has(key)) return 'saved-edit';
  if (reservedAt) {
    const reserved = reservedAt(x, y, z);
    if (typeof reserved !== 'boolean') return 'unknown-reservation';
    if (reserved) return 'reserved';
  }
  if (world.pack2Cells.has(key)) return 'pack2-cell';
  const waterOrPack2 = world.getPack2State(x, y, z);
  if (waterOrPack2 !== null) return typeof waterOrPack2 === 'object' ? 'pack2-state' : 'unknown-pack2-state';
  for (const { name, owner, occupancy, carriesBearing } of readers) {
    const record = owner[occupancy](at);
    if (record !== null) return typeof record === 'object' ? name + '-cell' : 'unknown-' + name;
    if (carriesBearing) {
      const bearing = owner.supportsLegacyCell(at);
      if (typeof bearing !== 'boolean') return 'unknown-' + name + '-bearing';
      if (bearing) return name + '-bearing';
    }
  }
  return null;
}

function protectedTerrainAt(world, base, at, action) {
  const [x, y, z] = at;
  if (base.authoredTerrain) {
    if (typeof base.authoredTerrain.get !== 'function') return 'unknown-authored-source';
    const material = base.authoredTerrain.get(x, y, z);
    if (material !== undefined) return knownMaterial(material) ? 'authored-terrain' : 'unknown-authored-source';
  }
  const dungeon = world.ownsForgottenDepthsConstructionCell?.(x, y, z);
  if (dungeon === true) return 'dungeon-construction';
  if (dungeon !== undefined && dungeon !== false || world.forgottenDepthsSource && dungeon === undefined)
    return 'unknown-dungeon-source';
  const underworld = base.naturalUnderworldCutAt(x, y, z);
  if (typeof underworld !== 'boolean') return 'unknown-underworld-source';
  if (underworld) return 'underworld-route';
  if (base.environmentCaves.get(x, y, z) !== undefined) return 'authored-cave';
  if (settlementCellProtected(world, x, y, z)) return 'settlement-protection';
  return legacySourceAt(base, at, action);
}

// A read-only height observation for an unused exterior notch. Never a
// cut, a foundation bearing, or permission to occupy an existing leaf.
export function observeGroveGround(world, x, z, { reservedAt, knownEmptyOwners = [] }) {
  const base = world.base;
  if (typeof reservedAt !== 'function' || !Array.isArray(knownEmptyOwners) || !Number.isSafeInteger(world.seed) ||
      base?.seed !== world.seed || typeof base.surfaceLandmarkReserved !== 'function' ||
      typeof base.shatteredPeaksDiscoveryReserves !== 'function' ||
      base.generationProfile?.generator !== WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR) return null;
  const readers = readOwners(world, knownEmptyOwners);
  if (!readers) return null;
  try {
    const district = base.liveDistrictAt(x, z);
    if (district.seed !== world.seed || !Array.isArray(district.trees)) return null;
    const leaves = [];
    let tree;
    const start = Math.max(WORLD_MAX_Y, base.shatteredPeaksTerraceTopY(x, z) ?? WORLD_MAX_Y);
    if (!physicalCellY(start)) return null;
    for (let y = start; y >= 2; y--) {
      const at = [x, y, z], id = world.get(...at);
      if (placedSourceAt(world, base, readers, at, reservedAt) || id !== base.naturalAndLandmarkBlock(...at)) return null;
      const reason = protectedTerrainAt(world, base, at, 'observe');
      if (id === BLOCK.LEAVES) {
        if (reason !== 'district-feature' || baseBlock(...at, base.seed) !== BLOCK.AIR ||
            base.legacyBlockAt(...at) !== BLOCK.AIR || district.get(...at, BLOCK.AIR) !== id) return null;
        const here = ([a,b,c]) => x === a && y === b && z === c;
        if (districtLandmarks.some(name => district[name] && district[name].cells.some(here))) return null;
        const sources = district.trees.filter(plan => plan.cells.some(here));
        if (sources.length !== 1 || (tree && tree !== sources[0]) ||
            sources[0].cells.filter(here).length !== 1 || sources[0].cells.find(here)[3] !== id) return null;
        tree = sources[0];
        leaves.push(y);
        continue;
      }
      if (reason) return null;
      if (id === BLOCK.AIR) continue;
      if (!tree || !keepLegacyGroveTree(world.seed, tree) || !isOrdinarySolid(id) ||
          !isOrdinarySolid(world.get(x, y - 1, z)) ||
          !collides(world, x + .5, y + .99, z + .5) || collides(world, x + .5, y + 1, z + .5)) return null;
      for (let py = y - 2; py <= y + 2; py++) {
        const cell = [x, py, z];
        if (settlementCellProtected(world, ...cell) || placedSourceAt(world, base, readers, cell, reservedAt) ||
            protectedTerrainAt(world, base, cell, 'observe') ||
            world.get(...cell) !== base.naturalAndLandmarkBlock(...cell)) return null;
      }
      for (let a = x - 1; a <= x + 1; a++) for (let b = z - 1; b <= z + 1; b++)
        for (let py = 0; py <= PHYSICAL_MAX_Y; py++) {
          const material = world.get(a, py, b);
          if (!Number.isSafeInteger(material) || material === 76 || world.getPack2State(a, py, b)?.id === 76) return null;
        }
      return { topY: y, id, leaves };
    }
  } catch { return null; }
  return null;
}

/** Read one proposed natural edit and its face-adjacent protected sources.
 * An absent construction layer is clear only when its owning store was independently verified empty.
 * The caller still owns supported placement, total terrain extent and the checked write transaction.
 */
export function inspectTerrainPreparationCell(world, at, action, options) {
  return inspectNaturalCell(world, at, action, options, isOrdinarySolid);
}

function inspectNaturalCell(world, at, action, { reservedAt = null, knownEmptyOwners = [] } = {}, canCut) {
  if (!validCell(at) || !['cut', 'fill'].includes(action) || reservedAt !== null && typeof reservedAt !== 'function' ||
      !Array.isArray(knownEmptyOwners)) return blocked('invalid-proposal', at);
  const base = world?.base ?? world;
  if (!Number.isSafeInteger(base?.seed) || !(base.edits instanceof Map) || !(world.edits instanceof Map) ||
      !(world.pack2Cells instanceof Map) || typeof world.getPack2State !== 'function' || typeof world.get !== 'function' ||
      typeof base.naturalAndLandmarkBlock !== 'function' || typeof base.naturalUnderworldCutAt !== 'function' ||
      typeof base.environmentCaves?.get !== 'function' || typeof base.legacyBlockAt !== 'function' ||
      typeof base.liveDistrictAt !== 'function' || typeof base.surfaceLandmarkReserved !== 'function' ||
      typeof base.shatteredPeaksDiscoveryReserves !== 'function') return blocked('unknown-world-source', at);
  const readers = readOwners(world, knownEmptyOwners);
  if (!readers) return blocked('unknown-construction-owners', at);
  let material;
  try {
    for (const [dx, dy, dz] of neighbors) {
      const cell = [at[0] + dx, at[1] + dy, at[2] + dz];
      if (!validCell(cell)) return blocked('unknown-neighbor', cell, material);
      const reason = placedSourceAt(world, base, readers, cell, reservedAt) ?? protectedTerrainAt(world, base, cell, action);
      if (reason) return blocked(reason, cell, material);
      const current = world.get(...cell), natural = base.naturalAndLandmarkBlock(...cell);
      if (!knownMaterial(current) || !knownMaterial(natural) || current !== natural)
        return blocked('unknown-natural-occupancy', cell, material);
      if (dx === 0 && dy === 0 && dz === 0) {
        material = current;
        if (action === 'cut' ? !canCut(material) : material !== BLOCK.AIR)
          return blocked(action === 'cut' ? 'not-ordinary-solid' : 'not-natural-air', at, material);
      }
    }
    return { ok: true, material };
  } catch {
    return blocked('unknown-world-source', at, material);
  }
}

/** Check an exact cell drawn from a whole native Snow candidate. The source
 * inspector still owns candidate identity, completeness, and the bounded mask.
 */
export function inspectSnowTreeSourceCell(world, at, id, options) {
  return inspectNaturalCell(world, at, 'cut', options, material =>
    id === undefined ? isOrdinarySolid(material) : material === id);
}

/** One loose Frostbound surface detail. Never extend the ordinary rock predicate. */
export function inspectSettlementSnowPowder(world,at,options) {
  const result=inspectNaturalCell(world,at,'cut',options,id=>id===271);
  if(!result.ok)return result;
  const [x,y,z]=at, ground=[x,y-1,z], head=[x,y+1,z];
  const floor=inspectTerrainPreparationCell(world,ground,'cut',options);
  if(!floor.ok)return floor;
  if(![272,276,279].includes(floor.material))return blocked('unverified-powder-floor',ground,floor.material);
  const clear=inspectTerrainPreparationCell(world,head,'fill',options);
  if(!clear.ok)return clear;
  try{
    if(world.base?.isNaturalSnowPowderAt(x,y,z)===true)
      return {ok:true,at,material:result.material,ground,cap:floor.material};
  }catch{/* A stale or authored generation profile is ineligible. */}
  return blocked('unverified-powder-source',at,result.material);
}

/** Only complete native two-cell meadow plants are removable through this placement path. */
export function inspectSettlementVegetation(world, stemAt, options) {
  const stem = inspectNaturalCell(world, stemAt, 'cut', options, id => ordinaryVegetation.has(id));
  if (!stem.ok) return stem;
  const [x, y, z] = stemAt, bloomAt = [x, y + 1, z], ground = [x, y - 1, z];
  const bloom = inspectNaturalCell(world, bloomAt, 'cut', options, id => settlementVegetationPair(stem.material, id));
  if (!bloom.ok) return bloom;
  const bearing = inspectTerrainPreparationCell(world, ground, 'cut', options);
  if (!bearing.ok) return bearing;
  if (bearing.material !== MOUNTAIN_V8_MATERIAL['alpine-grass'])
    return blocked('unverified-vegetation-ground', ground, bearing.material);
  try {
    const owned = (world.base ?? world).mountainV8SupportedTreeCells?.(...stemAt);
    if (!Array.isArray(owned) || owned.length !== 2 || !owned.every(validCell) ||
        ![stemAt, bloomAt].every(at => owned.some(cell => worldKey(...at) === worldKey(...cell))))
      return blocked('unverified-natural-vegetation', stemAt, stem.material);
  } catch {
    return blocked('unverified-natural-vegetation', stemAt, stem.material);
  }
  return { ok: true, cuts: [{ at: stemAt, material: stem.material }, { at: bloomAt, material: bloom.material }] };
}
