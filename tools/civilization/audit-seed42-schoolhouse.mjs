import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite, readSettlementBearingColumn, settlementBiomeAt } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareCityServicePlacement, surveyCityServicePlot } from '../../src/civilization/village-plot.mjs';
import { pavedRoadPosition } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { prepareOriginalDesertCivicHall, prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillage, inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, directory, cityStage, ...args] = process.argv.slice(2);
const nativeFlag = args.find(arg => arg.startsWith('--native-report='));
const idFlag = args.find(arg => arg.startsWith('--institution='));
const [output, ...extra] = args.filter(arg => arg !== nativeFlag && arg !== idFlag);
const nativeReport = nativeFlag?.slice('--native-report='.length);
const id = idFlag?.slice('--institution='.length) ?? 'r4:schoolhouse:desert:medium:01';
assert.ok(builder && directory && cityStage && !extra.length && (!nativeFlag || nativeReport) &&
  (!idFlag || nativeReport && /^r4:[a-z-]+:desert:(?:medium|large):\d+$/.test(id)) && (directory !== '-' || nativeReport),
  'Pass the pinned Builder, bounded institution directory or -, exact city stage and optional output. Use --native-report=PATH for a new city and --institution=ID for an original Desert institution.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ builderHead, inherited, eager }, { createPlacementContract, planBuildingPlacement }, { hearthsDoorCrossing },
  institutionSchema, civicSchema, manifest, { paved: record }, city] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), load('src/building-pool/roadmap-4b/schema.mjs'),
  nativeReport ? load('src/building-pool/roadmap-4a/schema.mjs') : null,
  directory === '-' ? null : read(resolve(directory, 'manifest.json')), read(cityStage),
  read(nativeReport ?? new URL('v323-seed42-twenty-building-city-native.json', archive)),
]);
const meta = inherited.get(id);
assert.equal(meta.biome, 'desert');
const source = eager.find(row => row.canonicalId === id);
const loadBounded = manifest && createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead,
  readBytes: path => readFile(resolve(directory, path)) });
const blueprint = loadBounded ? await loadBounded({ ...source, sourceSelection: 'bounded' }) :
  await inherited.inspectBlueprint(id, meta.sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), meta.sourceVersion);
const civic = Boolean(civicSchema && blueprint.schema === civicSchema.SCHEMA && meta.category === 'civic-hall');
(civic ? civicSchema : institutionSchema).validateBlueprint(blueprint);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: meta.sourceVersion }), null);
assert.equal(sha(record), city.native.paved.stageSha256);
const { scope } = city;
const { stage } = openVillagePlacementStage(record, scope);
assert.equal(sha(JSON.stringify(stage.staged)), city.pavedSaveSha256);
const world = await inspectSavedVillageStage(record, world => world);
const natural = new Pack2LiveWorld(new FourRegionWorld(scope.seed, fourRegionProfile(scope.seed, scope.generator)));
const [, , , regionX, regionZ] = scope.site.split(':').map(Number);
const site = discoverSettlementSite(natural, regionX, regionZ);
assert.deepEqual(site, city.site);
assert.ok(site?.id === scope.site && site.classification === 'city');

const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const prepareInstitution = civic ? prepareOriginalDesertCivicHall : prepareOriginalInstitution;
const institution = prepareInstitution(blueprint, meta.sourceVersion, createPlacementContract);
const { materials, contract, overlay } = institution;
const [width, , depth] = blueprint.bounds;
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
const minX = Math.max(regionX * 768, Math.min(cx - size / 2, (regionX + 1) * 768 - size));
const minZ = Math.max(regionZ * 768, Math.min(cz - size / 2, (regionZ + 1) * 768 - size));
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
const contactOffsets = civic ? contract.orientations.map(turns => contract.foundations.map(([x, z]) => {
  const [dx, dz] = [[x, z], [depth - 1 - z, x],
    [width - 1 - x, depth - 1 - z], [z, width - 1 - x]][turns];
  return (dz + contract.setbacks) * size + dx + contract.setbacks;
})) : [];
const stride = civic ? 2 : 4;
let completeFootprints = 0, exactLevelFootprints = 0;
for (const [parity, [w, d]] of [[width + margin, depth + margin], [depth + margin, width + margin]].entries()) {
  for (let z = 0; z <= size - d; z += stride) for (let x = 0; x <= size - w; x += stride) {
    const end = (z + d) * edge + x + w;
    if (usable[end] - usable[end - w] - usable[z * edge + x + w] + usable[z * edge + x] !== w * d) continue;
    completeFootprints++;
    if (civic) {
      const start = z * size + x;
      const contactsAreLevel = contactOffsets.some((offsets, turns) => turns % 2 === parity &&
        offsets.every(offset => heights[start + offset] === heights[start + offsets[0]]));
      if (!contactsAreLevel) continue;
      exactLevelFootprints++;
    }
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
if (civic && !candidate) {
  assert.deepEqual(world.save(), base);
  console.log(JSON.stringify({ builderHead, scope, id, sourceVersion: meta.sourceVersion, attempts, refusals,
    rejectedEntrance, rejectedLink, completeFootprints, exactLevelFootprints, walkableRoadJoins: joins.size,
    entranceRefusals, sourceGroundContacts: contract.foundations.length, maximumFoundationDepth: 0, productionAdmitted: false }, null, 2));
  process.exitCode = 1;
} else {
  assert.ok(candidate, JSON.stringify({ attempts, refusals, rejectedEntrance, rejectedLink,
    completeFootprints: candidates.length, walkableRoadJoins: joins.size, entranceRefusals }));
  let fixture;
  const replay = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256: city.native.paved.stageSha256,
    seed: scope.seed, site, additions: [{ blueprint, contract, candidate, reserved, links: [{ route: link }] }],
    planBuildingPlacement, buildHearthsDoorSuccessor: () => overlay, hearthsDoorCrossing, preparePlot: prepareCityServicePlacement,
    extension: nativeReport ? meta.category + '-' + id.split(':').at(-1) : 'seed42-schoolhouse',
    measureStage: true, captureStage: stage => { fixture = stage; } });
  assert.equal(replay.schema, 1);
  assert.equal(replay.priorConstructionRetained, true);
  assert.deepEqual(world.save(), base);
  const { rooms, fixtures } = await inspectSavedVillage(fixture, reopened =>
    verifyOriginalInstitution(reopened, blueprint, institution, candidate.plan, hearthsDoorCrossing));
  const { stage: extended } = openVillagePlacementStage(fixture.record, scope);
  assert.equal(extended.plots.length, stage.plots.length + 1);
  if (output) await writeFile(output, JSON.stringify({ ...fixture, scope }), { flag: 'wx' });
  console.log(JSON.stringify({ builderHead, scope, id, sourceVersion: meta.sourceVersion,
    ...(civic ? { originalPlan: blueprint.provenance, sourceGroundContacts: contract.foundations.length,
      maximumFoundationDepth: 0 } : { school: blueprint.provenance.originalPlan }),
    originalAssetOwners: materials, attempts, refusals,
    surveyedColumns: size ** 2, completeNaturalFootprints: completeFootprints,
    ...(civic ? { exactLevelFootprints } : {}), walkableRoadJoins: joins.size,
    rejectedEntrance, rejectedLink, existingRoadConnection: link,
    origin: candidate.plan.origin, turns: candidate.plan.turns, rooms, fixtures,
    stockEntrance: { anchor: candidate.plan.entrances[0], from: fixture.access.from },
    saveSha256: sha(JSON.stringify(extended.staged)), replay, productionAdmitted: false }, null, 2));
}
