import { LEGACY_WORLD_MIN_Y } from '../depth.mjs';
import { isExtendedDungeonGenerator, WORLD_ASCENSION_GENERATOR, WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR } from '../environment-ground.mjs';
import { candidateAt, REGION as DUNGEON_REGION_SIDE } from '../forgotten-depths/foundation.mjs';
import { admitEntranceChamber } from '../living-underworld/entrance-chamber.mjs';
import { actualGallerySectionCosts, GALLERY_CONSTRUCTION_LIMITS } from '../living-underworld/entrance-mesh-costs.mjs';
import { planGeneratedMiddleStairs } from '../living-underworld/generated-middle-stair.mjs';
import { planGeneratedDeepStair, planGeneratedLowestStair } from '../living-underworld/generated-deep-stair.mjs';
import { planGeneratedLowestGallery, planGeneratedWestLowestGallery } from '../living-underworld/generated-lowest-gallery.mjs';
import { measureMiddleStairStaging } from '../living-underworld/middle-stair-staging.mjs';
import { surveyUnderworldEntrance } from '../living-underworld/ordinary-surface-entrance.mjs';
import { UNDERWORLD_REGION_SIDE } from '../living-underworld/worldwide-network.mjs';
import { v6BiomeAt } from '../manual-biomes/v6-balanced-biomes.mjs';
import { stepPlayer } from '../physics.mjs';
import { Pack2LiveWorld } from '../pack2-world.mjs';
import { BODY_HEIGHT, BODY_RADIUS, baseBlock, chunkCoord, collides, worldKey } from '../voxel.mjs';

const entries = new Map();
const nearbyEntries = new Map();
const middleEntries = new Map();
const middleRegions = [[1, 0], [-1, 1]];
const extendedMiddleRegions = [...middleRegions, [0, 1], [1, 1], [2, 0], [0, 2], [1, -1], [-2, 0], [-2, 1], [0, -2]];
const nearbyRegions = [[-1, 0], [0, -1]];
const controller = { collides, stepPlayer };
const stairRegionsPerDungeon = DUNGEON_REGION_SIDE / UNDERWORLD_REGION_SIDE;

export function extendedDungeonRegions(seed) {
  return extendedMiddleRegions.filter(([rx, rz]) =>
    candidateAt(seed, rx * UNDERWORLD_REGION_SIDE, rz * UNDERWORLD_REGION_SIDE));
}

