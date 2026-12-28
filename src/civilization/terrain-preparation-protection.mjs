import {mayInspectNamedFeatureFaceNeighbor} from './named-feature-face-reservation.mjs';
import { isBiome130BlockId } from '../biome130-registry.mjs';
import { LEGACY_WORLD_MIN_Y, WORLD_MAX_Y } from '../depth.mjs';
import { keepLegacyGroveTree } from '../manual-biomes/environment-v7.mjs';
import { isSuppressedForestGrove } from './prestige-generated-trees.mjs';
import { environmentGround, WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { isCandidateGeologyMaterial } from '../living-underworld/protected-entrance-envelope.mjs';
import { MOUNTAIN_V8_MATERIAL, mountainV8Material } from '../manual-biomes/mountain-v8-materials.mjs';
import { veilreachPlant } from '../veilreach/flora.mjs';
import { TREE_VARIANTS } from '../voxel-trees.mjs';
import { VoxelWorld, BLOCK, baseBlock, collides, terrainHeight, worldKey } from '../voxel.mjs';
import { PHYSICAL_MAX_Y, physicalCellY } from '../world-height.mjs';
import { maxPrestigeBrushEdits } from './prestige-hill-brush.mjs';
import { settlementCellProtected, settlementRegionAt, settlementRegionContains,
  settlementClassAtRegion, settlementBiomeAt } from './site-discovery.mjs';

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

function legacySourceAt(base, [x, y, z], action, allowOrdinaryCaveFill = false, naturalCaveStoneNeighbor = false, naturalSnowBelow = false, snowTreeCutNeighbor = false, snowHillCut = false, snowHillFillNeighbor = false) {
  const raw = baseBlock(x, y, z, base.seed);
  if (y >= LEGACY_WORLD_MIN_Y + 2 && raw === BLOCK.AIR && y < terrainHeight(x, z, base.seed) - 2 && !allowOrdinaryCaveFill)
    return 'generated-cave';
  if (y < LEGACY_WORLD_MIN_Y || y > WORLD_MAX_Y) return null;
  const legacy = base.legacyBlockAt(x, y, z);
  if (!knownMaterial(legacy)) return 'unknown-legacy-source';
  if (legacy !== raw) return 'legacy-landmark';
  const district = base.liveDistrictAt(x, z);
  if (!district || typeof district.get !== 'function') return 'unknown-district-source';
  const generated = district.get(x, y, z, legacy);
  if (!knownMaterial(generated)) return 'unknown-district-source';
  if (generated !== legacy && (action === 'fill' || action === 'cut') && base.suppressesOrdinaryGroveCell?.(x,y,z,district,generated)===true)return null;
  // The stock V120 Forest climate can suppress a nominal legacy tree and replace
  // its old trunk/crown cell with ordinary woodland ground. A neighboring
  // authentic cut must not be blocked by that absent tree. Keep every named
  // landmark, remaining tree, edit, protection and unknown source fail-closed.
  if (generated !== legacy && (generated===BLOCK.WOOD || generated===BLOCK.LEAVES) &&
      (action==='cut'||action==='fill') && settlementBiomeAt(x,z,base.seed)==='enchanted-forest' &&
      Array.isArray(district.trees)) {
    const here=([a,b,c])=>a===x&&b===y&&c===z;
    const claims=district.trees.filter(tree=>Array.isArray(tree.cells)&&tree.cells.some(here));
    const natural=base.naturalAndLandmarkBlock(x,y,z);
    if (claims.length && claims.every(tree=>isSuppressedForestGrove(base,district,tree)) &&
        claims.some(tree=>tree.cells.some(row=>here(row)&&row[3]===generated)) &&
        [BLOCK.AIR,403,404,405].includes(natural) &&
        districtLandmarks.every(name=>!district[name]||Array.isArray(district[name].cells)&&
          !district[name].cells.some(here))) return null;
  }
  // A Snow profile may hide a legacy grove. Its old claim does not reserve
  // real AIR or untouched, independently generated ground immediately below it.
  // An authenticated tree cut may also observe that absent neighbor as AIR;
  // a cut target itself still must match its actual source material.
  if ((action === 'fill' || action === 'cut' && (snowTreeCutNeighbor || snowHillCut)) && generated !== legacy && legacy === BLOCK.AIR &&
      (generated === BLOCK.WOOD || generated === BLOCK.LEAVES) &&
      settlementBiomeAt(x,z,base.seed) === 'snow' &&
      (base.naturalAndLandmarkBlock(x,y,z) === BLOCK.AIR ||
        // A source-proven winning Frostbound detail also masks an absent legacy leaf.
        (action === 'cut' && (snowTreeCutNeighbor || snowHillCut) || action === 'fill' && snowHillFillNeighbor) &&
        [271,273,274,281,283,306,370].includes(base.naturalAndLandmarkBlock(x,y,z)) &&
        base.isNaturalSnowDetailAt?.(x,y,z,base.naturalAndLandmarkBlock(x,y,z))===true ||
        // A real Snow needle can win above a suppressed legacy grove's old claim.
        // Check the independent stock geology view with Snow ornament sources
        // omitted; a live grove (or named/cave geometry) must remain protected.
        action === 'cut' && snowTreeCutNeighbor &&
        [406,407].includes(base.naturalAndLandmarkBlock(x,y,z)) &&
        typeof base.withSnowSettlementGeology === 'function' &&
        base.withSnowSettlementGeology({minX:x-1,maxX:x+2,minZ:z-1,maxZ:z+2},
          () => base.naturalAndLandmarkBlock(x,y,z)) === BLOCK.AIR ||
        action === 'fill' && naturalSnowBelow &&
        base.isWinningNaturalSnowColumnBearing?.(x,y,z,base.naturalAndLandmarkBlock(x,y,z))===true ||
        (action === 'cut' && snowHillCut || action === 'fill' && snowHillFillNeighbor) &&
        base.isWinningNaturalSnowHillCell?.(x,y,z,base.naturalAndLandmarkBlock(x,y,z))===true) &&
      district.caveMaterialAt?.(x,y,z,legacy) === BLOCK.AIR &&
      Array.isArray(district.trees)) {
    const here=([a,b,c])=>a===x&&b===y&&c===z;
    const owners=district.trees.filter(tree=>Array.isArray(tree.cells)&&tree.cells.some(here));
    if (owners.length===1 && owners[0].cells.filter(here).length===1 &&
        owners[0].cells.find(here)[3]===generated && isSuppressedForestGrove(base,district,owners[0]) &&
        districtLandmarks.every(name=>!district[name] ||
          Array.isArray(district[name].cells) && !district[name].cells.some(here))) return null;
  }
  // A stock v120 Mountain legacy grove may be suppressed by the current
  // climate. Accept genuine AIR or an independently proven winning ordinary
  // Mountain geology cell at the exact single old owner; never conifers, named
  // geometry or cave material.
  // inspectNaturalCell still independently rejects a cut target that is AIR,
  // any saved/placed owner, or a mismatch between live and natural occupancy.
  if ((action === 'fill' || action === 'cut') && legacy === BLOCK.AIR &&
      (generated === BLOCK.WOOD || generated === BLOCK.LEAVES) &&
      settlementBiomeAt(x,z,base.seed) === 'mountain' &&
      (base.naturalAndLandmarkBlock(x,y,z) === BLOCK.AIR ||
       isOrdinarySolid(base.naturalAndLandmarkBlock(x,y,z)) &&
       base.isWinningNaturalMountainHillCell?.(x,y,z,base.naturalAndLandmarkBlock(x,y,z))===true) &&
      district.caveMaterialAt?.(x,y,z,legacy) === BLOCK.AIR && Array.isArray(district.trees)) {
    const here=([a,b,c])=>a===x&&b===y&&c===z;
    const owners=district.trees.filter(tree=>Array.isArray(tree.cells)&&tree.cells.some(here));
    if (owners.length===1 && owners[0].cells.filter(here).length===1 &&
        owners[0].cells.find(here)[3]===generated && isSuppressedForestGrove(base,district,owners[0]) &&
        districtLandmarks.every(name=>!district[name] ||
          Array.isArray(district[name].cells) && !district[name].cells.some(here))) return null;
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
  if(districtSourceCells.get(district).has(worldKey(x,y,z)))return 'district-feature';
  if(generated!==legacy){
    // Only the explicit Prestige paths may accept an exact ordinary cave floor or void.
    // Require the independent cave-only generator, not a guessed terrain material.
    // The preceding named-source and saved-owner checks still apply.
    if(allowOrdinaryCaveFill&&(['fill','cut'].includes(action))&&(generated===BLOCK.AIR||isOrdinarySolid(generated))&&(isOrdinarySolid(legacy)||legacy===BLOCK.ORE)&&Array.isArray(district.caves)&&district.caveMaterialAt?.(x,y,z,legacy)===generated)return null;
    // A real v120 cave generator can form its Stone floor over legacy AIR.
    // Never grant a cut or write to that floor: the caller provides this flag
    // only for untouched side/below neighbors of a natural AIR fill target. Exact cave
    // source can rise above the legacy surface; legacy height is not ownership.
    if(naturalCaveStoneNeighbor&&action==='fill'&&allowOrdinaryCaveFill&&
      base.generationProfile?.generator==='mythwrought-world-ascension-v120'&&legacy===BLOCK.AIR&&
      generated===BLOCK.STONE&&y>=LEGACY_WORLD_MIN_Y+2&&
      Array.isArray(district.caves)&&district.caveMaterialAt?.(x,y,z,legacy)===BLOCK.STONE)return null;
    return 'district-feature';
  }
  return null;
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

function protectedTerrainAt(world, base, at, action, allowOrdinaryCaveFill = false, naturalCaveStoneNeighbor = false, naturalSnowBelow = false, snowTreeCutNeighbor = false, snowHillCut = false, snowHillFillNeighbor = false) {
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
  return legacySourceAt(base, at, action, allowOrdinaryCaveFill, naturalCaveStoneNeighbor, naturalSnowBelow, snowTreeCutNeighbor, snowHillCut, snowHillFillNeighbor);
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
// The cut still requires actual solid geology at the target; a verified unowned district cave may only be adjacent.
export function inspectPrestigeOrdinaryCaveAdjacentCut(world,at,options={}) { return inspectNaturalCell(world,at,'cut',{...options,allowOrdinaryCaveFill:true},isOrdinarySolid); }
export function inspectPrestigeOrdinaryCaveFill(world,at,options={}) { return inspectNaturalCell(world,at,'fill',{...options,allowOrdinaryCaveFill:true,naturalCaveStoneNeighbor:true},isOrdinarySolid); }

/** A thin naturally generated district cave stone shelf is retained, not a fill or cut target. */
export function isPrestigeOrdinaryCaveStoneShelf(world,at,{reservedAt,knownEmptyOwners=[]}={}) {
  if(!validCell(at)||typeof reservedAt!=='function')return false;
  const base=world?.base??world, readers=world&&readOwners(world,knownEmptyOwners);
  if(!readers||base?.generationProfile?.generator!=='mythwrought-world-ascension-v120')return false;
  try{
    const [x,y,z]=at, raw=baseBlock(...at,base.seed), district=base.liveDistrictAt(x,z);
    return Number.isSafeInteger(base.seed)&&world.get(...at)===BLOCK.STONE&&
      world.get(x,y-1,z)===BLOCK.AIR&&base.naturalAndLandmarkBlock(...at)===BLOCK.STONE&&
      base.legacyBlockAt(...at)===raw&&Array.isArray(district?.caves)&&
      ((raw===BLOCK.AIR&&district.caveMaterialAt?.(...at,raw)===BLOCK.STONE)||
       (raw===BLOCK.STONE&&base.naturalAndLandmarkBlock(x,y-1,z)===BLOCK.AIR&&
        base.naturalAndLandmarkBlock(x,y+1,z)===BLOCK.AIR&&world.get(x,y+1,z)===BLOCK.AIR&&
        reservedAt(x,y-1,z)===false&&reservedAt(x,y+1,z)===false))&&district.get(...at,raw)===BLOCK.STONE&&
      !placedSourceAt(world,base,readers,at,reservedAt)&&
      !protectedTerrainAt(world,base,at,'fill',true,true);
  }catch{return false;}
}
// A retained pad cap is not a cut/fill target. Ordinary, source-proven ore may
// bear the pad exactly as stone below it, but no named or edited ore is admitted.
export function isVerifiedOrdinaryHillOreBearing(world,at,{reservedAt,knownEmptyOwners=[]}={}){
  if(!validCell(at)||typeof reservedAt!=='function')return false;
  const base=world?.base??world,readers=world&&readOwners(world,knownEmptyOwners);
  if(!readers||base?.generationProfile?.generator!=='mythwrought-world-ascension-v120')return false;
  try{
    return world.get(...at)===BLOCK.ORE&&baseBlock(...at,base.seed)===BLOCK.ORE&&
      base.naturalAndLandmarkBlock(...at)===BLOCK.ORE&&
      !placedSourceAt(world,base,readers,at,reservedAt)&&
      !protectedTerrainAt(world,base,at,'observe')&&
      collides(world,at[0]+.5,at[1]+.99,at[2]+.5);
  }catch{return false;}
}
export function inspectTerrainPreparationCell(world, at, action, options) {
  return inspectNaturalCell(world, at, action, options, isOrdinarySolid);
}

/** Snow hill source-only read. Grade/depth and actual detached-owner writes
 * remain the hill caller's responsibility. */
export function inspectSnowHillCutCell(world, at, options) {
  return inspectNaturalCell(world, at, 'cut', options, isOrdinarySolid, undefined, false, true);
}

// Ordinary Prestige receiving shares the Snow hill's exact native-cap
// provenance check; this is not generic permission to cut district claims.
// The established cave-adjacent proof remains available for genuine cave cells.
export function inspectPrestigeSiteCutCell(world,site,at,options) {
  if(site?.biome==='snow'&&settlementBiomeAt(at[0],at[2],world.seed)==='snow'){
    const snow=inspectSnowHillCutCell(world,at,options);
    if(snow.ok)return snow;
  }
  return inspectPrestigeOrdinaryCaveAdjacentCut(world,at,options);
}
/** Only a Snow hill fill's non-target neighbors may be proven ordinary
 * current Snow ground over absent legacy tree ownership. Fill itself is AIR. */
export function inspectSnowHillFillCell(world, at, options) {
  return inspectNaturalCell(world, at, 'fill', options, isOrdinarySolid, undefined, false, false, true);
}

function inspectNaturalCell(world, at, action, { reservedAt = null, knownEmptyOwners = [], allowOrdinaryCaveFill = false, naturalCaveStoneNeighbor = false, allowVerifiedCaveShelfAbove = false } = {}, canCut, grove, snowTreeCut = false, snowHillCut = false, snowHillFillNeighbor = false) {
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
      const faceReservation = action==='fill'&&dy===0&&(dx!==0||dz!==0)&&mayInspectNamedFeatureFaceNeighbor(world,at,cell,reservedAt)?null:reservedAt;
      const reason = placedSourceAt(world, base, readers, cell, faceReservation) ?? protectedTerrainAt(world, base, cell, action, allowOrdinaryCaveFill,
        naturalCaveStoneNeighbor===true&&(dy===-1||dy===0&&(dx!==0||dz!==0)||
          dy===1&&allowVerifiedCaveShelfAbove===true&&isPrestigeOrdinaryCaveStoneShelf(world,cell,{reservedAt,knownEmptyOwners})),
        action==='fill'&&dy===-1, snowTreeCut&&action==='cut',snowHillCut&&action==='cut',snowHillFillNeighbor&&action==='fill'&&Boolean(dx||dy||dz));
      if (grove?.has(worldKey(...cell)) && (action === 'fill' || action === 'cut' && Boolean(dx||dy||dz)) && reason === 'district-feature' &&
          world.get(...cell) === grove.get(worldKey(...cell))) {
        if (!dx && !dy && !dz) material = BLOCK.AIR;
        continue;
      }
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

// A separate, opt-in decoration operation. The entire detached request
// stays bounded by the size of the largest frozen stock shape.
// This reader never selects the obstruction and never writes or grants a cut.
const maxGroveCells = 226;
export function inspectTemperateGrove(world, site, at, reservedAt) {
  const fail = (reason, cell = at) => ({ ok: false, reason, at: cell });
  if (!validCell(at) || typeof reservedAt !== 'function' || !Array.isArray(site?.center) ||
      !['temperate','mountain'].includes(site.biome) || !['village','town'].includes(site.classification) ||
      world?.base?.generationProfile?.generator !== WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR)
    return fail('invalid-grove-scope');
  try {
    const { base, seed } = world, region = settlementRegionAt(site.center[0], site.center[2]);
    if (seed !== base.seed || !Number.isInteger(seed) || !region ||
        site.id !== ['civ:surface-v1',seed,region.regionX,region.regionZ].join(':') ||
        settlementClassAtRegion(seed,region.regionX,region.regionZ) !== site.classification)
      return fail('invalid-grove-scope');
    const readers = readOwners(world, []);
    if (!readers) return fail('unknown-construction-owners');
    const [x,,z] = at;
    const within = (a,b) => settlementRegionContains(region.regionX,region.regionZ,a,b) &&
      settlementBiomeAt(a,b,seed) === site.biome;
    if (!within(x,z)) return fail('invalid-grove-scope');
    // Independent generation reproduces court, cave and grove precedence.
    // Replaying just a shape at a supplied root does not prove its presence.
    const district = base.liveDistrictAt(x,z);
    const seeded = new VoxelWorld(seed).liveDistrictAt(x,z);
    const contains = (p,k) => p.cells.some(row => worldKey(...row) === k);
    const owners = d => d.trees.filter(p => contains(p,worldKey(...at)));
    const actual = owners(district), original = owners(seeded);
    if (district.seed !== seed || actual.length !== 1 || original.length !== 1 ||
        JSON.stringify(actual[0]) !== JSON.stringify(original[0])) return fail('unverified-grove-owner');
    const tree = original[0], { origin, variant, cells } = tree;
    if (!TREE_VARIANTS.includes(variant) || !keepLegacyGroveTree(seed,tree) ||
        cells.length > maxGroveCells || cells.length !== tree.blockCount || tree.leafId !== BLOCK.LEAVES)
      return fail('unsupported-grove');
    const ids = new Map(cells.map(row => [worldKey(...row), row[3]]));
    if (ids.size !== cells.length) return fail('overlapping-grove');
    const halo = new Map(), checked = new Set();
    for (const [a,y,b] of cells) {
      for (const [dx,dy,dz] of neighbors) {
        const cell = [a+dx,y+dy,b+dz], key = worldKey(...cell);
        if (checked.has(key)) continue;
        checked.add(key);
        const [u,,v] = cell;
        if (!validCell(cell) || !within(u,v) || base.liveDistrictAt(u,v) !== district)
          return fail('outside-grove',cell);
        const owned = placedSourceAt(world,base,readers,cell,reservedAt);
        if (owned) return fail(owned,cell);
        const reason = protectedTerrainAt(world,base,cell,'cut');
        const expected = ids.get(key), id = world.get(...cell), raw = baseBlock(...cell,seed);
        if (reason !== (expected === undefined ? null : 'district-feature') ||
            districtLandmarks.some(name => district[name] && contains(district[name],key) ||
              seeded[name] && contains(seeded[name],key)) ||
            district.trees.some(t => t !== actual[0] && contains(t,key)) ||
            seeded.trees.some(t => t !== tree && contains(t,key)) ||
            base.legacyBlockAt(...cell) !== raw || base.naturalAndLandmarkBlock(...cell) !== id ||
            district.get(...cell,raw) !== id || seeded.get(...cell,raw) !== id ||
            (expected === undefined ? id !== raw || id !== BLOCK.AIR && !isOrdinarySolid(id) :
              raw !== BLOCK.AIR || id !== expected || id !== BLOCK.WOOD && id !== BLOCK.LEAVES))
          return fail('protected-grove-source',cell);
      }
      for (let u=a-1;u<=a+1;u++) for (let v=b-1;v<=b+1;v++) halo.set(u+','+v,[u,v]);
    }
    if (world.get(...origin) !== BLOCK.GRASS) return fail('missing-grove-ground',origin);
    for (const [u,v] of halo.values()) for (let y=0;y<=PHYSICAL_MAX_Y;y++) {
      const id = world.get(u,y,v), state = world.getPack2State(u,y,v);
      const key = worldKey(u,y,v);
      if (!Number.isSafeInteger(id) || state === undefined || id === 76 || state?.id === 76 || state?.source === true ||
          (base.edits.has(key) || world.pack2Cells.has(key)) && base.naturalAndLandmarkBlock(u,y,v) === 76)
        return fail('protected-grove-water',[u,y,v]);
    }
    return { ok:true, record:{ at:[...at], origin, variant, cells }, has:key=>ids.has(key),
      // Only the foundation inspector can consume this projection. Other
      // protected sources and neighbors are checked against the real world.
      inspectFill:cell=>inspectNaturalCell(world,cell,'fill',{reservedAt},isOrdinarySolid,ids),
      inspectCut:cell=>inspectNaturalCell(world,cell,'cut',{reservedAt},isOrdinarySolid,ids) };
  } catch { return fail('unknown-grove-source'); }
}

// One immutable read, no intermediate cleared view. Every selected tree
// must pass the full source, neighbor and water checks in the original world.
// The hillside receiver independently proves the transformed contacts.
// Size is bounded per tree above and by the shared edit budget here, never by a tree count.
export function inspectTemperateGroveBatch(world, site, contacts, reservedAt, maxEdits = maxPrestigeBrushEdits) {
  if (!Number.isSafeInteger(maxEdits) || maxEdits < 1 || maxEdits > maxPrestigeBrushEdits ||
      !Array.isArray(contacts) || contacts.length < 2 || contacts.length > maxEdits ||
      !Array.from(contacts).every(validCell)) return {ok:false,reason:'invalid-grove-contacts'};
  const trees = [], cells = [], ids = new Map(), roots = new Set();
  for (const at of contacts) {
    const proof = inspectTemperateGrove(world,site,at,reservedAt);
    if (!proof.ok) return proof;
    const {origin,variant,cells: rows} = proof.record;
    const key = worldKey(...origin);
    if (roots.has(key)) return {ok:false,reason:'duplicate-grove',at};
    roots.add(key);
    if (cells.length + rows.length > maxEdits) return {ok:false,reason:'grove-budget',at};
    trees.push({at:[...at],origin,variant,count:rows.length});
    for (const row of rows) {
      const cell = worldKey(...row);
      if (ids.has(cell)) return {ok:false,reason:'overlapping-grove',at};
      ids.set(cell,row[3]);
      cells.push(row);
    }
  }
  return {ok:true,record:{trees,cells},has:key=>ids.has(key),
    inspectFill:cell=>inspectNaturalCell(world,cell,'fill',{reservedAt},isOrdinarySolid,ids)};
}

/** Check an exact cell drawn from a whole native Snow candidate. The source
 * inspector still owns candidate identity, completeness, and the bounded mask.
 */
export function inspectSnowTreeSourceCell(world, at, id, options) {
  return inspectNaturalCell(world, at, 'cut', options, material =>
    id === undefined ? isOrdinarySolid(material) : material === id, undefined, true);
}

/** One loose Frostbound surface detail. Never extend the ordinary rock predicate. */
export function inspectSettlementSnowPowder(world,at,options) {
  return inspectSettlementSnowDetail(world,at,271,options);
}

export function inspectSettlementSnowDetail(world,at,id,options) {
  if(![271,273,274,281,283,306,370].includes(id))return blocked('unverified-snow-detail',at,id);
  // Exact winning Snow decoration may have a genuinely absent suppressed grove neighbor.
  // Keep all actual owner, water, root, and head clearance guards.
  const result=inspectNaturalCell(world,at,'cut',options,material=>material===id,undefined,true);
  if(!result.ok)return result;
  const [x,y,z]=at, ground=[x,y-1,z], head=[x,y+1,z];
  const floor=inspectSnowHillCutCell(world,ground,options);
  if(!floor.ok)return floor;
  if(![272,276,279].includes(floor.material))return blocked('unverified-powder-floor',ground,floor.material);
  const clear=inspectSnowHillFillCell(world,head,options);
  if(!clear.ok)return clear;
  try{
    if(world.base?.isNaturalSnowDetailAt(x,y,z,id)===true)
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

