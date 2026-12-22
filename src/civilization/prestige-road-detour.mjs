import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { baseBlock, worldKey } from '../voxel.mjs';
import { physicalCellY } from '../world-height.mjs';
import { inSettlementSiteRegion, previewSettlementEntranceCuts } from './settlement-entrance-cuts.mjs';
import { createRegionalBearingReader, readSettlementPlotBearing, settlementBiomeAt, settlementCellProtected,
  settlementRegionAt } from './site-discovery.mjs';
import { inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';
import { scanVillageConnection, verifyPavedVillageConnections } from './village-connection.mjs';
import { prepareCityRoad, prepareTownRoad, prepareVillageRoad, VILLAGE_ROAD_PAVING_ID } from './village-road.mjs';

export const prepareRoad = { village: prepareVillageRoad, town: prepareTownRoad, city: prepareCityRoad };
export const maxRoadPoints = 45; // Existing reviewed-road ceiling.
export const maxAlternateAnchors = 4;
const maxNetworkCells = 2048;
const maxCachedColumns = 8192;
const sides = [[1, 0], [0, -1], [-1, 0], [0, 1]];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const reach = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]);
export const point = at => Array.isArray(at) && at.length === 3 && at.every(Number.isSafeInteger) && physicalCellY(at[1]);
// A final connector runs from the authored threshold to the retained cobble.
// Count the straight recessed treads, then each approach edge (including bends).
// The last approach point is also road point zero. Count it only once.
export const maxBuildingConnectorSteps = 50;
export function connectorRoadPointLimit(contract, approach) {
  // Distance to the footprint edge is invariant under a turn. The receiver
  // verifies this straight prefix and each cardinal approach step separately.
  const { at: [x, , z], facing } = contract.entrances[0];
  const [width, , depth] = contract.dimensions;
  const inset = { north: z, south: depth - 1 - z, west: x, east: width - 1 - x }[facing];
  return maxBuildingConnectorSteps - inset - approach.length + 1;
}

const dryRoadRegion = (world, site, x, z) => inSettlementSiteRegion(site, x, z) &&
  settlementBiomeAt(x, z, world.seed) === site.biome;
const paved = (world, x, feet, z) => world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID &&
  world.getPack2State?.(x, feet - 1, z)?.id === VILLAGE_ROAD_PAVING_ID;

export function endpointConflict(world, site, at, retained, reservedAt, roadBiomeAllowed) {
  if (!point(at) || (!dryRoadRegion(world,site,at[0],at[2]) && !(inSettlementSiteRegion(site,at[0],at[2]) && roadBiomeAllowed?.(at[0],at[2])===true)))
    return { kind: 'road-endpoint', reason: 'unreviewed-road-endpoint', at };
  const [x, feet, z] = at;
  if (retained && !paved(world, x, feet, z))
    return { kind: 'road-endpoint', reason: 'missing-reviewed-road-socket', at };
  // A retained cobble legitimately owns its floor row. Every endpoint still
  // owes owner clearance, and its feet and head must clear terrain protection.
  for (const y of [feet - 1, feet, feet + 1]) {
    if (reservedAt(x, y, z) !== false ||
        ((!retained || y >= feet) && settlementCellProtected(world, x, y, z)))
      return { kind: 'road-endpoint', reason: 'protected-road-endpoint', at: [x, y, z] };
  }
}

// The inspector names every historical source at a cell. Live biome profiles
// suppress some of them, so a name alone does not show what stands there now.
const sourceReasons = new Set(['district-feature', 'legacy-landmark', 'generated-cave']);
const constructionLayers = ['manual14', 'pack3', 'pack5'];
const standingPlans = new WeakMap();

function standingSource(base, [x, y, z]) {
  const district = base.liveDistrictAt(x, z);
  const plans = [...district.trees, ...Object.values(district)].filter(plan => Array.isArray(plan?.cells) &&
    plan.cells.some(([a, b, c]) => a === x && b === y && c === z));
  for (const plan of plans) {
    // A standing feature keeps its whole plan, including any reskinned floor.
    if (!standingPlans.has(plan))
      standingPlans.set(plan, plan.cells.some(([a, b, c, id]) => base.naturalAndLandmarkBlock(a, b, c) === id));
    if (standingPlans.get(plan)) return true;
  }
  const source = district.get(x, y, z, base.legacyBlockAt(x, y, z));
  return source !== baseBlock(x, y, z, base.seed) && base.naturalAndLandmarkBlock(x, y, z) === source;
}

