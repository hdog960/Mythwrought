import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { prepareHearthCityCohort } from '../../src/civilization/cohort-placement.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite, readSettlementBearingColumn, settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance, replaySurveyedSettlement } from './village-plot-replay.mjs';

const [builder, wallPath, stageFlag, ...extra] = process.argv.slice(2);
const stagePath = stageFlag?.startsWith('--stage=') && stageFlag.slice(8);
assert.ok(builder && wallPath && !extra.length && (!stageFlag || stagePath),
  'Pass the pinned Builder and regenerated wall stage, with optional --stage=PATH.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, { createHearthFixtureContract },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, { placement: wallRecord }, wallProof] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), read(wallPath),
  read(new URL('v318-duneclasp-city-native.json', archive)),
]);
const city = await inspectSavedVillageStage(wallRecord, (world, priorSave) => ({ world, priorSave }));
const { world, priorSave } = city;
const { scope, origin: [wallX, , wallZ] } = wallProof;
assert.equal(builderHead, wallProof.builderHead);
assert.equal(sha(JSON.stringify(priorSave)), wallProof.constructionSha256);
const [rx, rz] = scope.site.split(':').slice(-2).map(Number);
const site = discoverSettlementSite(world, rx, rz);
assert.ok(site?.id === scope.site && site.classification === 'city' && site.biome === 'desert');

// Survey a bounded interior district. Keep every original wall construction
// column reserved, including the perimeter's two approach assemblies.
const minX = wallX + 25, minZ = wallZ + 23, width = 348, depth = 338;
const key = (x, z) => x + ',' + z;
const original = world.save();
const occupiedWall = new Set(original.edits.map(([x, , z]) => key(x, z)));
for (const [x, , z] of world.pack2Snapshot().cells) occupiedWall.add(key(x, z));
const beyondDistrict = (x, z) => x < minX || x >= minX + width || z < minZ || z >= minZ + depth || occupiedWall.has(key(x, z));
const bearings = new Map();
function bearingColumnAt(x, z) {
  const coordinate = key(x, z);
  if (!bearings.has(coordinate)) bearings.set(coordinate,
    settlementBiomeAt(x, z, world.seed) === site.biome ? readSettlementBearingColumn(world, x, z) : null);
  return bearings.get(coordinate);
}
const edge = width + 1;
const usable = new Int32Array(edge * (depth + 1)), height = new Int16Array(width * depth);
for (let z = 0; z < depth; z++) for (let x = 0; x < width; x++) {
  const column = bearingColumnAt(minX + x, minZ + z);
  const bearing = column && !column.water;
  if (bearing) height[z * width + x] = column.topY;
  const corner = (z + 1) * edge + x + 1;
  usable[corner] = usable[corner - 1] + usable[corner - edge] - usable[corner - edge - 1] + Number(Boolean(bearing));
}
const plots = [], links = [], reservations = [], surveyed = [], road = new Map();
const reserved = (x, z) => beyondDistrict(x, z) || reservations.some(covers => covers(x, z));
const cityFootprintReserved = (x, z) => reserved(x, z) || road.has(key(x, z));
const distance = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]);
function terrainCenters(contract) {
  const [w, , d] = contract.dimensions;
  const inset = 2 * contract.setbacks;
  const shapes = new Map(contract.orientations.map(turn => {
    const shape = (turn % 2 ? [d, w] : [w, d]).map(size => size + inset);
    return [shape.join(','), shape];
  }));
  const ranked = [];
  for (const [w, d] of shapes.values()) for (let z = 0; z <= depth - d; z += 3) for (let x = 0; x <= width - w; x += 3) {
    const end = (z + d) * edge + x + w;
    if (usable[end] - usable[end - w] - usable[z * edge + x + w] + usable[z * edge + x] !== w * d) continue;
    const mx = minX + x, mz = minZ + z;
    const midX = Math.floor(w / 2), midZ = Math.floor(d / 2);
    if ([mx, mx + midX, mx + w - 1].some(px => [mz, mz + midZ, mz + d - 1].some(pz => cityFootprintReserved(px, pz)))) continue;
    let min = Infinity, max = -Infinity;
    for (let row = z; row < z + d; row++) for (let col = x; col < x + w; col++) {
      const top = height[row * width + col];
      min = Math.min(min, top);
      max = Math.max(max, top);
    }
    ranked.push({ center: [mx + midX, max + 1, mz + midZ], rise: max - min });
  }
  ranked.sort((a, b) => a.rise - b.rise || distance(a.center, site.center) - distance(b.center, site.center));
  const centers = [];
  for (const { center } of ranked) {
    if (centers.every(point => distance(point, center) >= 32)) centers.push(center);
    if (centers.length === 8) break;
  }
  return centers;
}

const sourceIds = ['r1:house:desert:large:012', 'r1:house:desert:large:001', 'r1:house:desert:large:017',
  'r1:house:desert:medium:011', 'r1:house:desert:medium:018', 'r1:tavern:desert:large:002',
  'r1:farm-barn:desert:large:001', 'r1:stable:desert:medium:001', 'r1:bathhouse:desert:medium:002',
  'r1:greenhouse:desert:large:001', 'r1:house:desert:medium:010', 'r1:house:desert:medium:014',
  'r1:house:desert:medium:015'];