// Compile one initial region once per seed. The cold generation result
// is disposable and is reconstructed before replaying any schema-1 edit.
export function initialAscensionEntrance(world, rawAt) {
  const { seed } = world;
  if (entries.has(seed)) return entries.get(seed);
  const source = {
    naturalAt: (x, y, z) => world.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => world.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => rawAt(x, y, z) !== baseBlock(x, y, z, seed)
  };
  const options = {
    source, sourceId: WORLD_ASCENSION_GENERATOR, controller,
    biomeAt: (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains',
    getPack2State: (x, y, z) => world.environmentWaterState(x, y, z),
    limit: 8
  };
  let cursor = null, result;
  do {
    result = surveyUnderworldEntrance(seed, 0, 0, { ...options, cursor });
    cursor = result.cursor;
  } while (cursor);
  const entrance = result.plan ? indexedEntrance(
    admitEntranceChamber(seed, result.plan, source, options.getPack2State) ?? result.plan.cuts,
    result.plan.openings
  ) : null;
  entries.set(seed, entrance);
  if (entries.size > 4) entries.delete(entries.keys().next().value);
  return entrance;
}

// Search at most two adjacent regions in the fully composed, unedited world.
export function nearbyAscensionEntrance(world, rawAt) {
  const { seed } = world;
  if (nearbyEntries.has(seed)) return nearbyEntries.get(seed);
  const biomeAt = (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains';
  const source = composedEntranceSource(world, rawAt);
  const getPack2State = (x, y, z) => world.environmentWaterState(x, y, z);
  const options = { source, sourceId: world.generationProfile.generator, biomeAt, requiredBiome: 'plains',
    controller, getPack2State, limit: 8 };
  let entrance = null;
  for (const [rx, rz] of nearbyRegions) {
    let cursor = null, result;
    do {
      result = surveyUnderworldEntrance(seed, rx, rz, { ...options, cursor });
      cursor = result.cursor;
    } while (cursor);
    if (!result.plan) continue;
    const plan = result.plan;
    const cuts = admitEntranceChamber(seed, plan, source, getPack2State);
    if (!cuts) continue;
    if ([...cuts].some(key => {
      const [x, y, z] = key.split(',').map(Number);
      return y >= LEGACY_WORLD_MIN_Y && biomeAt(x, z) !== 'plains';
    })) continue;
    entrance = indexedEntrance(cuts, plan.openings);
    break;
  }
  nearbyEntries.set(seed, entrance);
  if (nearbyEntries.size > 4) nearbyEntries.delete(nearbyEntries.keys().next().value);
  return entrance;
}

function composedEntranceSource(world, rawAt) {
  const { seed } = world;
  return {
    naturalAt: (x, y, z) => world.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => world.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => rawAt(x, y, z) !== baseBlock(x, y, z, seed) ||
      world.naturalUnderworldCutAt(x, y, z) || world.shatteredPeaksDiscoveryReserves(x, y, z)
  };
}

function* middleStairSearch(seed, original, extended, expand) {
  for (const [rx, rz] of original) yield { rx, rz, start: 0, stop: extended ? 3 : 1 };
  if (!expand) return;
  for (const [rx, rz] of original) yield { rx, rz, start: 3, stop: 6 };

  const previous = new Set(original.map(([x, z]) => `${x},${z}`));
  const alternatives = [];
  for (let rx = -3; rx <= 3; rx++) for (let rz = -3; rz <= 3; rz++) {
    if (Math.max(Math.abs(rx), Math.abs(rz)) >= 2 && !previous.has(`${rx},${rz}`) &&
        candidateAt(seed, rx * UNDERWORLD_REGION_SIDE, rz * UNDERWORLD_REGION_SIDE)) alternatives.push({ rx, rz });
  }
  alternatives.sort((a, b) => Math.hypot(a.rx, a.rz) - Math.hypot(b.rx, b.rz) || a.rz - b.rz || a.rx - b.rx);
  for (const { rx, rz } of alternatives.slice(0, 6)) yield { rx, rz, start: 0, stop: 3 };

  // A whole 4096-cell dungeon region can lack a source. Only when no nearby
  // region could be tested, try the closest original sources across that boundary.
  if (original.length || alternatives.length) return;
  const adjacent = [];
  for (let rx = -stairRegionsPerDungeon - 1; rx <= stairRegionsPerDungeon; rx++) {
    for (let rz = -stairRegionsPerDungeon - 1; rz <= stairRegionsPerDungeon; rz++) {
      const distance = Math.max(Math.abs(rx + .5), Math.abs(rz + .5));
      if (distance < stairRegionsPerDungeon - .5) continue;
      if (!candidateAt(seed, rx * UNDERWORLD_REGION_SIDE, rz * UNDERWORLD_REGION_SIDE)) continue;
      adjacent.push({ rx, rz, distance: Math.hypot(rx + .5, rz + .5) });
    }
  }
  adjacent.sort((a, b) => a.distance - b.distance || a.rz - b.rz || a.rx - b.rx);
  for (const { rx, rz } of adjacent.slice(0, 6)) yield { rx, rz, start: 0, stop: 3 };
}

export function hasRotatedDungeonRegion(seed) {
  return !middleStairSearch(seed, extendedDungeonRegions(seed), true, true).next().done;
}

// One synchronous search, before edits or candidate cuts are applied. Keep
// the composed, natural and protection readers independent. The walk still
// overlays each candidate's own cuts and executes the original controller.
function surveyRead(read) {
  const cells = new Map();
  return (x, y, z) => {
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y) || !Number.isSafeInteger(z)) return read(x, y, z);
    const key = worldKey(x, y, z);
    if (cells.has(key)) return cells.get(key);
    const value = read(x, y, z);
    if (cells.size >= 32768) cells.clear();
    cells.set(key, value);
    return value;
  };
}

