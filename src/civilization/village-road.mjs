import { groundCell, groundShape } from '../block-packs/pack-2/ground.mjs';
import { isWorldAscensionGenerator } from '../environment-ground.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { STEP_HEIGHT } from '../physics.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { readSettlementBearingColumn, settlementBiomeAt } from './site-discovery.mjs';

export const VILLAGE_ROAD_PAVING_ID = 71;
const highestCobble = Math.max(...groundShape(VILLAGE_ROAD_PAVING_ID).boxes.map(box => box[4]));

export function canStepFromPaving(pavedFeet, approachFeet) {
  return approachFeet - (pavedFeet - 1 + highestCobble) <= STEP_HEIGHT;
}

/** Plan a paved connection between the existing, separately protected approaches. */
export function prepareVillageRoad(world, options) {
  return prepareRoadNetwork(world, options, 'village');
}

export function prepareTownRoad(world, options) {
  return prepareRoadNetwork(world, options, 'town');
}

function prepareRoadNetwork(world, { site, route, routes, reserved, retainNaturalApproaches = false }, classification) {
  if (routes === undefined) return prepareSettlementRoad(world, site, route, reserved, classification);
  if (route !== undefined || !Array.isArray(routes) || !routes.length) return null;
  const paths = Array.from(routes, path => prepareSettlementRoad(world, site, path, reserved, classification, retainNaturalApproaches));
  if (paths.some(path => !path) || !connectedRoadRoutes(routes)) return null;

  // One native paving cell owns each junction. Keep the first route's
  // orientation at shared cells so adding a branch preserves the main street.
  const cells = new Map();
  for (const path of paths) for (const cell of path.cells) {
    const key = cell.at.join(',');
    if (!cells.has(key)) cells.set(key, cell);
  }
  if (retainNaturalApproaches) preserveApproachTransitions(cells, routes);
  if (!cells.size) return null;
  return Object.freeze({ cells: Object.freeze([...cells.values()]),
    sameRevision: () => paths.every(path => path.sameRevision()),
    isCurrent: () => paths.every(path => path.isCurrent()),
  });
}

export function prepareCityRoad(world, { site, route, reserved }) {
  return prepareSettlementRoad(world, site, route, reserved, 'city');
}

// All reaches of a junction share one cobble decision. Starting from the
// natural approaches, leave any neighboring lower step that paving would
// put beyond the existing controller limit at its native height.
function preserveApproachTransitions(paving, routes) {
  const key = ([x, feet, z]) => [x, feet - 1, z].join(',');
  const neighbors = new Map(), natural = new Map();
  for (const route of routes) {
    for (const endpoint of [route[0], route.at(-1)]) {
      natural.set(key(endpoint), endpoint);
      paving.delete(key(endpoint));
    }
    for (const [i, current] of route.entries()) {
      const currentKey = key(current);
      if (!neighbors.has(currentKey)) neighbors.set(currentKey, []);
      if (i > 0) neighbors.get(currentKey).push(route[i - 1]);
      if (i + 1 < route.length) neighbors.get(currentKey).push(route[i + 1]);
    }
  }
  // Map iteration includes entries added below. Each deleted cobble contributes
  // another natural step and can only be deleted once.
  for (const [currentKey, current] of natural) {
    for (const next of neighbors.get(currentKey)) {
      const nextKey = key(next);
      if (!canStepFromPaving(next[1], current[1]) && paving.delete(nextKey)) natural.set(nextKey, next);
    }
  }
}

function connectedRoadRoutes(routes) {
  const connected = new Set(routes[0].map(point => point.join(',')));
  const remaining = routes.slice(1).map(route => route.map(point => point.join(',')));
  while (remaining.length) {
    const next = remaining.findIndex(route => route.some(point => connected.has(point)));
    if (next < 0) return false;
    for (const point of remaining.splice(next, 1)[0]) connected.add(point);
  }
  return true;
}

function prepareSettlementRoad(world, site, route, reserved, classification, deferApproachTransitions = false) {
  const base = world.base ?? world;
  if (!isWorldAscensionGenerator(base.generationProfile?.generator) || site?.classification !== classification ||
      typeof reserved !== 'function' || !Array.isArray(route) || route.length < 3 ||
      !route.every(point => Array.isArray(point) && point.length === 3 && point.every(Number.isSafeInteger))) return null;

  const path = route.map(point => [...point]);
  if (new Set(path.map(([x, , z]) => x + ',' + z)).size !== path.length ||
      path.slice(1).some(([x, feet, z], i) => Math.abs(x - path[i][0]) + Math.abs(z - path[i][2]) !== 1 ||
        Math.abs(feet - path[i][1]) > 1)) return null;
  // A natural one-block step can become too high when the lower block is paved.
  if (!deferApproachTransitions && (!canStepFromPaving(path[1][1], path[0][1]) ||
      !canStepFromPaving(path.at(-2)[1], path.at(-1)[1]))) return null;

  const endpoints = [path[0], path.at(-1)];
  const revision = createMobSourceRevision(world), expectedRevision = revision();
  const sameRevision = () => revision() === expectedRevision;
  function read() {
    // Existing approaches can have placed support, so check the controller's
    // standing body directly instead of requiring unedited bearing terrain.
    if (!endpoints.every(([x, feet, z]) => !collides(world, x + .5, feet, z + .5) &&
        collides(world, x + .5, feet - .002, z + .5))) return null;
    const cells = [];
    for (let i = 1; i < path.length - 1; i++) {
      const [x, feet, z] = path[i], y = feet - 1;
      if (reserved(x, z) || settlementBiomeAt(x, z, base.seed) !== site.biome) return null;
      const column = readSettlementBearingColumn(world, x, z);
      if (column?.topY !== y || column.water) return null;
      const state = groundCell(VILLAGE_ROAD_PAVING_ID, path[i + 1][0] === x ? 0 : 1);
      cells.push(Object.freeze({ at: Object.freeze([x, y, z]), prior: column.id, state }));
    }
    return sameRevision() ? Object.freeze(cells) : null;
  }
  const cells = read();
  if (!cells) return null;
  return Object.freeze({ cells, sameRevision, isCurrent() {
    return sameRevision() && JSON.stringify(read()) === JSON.stringify(cells);
  } });
}

// Call only on a fresh staged world. The placement owner publishes the two
// native save owners after the whole road has been applied successfully.
export function paveVillageRoad(world, cells) {
  if (!cells.every(({ at, prior }) => world.get(...at) === prior)) return false;
  for (const { at, state } of cells) {
    if (!world.set(...at, BLOCK.AIR) || !world.placePack2(...at, state.id, state)) return false;
  }
  return true;
}