const sources = new Map();
for (const id of sourceIds) {
  const { sourceVersion, category } = inherited.get(id);
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, sourceVersion);
  assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
  const contract = fixture ? createPlacementContract(fixture.placement) : createHearthFixtureContract(blueprint, {
    sourceVersion, turns: 0, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
  });
  let overlay;
  try {
    overlay = blueprint.placements.some(cell => cell.role === 'door') ? buildHearthsDoorSuccessor(blueprint) :
      { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
  } catch (error) {
    if (error.message !== 'Missing unique historical stowed leaf') throw error;
    surveyed.push({ id, sourceVersion, refusal: error.message });
    continue;
  }
  const centers = terrainCenters(contract);
  const nativeRefusals = {};
  let connection;
  const { candidate, attempts, refusals } = surveyHearthCityPlot(world, site, contract, planBuildingPlacement, {
    centers, radius: 8, stride: 2, bearingColumnAt, supportApproach: true, isReserved: cityFootprintReserved,
    acceptPlacement(candidate) {
      let refused = 'native approach';
      try {
        if (probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing)) refused = null;
      } catch (error) {
        if (!error.message.includes('budget exceeded')) throw error;
        refused = error.message.split(':')[0];
      }
      if (!refused && plots.length) {
        const end = candidate.approaches[0].at(-1), own = hearthPlotReservation(candidate);
        const endpoints = [...plots.map(({ candidate }) => candidate.approaches[0].at(-1)), ...road.values()];
        endpoints.sort((a, b) => distance(a, end) - distance(b, end));
        for (const from of endpoints.slice(0, 5)) {
          const route = findVillageConnection(world, site, from, end, (x, z) => reserved(x, z) || own(x, z), { bearingColumnAt });
          if (route?.forward.ok && route.reverse.ok) {
            connection = route.route;
            break;
          }
        }
        if (!connection) refused = 'road connection';
      }
      if (refused) nativeRefusals[refused] = (nativeRefusals[refused] ?? 0) + 1;
      return refused === null;
    },
  });
  surveyed.push({ id, sourceVersion, attempts, refusals, nativeRefusals });
  if (!candidate) continue;
  sources.set(id, { blueprint, contract, overlay, category, sourceVersion });
  plots.push({ contract, candidate, supportApproach: true });
  reservations.push(hearthPlotReservation(candidate));
  if (connection) {
    links.push(connection);
    for (const point of connection) road.set(key(point[0], point[2]), point);
  }
  if (plots.length === 6) break;
}
assert.ok(plots.length >= 4, JSON.stringify(surveyed));
let unavailable;
const readRevision = createMobSourceRevision(world);
const startingRevision = readRevision();
const isCurrent = () => readRevision() === startingRevision;
const catalog = { loadBlueprint(id, { settlement, version }) {
  const source = sources.get(id);
  return settlement === 'city' && id !== unavailable && source?.sourceVersion === version ? source.blueprint : null;
} };
const survey = { ok: true, site, plots, links, isCurrent,
  preparePlacement: () => prepareHearthCityCohort({ getWorld: () => world, site, plots, isReserved: beyondDistrict,
    sourceIsCurrent: isCurrent, planBuildingPlacement(contract, pose, ground) {
      return contract.canonicalId === unavailable ? { ok: false, reason: 'catalog-ineligible' } :
        planBuildingPlacement(contract, pose, ground);
    } }) };
let placement, paved;
const native = await replaySurveyedSettlement({ world, survey, catalog,
  buildHearthsDoorSuccessor: blueprint => sources.get(blueprint.id).overlay, hearthsDoorCrossing,
  priorSave, isReserved: beyondDistrict, retainNaturalApproaches: true, measureUpper: true,
  capture: record => { placement = record; }, captureRoad: record => { paved = record; },
  nativeWriter: { withdrawEligibility() {
    unavailable = plots[0].candidate.plan.canonicalId;
    return () => { unavailable = undefined; };
  } },
});
assert.deepEqual(world.save(), original);
assert.equal(native.paved?.state, 'staged', JSON.stringify(native.paved));
const { stage } = openVillagePlacementStage(paved, scope);
assert.ok(stage);
assert.ok(stage.road.every(({ at: [x, , z] }) => !occupiedWall.has(key(x, z))));
const roadEnvelope = JSON.parse(paved);
assert.equal(roadEnvelope.version, 10);
assert.deepEqual(stage.before, openVillagePlacementStage(placement, scope).stage.staged);
assert.equal(JSON.parse(stage.staged.base[1]).raw, stage.staged.base[0]);
const malformed = JSON.parse(roadEnvelope.raw);
malformed.road.push(malformed.road[0]);
const raw = JSON.stringify(malformed);
assert.deepEqual(openVillagePlacementStage(JSON.stringify({ ...roadEnvelope, raw, checksum: saveFingerprint(raw) }), scope),
  { state: 'invalid-stage' });
assert.deepEqual(openVillagePlacementStage(paved, { ...scope, site: scope.site + '0' }), { state: 'foreign-stage' });

const placed = plots.map(({ candidate: { plan, approaches } }) =>
  ({ id: plan.canonicalId, sourceVersion: plan.sourceVersion, origin: plan.origin, turns: plan.turns,
    foundationCells: plan.foundationCells, entrance: plan.entrances[0], approach: approaches[0] }));
if (stagePath) await writeFile(stagePath, JSON.stringify({ placement, paved, layout: 'duneclasp-city-district' }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, wallSave: wallProof.constructionSha256,
  censusColumns: width * depth, surveyed, placed, preservedWall: true,
  placementSha256: sha(placement), placementBytes: Buffer.byteLength(placement), roadWitnessVersion: roadEnvelope.version,
  roadSaveSha256: sha(JSON.stringify(stage.staged)), duplicateRoadAndForeignScopeRefused: true, native }, null, 2));
