import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite, readSettlementBearingColumn, settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareCityServicePlacement, surveyCityServicePlot } from '../../src/civilization/village-plot.mjs';
import { pavedRoadPosition } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillage, inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, directory, cityStage, output, ...extra] = process.argv.slice(2);
assert.ok(builder && directory && cityStage && !extra.length,
  'Pass the pinned Builder checkout, bounded schoolhouse artifact directory, exact city stage and optional output path.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ builderHead, inherited, eager }, { createPlacementContract, planBuildingPlacement }, { hearthsDoorCrossing },
  { validateBlueprint }, manifest, { paved: record }, city] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), load('src/building-pool/roadmap-4b/schema.mjs'),
  read(resolve(directory, 'manifest.json')), read(cityStage), read(new URL('v323-seed42-twenty-building-city-native.json', archive)),
]);
const id = 'r4:schoolhouse:desert:medium:01', meta = inherited.get(id);
const source = eager.find(row => row.canonicalId === id);
const loadBounded = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead,
  readBytes: path => readFile(resolve(directory, path)) });
const blueprint = await loadBounded({ ...source, sourceSelection: 'bounded' });
assert.equal(sha(JSON.stringify(blueprint)), meta.sourceVersion);
validateBlueprint(blueprint);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: meta.sourceVersion }), null);
assert.equal(sha(record), city.native.paved.stageSha256);
const { scope } = city;
const { stage } = openVillagePlacementStage(record, scope);
assert.equal(sha(JSON.stringify(stage.staged)), city.pavedSaveSha256);
const world = await inspectSavedVillageStage(record, world => world);
const natural = new Pack2LiveWorld(new FourRegionWorld(scope.seed, fourRegionProfile(scope.seed, scope.generator)));
const site = discoverSettlementSite(natural, -9, -10);
assert.deepEqual(site, city.site);
assert.ok(site?.id === scope.site && site.classification === 'city');

const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const facings = Object.keys(directions);
const entries = blueprint.openings.filter(row => row.kind === 'entrance');
assert.equal(entries.length, 1);
assert.equal(entries[0].facing, 'north');
const materials = blueprint.dependencies.map(({ ref }) => {
  const physical = resolveManualFivePackAsset(ref);
  assert.equal(physical.sourcePack, 4);
  return { ref, numericId: physical.numericId, support: physical.supportPolicy };
});
const entrances = entries.map(({ at, facing }) => ({ at, facing, road: true }));
const foundations = blueprint.cells.filter(cell => cell.role === 'foundation').map(({ at: [x, , z] }) => [x, z]);
const contract = createPlacementContract({ canonicalId: id, sourceVersion: meta.sourceVersion, dimensions: blueprint.bounds,
  orientations: [0, 1, 2, 3], foundations, entrances, surfaceKinds: ['desert'], setbacks: 1,
  maxFoundationDepth: 4, maxFoundationCells: foundations.length * 4, maxSurfaceRise: 4 });