// Use at most one new staircase per profile. Its depth owner windows must
// remain separate from any already generated entrance.
export function middleAscensionEntrance(world, rawAt, priorEntrances, {
  includeDeep = false, includeLowest = false, includeGallery = false, includeNorthGallery = false,
  requireGallery = false, memoizeSurvey = false,
} = {}) {
  const { seed } = world;
  const key = world.generationProfile.generator + ':' + seed;
  if (middleEntries.has(key)) return middleEntries.get(key);
  const source = composedEntranceSource(world, rawAt);
  const composed = new Pack2LiveWorld(world);
  if (memoizeSurvey) {
    source.naturalAt = surveyRead(source.naturalAt);
    source.protectedAt = surveyRead(source.protectedAt);
    composed.get = surveyRead(composed.get.bind(composed));
  }
  const allowRotations = world.generationProfile.generator === WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR;
  const options = { source, sourceId: world.generationProfile.generator,
    biomeAt: (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains',
    getPack2State: (x, y, z) => composed.getPack2State(x, y, z), allowRotations };
  const { ownedCarves, faceGrowth, perChunkFaceGrowth } = GALLERY_CONSTRUCTION_LIMITS;
  const extended = isExtendedDungeonGenerator(world.generationProfile.generator);
  const conflicts = rows => priorEntrances.some(prior => prior.sharesOwnerWindow(rows));
  const existingRegions = extended ? extendedDungeonRegions(seed) : middleRegions;
  const regionCandidates = new Map();
  function qualifyMiddle(rx, rz) {
    const { candidates } = planGeneratedMiddleStairs(composed, rx, rz, options);
    const qualified = [];
    for (const candidate of candidates) {
      if (candidate.cuts.size > ownedCarves) continue;
      const rows = actualGallerySectionCosts(candidate.cuts, source.naturalAt);
      if (rows.some(row => row.faces > perChunkFaceGrowth) || conflicts(rows)) continue;
      const { stagingFaces } = measureMiddleStairStaging(rows);
      if (stagingFaces <= faceGrowth) qualified.push({ candidate, stagingFaces });
    }
    qualified.sort((a, b) => a.stagingFaces - b.stagingFaces);
    return qualified;
  }

  const protectedDescent = (route, cuts) => route
    .filter(({ x, feet, z }) => feet < 0 && cuts.has(worldKey(x, feet, z)))
    .map(({ x, feet, z }) => Object.freeze([x, feet, z]));

  let entrance = null, firstLowest = null;
  // Prior saves take the original search order. Only a refused full route
  // opens another bounded pass through the same physical validators.
  for (const { rx, rz, start, stop } of middleStairSearch(seed, existingRegions, extended, allowRotations && requireGallery)) {
    const key = `${rx},${rz}`;
    if (!regionCandidates.has(key)) regionCandidates.set(key, qualifyMiddle(rx, rz));
    for (const { candidate } of regionCandidates.get(key).slice(start, stop)) {
      const deep = includeDeep ? planGeneratedDeepStair(composed, rx, rz, candidate, source, conflicts, { allowRotations }) : null;
      const lowest = includeLowest && deep ? planGeneratedLowestStair(composed, rx, rz, deep, source, conflicts,
        { alternateShapes: requireGallery, allowRotations }) : null;
      let gallery = includeGallery && lowest ? planGeneratedLowestGallery(composed, rx, rz, lowest, source, conflicts) : null;
      if (!gallery && includeNorthGallery && lowest)
        gallery = planGeneratedLowestGallery(composed, rx, rz, lowest, source, conflicts, true);
      if (requireGallery && !gallery) {
        if (allowRotations && lowest) firstLowest ??= { rx, rz, candidate, lowest };
        continue;
      }
      const descentCells = requireGallery ? protectedDescent(candidate.route, gallery.cuts) : [];
      const retainedRoutes = [];
      if (allowRotations && lowest) {
        retainedRoutes.push(gallery?.route ?? lowest.route);
        // The northern gallery joins the next tread above the lowest landing.
        if (gallery?.join) retainedRoutes.push(lowest.route.slice(0, gallery.join + 1));
      }
      entrance = indexedEntrance(gallery?.cuts ?? lowest?.cuts ?? deep?.cuts ?? candidate.cuts,
        candidate.openings, lowest?.route[0], descentCells, retainedRoutes);
      break;
    }
    if (entrance) break;
  }
  // Reuse one fully checked lowest stair after the established gallery
  // search exhausts. Earlier admitted v120 worlds keep their exact route.
  if (!entrance && firstLowest) {
    const { rx, rz, candidate, lowest } = firstLowest;
    const gallery = planGeneratedWestLowestGallery(composed, rx, rz, lowest, source, conflicts);
    if (gallery) {
      const descentCells = protectedDescent(candidate.route, gallery.cuts);
      entrance = indexedEntrance(gallery.cuts, candidate.openings, lowest.route[0], descentCells, [gallery.route]);
    }
  }
  middleEntries.set(key, entrance);
  if (middleEntries.size > 4) middleEntries.delete(middleEntries.keys().next().value);
  return entrance;
}

// Reserve the body envelope through the retained stairs and gallery, including
// the transitions between steps and the steering room at switchback corners.
function passageClearance(routes) {
  const columns = new Map();
  const halfWidth = BODY_RADIUS + .12;
  for (const route of routes) {
    for (let index = 1; index < route.length; index++) {
      const a = route[index-1], b = route[index];
      const box = [Math.min(a.x,b.x)+.5-halfWidth, Math.min(a.feet,b.feet), Math.min(a.z,b.z)+.5-halfWidth,
        Math.max(a.x,b.x)+.5+halfWidth, Math.max(a.feet,b.feet)+BODY_HEIGHT, Math.max(a.z,b.z)+.5+halfWidth];
      for (let x = Math.floor(box[0]); x <= Math.floor(box[3]); x++) {
        for (let z = Math.floor(box[2]); z <= Math.floor(box[5]); z++) {
          const key = x+','+z;
          if (!columns.has(key)) columns.set(key, []);
          columns.get(key).push(box);
        }
      }
    }
  }
  return collider => {
    for (let x = Math.floor(collider[0]); x <= Math.floor(collider[3]); x++) {
      for (let z = Math.floor(collider[2]); z <= Math.floor(collider[5]); z++) {
        const boxes = columns.get(x+','+z);
        if (boxes?.some(box => [0,1,2].every(axis => collider[axis] < box[axis+3] && collider[axis+3] > box[axis])))
          return true;
      }
    }
    return false;
  };
}

function indexedEntrance(cuts, openings, landing, descentCells = [], retainedRoutes = []) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  const surfaceColumns = new Set();
  for (const key of cuts) {
    const cell = key.split(',').map(Number);
    if (cell[1] >= 3) surfaceColumns.add(cell[0] + ',' + cell[2]);
    for (let axis = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis], cell[axis]);
      high[axis] = Math.max(high[axis], cell[axis]);
    }
  }
  return Object.freeze({
    lowestLanding: landing ? Object.freeze([landing.x, landing.feet, landing.z]) : null,
    descentCells: Object.freeze(descentCells),
    passageIntersects: retainedRoutes.length ? passageClearance(retainedRoutes) : null,
    cutKeys: () => cuts.values(),
    cutsAt: (x, y, z) => x >= low[0] && x <= high[0] && y >= low[1] && y <= high[1] &&
      z >= low[2] && z <= high[2] && cuts.has(worldKey(x, y, z)),
    // A five-owner window can span four chunk steps. The one-cell face
    // halo of the old cut can affect one further owner.
    sharesOwnerWindow: rows => rows.some(({ cx, cz }) =>
      cx >= chunkCoord(low[0]) - 5 && cx <= chunkCoord(high[0]) + 5 &&
      cz >= chunkCoord(low[2]) - 5 && cz <= chunkCoord(high[2]) + 5),
    opensAt: (x, z) => openings.has(x + ',' + z),
    surfaceCutsAt: (x, z) => surfaceColumns.has(x + ',' + z)
  });
}