/** Name the protected source that one new or replaced paver would overwrite.
 * Crossing a cell without paving it is not a write and never asks here. The
 * stock paving guards own saved edits, reservations and construction layers;
 * this adds the named natural sources whose floor they read as plain ground.
 */
export function pavingProtection(world, at) {
  const observed = inspectTerrainPreparationCell(world, at, 'cut', { knownEmptyOwners: constructionLayers });
  if (observed.ok || !same(observed.at, at)) return null;
  if (!sourceReasons.has(observed.reason)) return observed.reason;
  try {
    return standingSource(world.base ?? world, at) ? observed.reason : null;
  } catch {
    return observed.reason;
  }
}

/** Read-only road planner for one world revision. The doorway feet and every
 * road anchor are fixed inputs. The planner only chooses the ground between
 * them, and returns proposals without any write capability. Its cached reads
 * belong to the revision it opened on; after any edit it only refuses.
 */
export function createPrestigeRoadPlanner({ world, site, reservedAt, isCurrent = () => true }) {
  const counts = { routes: 0, searches: 0, walks: 0, columnRequests: 0, columnReads: 0, ownerReads: 0, stepWalks: 0, milliseconds: 0 };
  const revision = createMobSourceRevision(world), opened = revision();
  const live = () => revision() === opened && isCurrent();
  const { regionX, regionZ } = settlementRegionAt(site.center[0], site.center[2]);
  const bearings = createRegionalBearingReader(world, regionX, regionZ, site.biome, (...args) => {
    counts.columnReads++;
    return readSettlementPlotBearing(...args);
  });
  const closed = new Map(), owners = new Map();
  const remember = (cache, key, read) => {
    if (cache.has(key)) return cache.get(key);
    const value = read();
    if (cache.size < maxCachedColumns) cache.set(key, value);
    return value;
  };
  const refuse = (reason, at) => ({ ok: false, reason, ...(at && { at }) });

  const protectedFloor = ([x, feet, z]) => remember(owners, worldKey(x, feet, z), () => {
    counts.ownerReads++;
    return pavingProtection(world, [x, feet - 1, z]);
  });

  function connect(start, end, bounds, lane = []) {
    return boundedConnect(start, end, bounds, lane, maxRoadPoints);
  }

  function boundedConnect(start, end, bounds, lane, pointLimit) {
    const started = performance.now();
    try {
      return plan(start, end, bounds, lane, pointLimit);
    } finally {
      counts.milliseconds += performance.now() - started;
    }
  }

  function plan(start, end, bounds, lane, pointLimit) {
    counts.routes++;
    if (!live()) return refuse('stale-road-revision');
    if (same(start, end)) return refuse('road-already-joined', end);
    const conflict = endpointConflict(world, site, start, false, reservedAt) ??
      endpointConflict(world, site, end, true, reservedAt);
    if (conflict) return refuse(conflict.reason, conflict.at);
    if (reach(start, end) >= pointLimit) return refuse('road-beyond-bound', end);
    // Paving the reviewed doorway lane would change its approved feet.
    const keep = new Set(lane.map(([x, , z]) => x + ',' + z));
    const read = bearings();
    function bearingColumnAt(x, z) {
      if (x === end[0] && z === end[2]) return { topY: end[1] - 1, id: VILLAGE_ROAD_PAVING_ID };
      counts.columnRequests++;
      return read(world, x, z, site.biome);
    }
    function reserved(x, z) {
      const at = [x, 0, z];
      // No route within the point ceiling can use a column outside this ellipse.
      if (reach(start, at) + reach(at, end) >= pointLimit) return true;
      if (x >= bounds.min[0] && x < bounds.max[0] && z >= bounds.min[2] && z < bounds.max[2] ||
          keep.has(x + ',' + z)) return true;
      return remember(closed, x + ',' + z, () => {
        if (!dryRoadRegion(world, site, x, z)) return true;
        const bearing = bearingColumnAt(x, z);
        return !bearing || Boolean(bearing.water) ||
          Boolean(endpointConflict(world, site, [x, bearing.topY + 1, z], false, reservedAt));
      });
    }
    function search(canUseStep) {
      counts.searches++;
      const scan = scanVillageConnection(world, site, start, end, reserved, { bearingColumnAt, isCurrent: live, canUseStep });
      let step = scan.next();
      while (!step.done) {
        if (step.value === 'route-walk') counts.walks++;
        step = scan.next();
      }
      if (!step.value) return refuse(live() ? 'no-legal-detour' : 'stale-road-revision');
      const { route, forward, reverse } = step.value;
      if (!same(route.at(-1), end) || route.length < 3 || route.length > pointLimit) return refuse('road-beyond-bound', end);
      if (!forward.ok || !reverse.ok) return refuse('native-walk-refused');
      const road = prepareRoad[site.classification](world, { site, routes: [route], reserved, retainNaturalApproaches: true });
      if (!road) return refuse('stock-road-refused');
      const foreign = road.cells.find(({ at: [x, y, z] }) => protectedFloor([x, y + 1, z]));
      if (foreign) {
        const [x, y, z] = foreign.at;
        return { ...refuse('protected-paving', foreign.at), protection: protectedFloor([x, y + 1, z]) };
      }
      // Walk the proposed cobble height in both directions on a projection.
      const pavers = new Map(road.cells.map(({ at, state }) => [worldKey(...at), state]));
      const preview = previewSettlementEntranceCuts(world, new Set());
      const walked = verifyPavedVillageConnections({ ...preview,
        get: (x, y, z) => pavers.get(worldKey(x, y, z))?.id ?? world.get(x, y, z),
        getPack2State: (x, y, z) => pavers.get(worldKey(x, y, z)) ?? world.getPack2State?.(x, y, z) ?? null,
      }, [route]);
      return walked.ok ? { ok: true, route, cells: road.cells } : refuse('paved-walk-refused');
    }
    const direct = search();
    if (!['native-walk-refused', 'protected-paving'].includes(direct.reason)) return direct;
    // The stock search names one obstruction at a time and stops after four.
    // Repeat it with ownership and the native two-way step proven per column.
    return search((from, to) => {
      if (!same(to, end) && protectedFloor(to)) return false;
      counts.stepWalks++;
      return verifyPavedVillageConnections(world, [[from, to]]).ok;
    });
  }

  // An alternate is usable only on the same standing cobble network as the
  // reviewed anchor. Its owner review alone does not prove a connected road.
  function joined(anchor, targets) {
    const found = new Set(), wanted = new Set(targets.map(at => worldKey(...at)));
    if (!point(anchor) || !paved(world, ...anchor)) return found;
    const queue = [anchor], seen = new Set([worldKey(...anchor)]);
    for (let index = 0; index < queue.length && found.size < wanted.size; index++) {
      const [x, feet, z] = queue[index], key = worldKey(x, feet, z);
      if (wanted.has(key)) found.add(key);
      for (const [dx, dz] of sides) for (const dy of [0, 1, -1]) {
        const next = [x + dx, feet + dy, z + dz], id = worldKey(...next);
        if (seen.has(id) || seen.size >= maxNetworkCells || !paved(world, ...next)) continue;
        seen.add(id);
        queue.push(next);
      }
    }
    return found;
  }

  /** Yield the reviewed anchor first, then alternates by shortest legal road.
   * A caller stops as soon as one proposal passes its full preflight. */
  function* roads({ approach, roadAnchor, reviewedRoadAnchors }, bounds, trials = [], contract) {
    const start = approach.at(-1);
    const pointLimit = contract ? connectorRoadPointLimit(contract, approach) : maxRoadPoints;
    function attempt(anchor) {
      const { route, cells, ...result } = boundedConnect(start, anchor, bounds, approach.slice(0, -1), pointLimit);
      trials.push({ anchor, ...result, ...(route && { routePoints: route.length }) });
      return route && { anchor, road: { route, cells } };
    }
    const reviewed = attempt(roadAnchor);
    if (reviewed) yield reviewed;
    if (!Array.isArray(reviewedRoadAnchors) || !reviewedRoadAnchors.length ||
        endpointConflict(world, site, start, false, reservedAt)) return;
    if (reviewedRoadAnchors.length > maxAlternateAnchors || !reviewedRoadAnchors.every(point)) {
      trials.push(refuse('invalid-reviewed-road-anchors'));
      return;
    }
    const alternates = [...new Map(reviewedRoadAnchors.map(at => [worldKey(...at), at])).values()]
      .filter(at => !same(at, roadAnchor));
    const network = joined(roadAnchor, alternates);
    const pending = alternates.filter(at => {
      if (network.has(worldKey(...at))) return true;
      trials.push({ anchor: at, ...refuse('unproven-road-connection', at) });
      return false;
    }).sort((a, b) => reach(start, a) - reach(start, b));
    const ready = [];
    while (pending.length || ready.length) {
      while (pending.length && (!ready.length || reach(start, pending[0]) + 1 < ready[0].road.route.length)) {
        const found = attempt(pending.shift());
        if (found) ready.push(found);
        ready.sort((a, b) => a.road.route.length - b.road.route.length);
      }
      if (ready.length) yield ready.shift();
    }
  }

  return { connect, roads, report: () => ({ ...counts }) };
}