const [width, height, depth] = blueprint.bounds;
const overlay = {
  original: { id, footprint: { width, height, depth }, walkable: blueprint.navigation.map(({ at }) => at),
    portals: entries.map(({ at }) => ({ at, from: 'outside', passable: true })) },
  staticPlacements: blueprint.cells.map(cell => ({ ...cell, orientation: cell.facing })),
  doors: blueprint.openings.filter(row => row.plannedClosure).map(({ at, kind, facing, plannedClosure }) => {
    assert.equal(plannedClosure, 'pack2:020');
    const [x, y, z] = at, yaw = facings.indexOf(facing);
    return { portalAt: at, from: kind === 'entrance' ? 'outside' : 'inside',
      cells: [at, [x, y + 1, z]], axis: directions[facing], yaw, openOffset: yaw < 2 ? .1 : -.1, asset: plannedClosure };
  }),
};
const key = (x, z) => x + ',' + z;
const base = world.save(), pack2 = world.pack2Snapshot();
const occupied = new Set([...base.edits, ...pack2.cells].map(([x, , z]) => key(x, z)));
const footprints = stage.plots.map(({ canonicalId, origin: [x, , z], turns }) => {
  const [width, , depth] = inherited.get(canonicalId).dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  return (px, pz) => px >= x && px < x + w && pz >= z && pz < z + d;
});
const [cx, , cz] = site.center;
const size = 640, edge = size + 1;
const minX = Math.max(-9 * 768, Math.min(cx - size / 2, -8 * 768 - size));
const minZ = Math.max(-10 * 768, Math.min(cz - size / 2, -9 * 768 - size));
const outside = (x, z) => x < minX || x >= minX + size || z < minZ || z >= minZ + size;
const reserved = (x, z) => outside(x, z) || occupied.has(key(x, z)) || footprints.some(overlaps => overlaps(x, z));
const heights = new Int16Array(size * size), terrainMaterials = new Uint16Array(heights.length);
const usable = new Int32Array(edge * edge);
for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
  const wx = minX + x, wz = minZ + z;
  const column = !reserved(wx, wz) && settlementBiomeAt(wx, wz, scope.seed) === site.biome ?
    readSettlementBearingColumn(world, wx, wz) : null;
  const dry = column && !column.water;
  if (dry) {
    heights[z * size + x] = column.topY;
    terrainMaterials[z * size + x] = column.id;
  }
  const index = (z + 1) * edge + x + 1;
  usable[index] = usable[index - 1] + usable[index - edge] - usable[index - edge - 1] + Number(Boolean(dry));
}
function bearingColumnAt(x, z) {
  if (outside(x, z)) return null;
  const index = (z - minZ) * size + x - minX;
  return terrainMaterials[index] ? { topY: heights[index], id: terrainMaterials[index] } : null;
}
const candidates = [];
const margin = contract.setbacks * 2;
for (const [w, d] of [[width + margin, depth + margin], [depth + margin, width + margin]]) {
  for (let z = 0; z <= size - d; z += 4) for (let x = 0; x <= size - w; x += 4) {
    const end = (z + d) * edge + x + w;
    if (usable[end] - usable[end - w] - usable[z * edge + x + w] + usable[z * edge + x] !== w * d) continue;
    let min = Infinity, max = -Infinity;
    for (let pz = z; pz < z + d; pz++) for (let px = x; px < x + w; px++) {
      const top = heights[pz * size + px];
      min = Math.min(min, top);
      max = Math.max(max, top);
    }
    const center = [minX + x + Math.floor(w / 2), max + 1, minZ + z + Math.floor(d / 2)];
    candidates.push({ center, rise: max - min, distance: Math.abs(center[0] - cx) + Math.abs(center[2] - cz) });
  }
}
candidates.sort((a, b) => a.rise - b.rise || a.distance - b.distance);
const centers = [];
for (const { center } of candidates) {
  if (centers.every(point => Math.abs(point[0] - center[0]) + Math.abs(point[2] - center[2]) >= 48)) centers.push(center);
  if (centers.length === 8) break;
}
// Join the existing road through a naturally walkable neighboring column.
const joins = new Map();
for (const { at: [x, y, z] } of stage.road) for (const [dx, dz] of Object.values(directions)) {
  const nx = x + dx, nz = z + dz, coordinate = key(nx, nz);
  if (joins.has(coordinate) || reserved(nx, nz)) continue;
  const column = bearingColumnAt(nx, nz);
  if (!column || Math.abs(column.topY - y) > 1) continue;
  const natural = { x: nx, feet: column.topY + 1, z: nz };
  const paved = pavedRoadPosition(world, x, y + 1, z);
  if (traverseRetainedDescent(world, [paved, natural]).ok &&
      traverseRetainedDescent(world, [natural, paved]).ok) joins.set(coordinate, {
    neighbor: [nx, natural.feet, nz], paving: [x, y + 1, z],
  });
}
assert.ok(joins.size > 0);
let link, rejectedEntrance = 0, rejectedLink = 0;
const entranceRefusals = [];
// This source has no outdoor threshold. The service approach begins one
// column from the facade and can support the original two-block-high floor.
const report = surveyCityServicePlot(world, site, contract, planBuildingPlacement, {
  centers, radius: 12, stride: 2, isReserved: reserved, bearingColumnAt,
  acceptPlacement(candidate) {
    if (!probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing, reason => {
      if (entranceRefusals.length < 3) entranceRefusals.push({ origin: candidate.plan.origin,
        turns: candidate.plan.turns, approach: candidate.approaches[0], reason });
    })) {
      rejectedEntrance++;
      return false;
    }
    const end = candidate.approaches[0].at(-1), own = hearthPlotReservation(candidate);
    const distance = ([x, , z]) => Math.abs(x - end[0]) + Math.abs(z - end[2]);
    const anchors = [...joins.values()].filter(({ neighbor: [x, , z] }) => !own(x, z))
      .sort((a, b) => distance(a.neighbor) - distance(b.neighbor));
    for (const { neighbor, paving } of anchors.slice(0, 16)) {
      const route = findVillageConnection(world, site, neighbor, end, (x, z) => reserved(x, z) || own(x, z), { bearingColumnAt });
      if (route?.forward.ok && route.reverse.ok) {
        link = [paving, ...route.route];
        return true;
      }
    }
    rejectedLink++;
    return false;
  },
});
const { candidate, attempts, refusals } = report;
assert.ok(candidate, JSON.stringify({ attempts, refusals, rejectedEntrance, rejectedLink,
  completeFootprints: candidates.length, walkableRoadJoins: joins.size, entranceRefusals }));
let fixture;
const replay = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256: city.native.paved.stageSha256,
  seed: scope.seed, site, additions: [{ blueprint, contract, candidate, reserved, links: [{ route: link }] }],
  planBuildingPlacement, buildHearthsDoorSuccessor: () => overlay, hearthsDoorCrossing, preparePlot: prepareCityServicePlacement,
  extension: 'seed42-schoolhouse', measureStage: true, captureStage: stage => { fixture = stage; } });
assert.equal(replay.schema, 1);
assert.equal(replay.priorConstructionRetained, true);
assert.deepEqual(world.save(), base);
const originalRoutes = new Map(blueprint.navigation.map(({ at }) => [at.join(','), at]));
const { at, playerAt } = housePositions(overlay, candidate.plan);
const pathByPosition = new Map();
const queue = [entries[0].at];
pathByPosition.set(queue[0].join(','), null);
for (let index = 0; index < queue.length; index++) {
  const [x, y, z] = queue[index];
  for (const [dx, dz] of Object.values(directions)) {
    const next = [x + dx, y, z + dz];
    if (!originalRoutes.has(next.join(',')) || pathByPosition.has(next.join(','))) continue;
    pathByPosition.set(next.join(','), queue[index]);
    queue.push(next);
  }
}
const doorsAt = new Map(overlay.doors.map(door => [door.portalAt.join(','), door]));
const materialIds = new Map(materials.map(row => [row.ref, row.numericId]));
const fixtures = overlay.staticPlacements.filter(({ asset }) => materialIds.has(asset))
  .map(({ at: position, asset }) => ({ at: at(position), id: materialIds.get(asset) }));
function verifyRoom(world, { kind, access }) {
  assert.ok(pathByPosition.has(access.join(',')), kind + ' lacks its original navigation route');
  const route = [];
  for (let current = access; current; current = pathByPosition.get(current.join(','))) {
    const door = doorsAt.get(current.join(','));
    const box = door && hearthsDoorCrossing(door);
    const point = box ? [(box[0] + box[3]) / 2, box[1], (box[2] + box[5]) / 2] :
      [current[0] + .5, current[1], current[2] + .5];
    const [x, feet, z] = playerAt(point);
    route.push({ x: x - .5, feet, z: z - .5 });
  }
  const forward = traverseRetainedDescent(world, route.toReversed());
  const reverse = traverseRetainedDescent(world, route);
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ kind, forward, reverse }));
  return { kind, entranceToRoom: route.length, forward: forward.reached, reverse: reverse.reached };
}
const rooms = await inspectSavedVillage(fixture, reopened => {
  for (const { at, id } of fixtures) assert.equal(reopened.manual14Layer.get(at)?.numericId, id);
  return blueprint.spaces.map(space => verifyRoom(reopened, space));
});
const { stage: extended } = openVillagePlacementStage(fixture.record, scope);
assert.equal(extended.plots.length, stage.plots.length + 1);
if (output) await writeFile(output, JSON.stringify({ ...fixture, scope }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, sourceVersion: meta.sourceVersion,
  school: blueprint.provenance.originalPlan, originalAssetOwners: materials, attempts, refusals,
  surveyedColumns: size ** 2, completeNaturalFootprints: candidates.length, walkableRoadJoins: joins.size,
  rejectedEntrance, rejectedLink, existingRoadConnection: link,
  origin: candidate.plan.origin, turns: candidate.plan.turns, rooms, fixtures,
  stockEntrance: { anchor: candidate.plan.entrances[0], from: fixture.access.from },
  saveSha256: sha(JSON.stringify(extended.staged)), replay, productionAdmitted: false }, null, 2));
