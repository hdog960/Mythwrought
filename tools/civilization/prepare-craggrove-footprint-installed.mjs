import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope }
  from '../../src/civilization/placement-stage.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { prepareVillageRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection, verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { pavedRoadPosition } from '../../src/civilization/village-road.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { walkHouse } from './mounted-hearth-access.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, mode, nativePath, builder, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length && (!mode || mode === '--vegetation' && nativePath && builder),
  'Supply a fresh compressed fixture path, optionally --vegetation NATIVE_EXPORT PINNED_BUILDER');
const sha = raw => createHash('sha256').update(raw).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const openImage = (identity, image) => {
  const storage = storageForVillageImage(identity.seed, image);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(identity.seed)));
  assert.equal(source, 'primary');
  assert.equal(world.base.generationProfile.generator, identity.generator);
  mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(image, 'pack3'), allowCompactPack1: true });
  return { world, storage };
};

if (mode === '--vegetation') {
  await prepareVegetation(nativePath, builder);
  process.exit(0);
}

const [placed, control] = await Promise.all([
  readFile(new URL('craggrove-original-house-bounded-footprint-stage.json.gz', evidence)),
  readFile(new URL('craggrove-original-house-bounded-footprint-cold.json', evidence)),
]);
assert.equal(sha(placed), 'b28ecd582d593dc2e9bf8a5354cb4a3299eecbe784f9a033dbe0ef5c42115828');
assert.equal(sha(control), 'b2000c3939b2a2c16dbc70f5c650641a269dd5d2ac51766d2d0e16ecbd4fd30e');
const evidenceRows = JSON.parse(control);
const placement = gunzipSync(placed).toString();
const identity = villagePlacementStageScope(placement);
assert.deepEqual(identity, evidenceRows.scope);
assert.equal(sha(placement), evidenceRows.receiving.nativePlacementSha256);
const { stage } = openVillagePlacementStage(placement, identity);
const [house] = stage.plots;
assert.deepEqual(house, { canonicalId: evidenceRows.canonicalId, sourceVersion: evidenceRows.sourceVersion,
  origin: [7350, 17, 6460], turns: 0 });
const { approaches, bounds } = evidenceRows.results.find(row => row.origin.every((n, i) => n === house.origin[i])).adapted;
const [lane] = approaches;
const { world, storage } = openImage(identity, stage.staged);
const site = discoverProceduralSettlementSite(world, 9, 8);
assert.equal(site.id, identity.site);
const start = lane.at(-1);
const end = [7355, 17, 6449];
const reserved = (x,z) => x >= bounds.min[0] - 1 && x < bounds.max[0] + 1 &&
  z >= bounds.min[1] - 1 && z < bounds.max[1] + 1 || lane.some(([px, , pz]) => px === x && pz === z);
const link = findVillageConnection(world, site, start, end, reserved);
assert.ok(link?.forward.ok && link.reverse.ok);
assert.equal(link.route.length, 7);
const road = prepareVillageRoadPlacement({ getWorld: () => world, storage, site, plots: stage.plots,
  routes: [link.route], reserved, retainNaturalApproaches: true, verifyNavigation: true });
assert.ok(road.ok, JSON.stringify(road));
const paving = road.record;
assert.ok(consecutiveVillageRoadStages(placement, paving, identity));
const { stage: paved } = openVillagePlacementStage(paving, identity);
assert.equal(paved.road.length, 5);
assert.deepEqual(paved.before, stage.staged);
for (const key of ['manual14', 'pack3', 'pack5', 'profile']) assert.deepEqual(paved.staged[key], stage.staged[key]);
const { world: pavedWorld } = openImage(identity, paved.staged);
assert.ok(verifyPavedVillageConnections(pavedWorld, [link.route]).ok);
const pavedCells = new Set(paved.road.map(({ at }) => at.join(',')));
const outside = link.route.toReversed().map(([x, feet, z]) => [x + .5,
  pavedCells.has([x, feet - 1, z].join(',')) ? pavedRoadPosition(pavedWorld, x, feet, z).feet : feet, z + .5]);
const portal = evidenceRows.receiving.walk.exteriorWalk;
assert.deepEqual(portal.from, [7355.6, 17, 6455.5]);
const doorWaypoints = lane.toReversed().slice(1).map(([, y, z]) => [portal.from[0], y, z + .5]);
doorWaypoints.push([portal.to[0], 18, 6462.02]);
await writeFile(output, gzipSync(JSON.stringify({ identity, house, placement, paving, expected: [sha(placement), sha(paving)],
  cuts: evidenceRows.receiving.coldCuts, outside, portal: doorWaypoints, placementScope: 'One source-bound original house' })), { flag: 'wx' });
console.log(JSON.stringify({ identity, expected: [sha(placement), sha(paving)], cobbles: paved.road.length, outside, doorWaypoints }));

async function prepareVegetation(exportedStage, pinnedBuilder) {
  const bytes = await readFile(exportedStage);
  const detached = JSON.parse(gunzipSync(bytes));
  const { identity, record: placement, candidate, journal, controls } = detached;
  assert.equal(sha(placement), '33d46fb5f0ce04d4b307bba464e71dd11b7868e1dccd57c838c19a29d94f5781');
  assert.deepEqual(villagePlacementStageScope(placement), identity);
  const { stage } = openVillagePlacementStage(placement, identity);
  const [house] = stage.plots;
  assert.deepEqual(house, { canonicalId: 'r1:house:mountain:small:001',
    sourceVersion: '29b522fed7503c16f9c05ee64a3aec13c7372cdfaee849d475f8353965583542',
    origin: [7365, 13, 6527], turns: 0 });
  assert.deepEqual(candidate.plan.origin, house.origin);
  assert.ok(candidate.footprintVegetation && candidate.footprintCuts.length === 2);
  const keys = villagePlacementSaveKeys(identity.seed, { includePack3: true });
  const pending = structuredClone(stage.before), written = new Set();
  for (const [key, raw] of journal.writes) {
    const bank = Object.keys(keys).find(owner => keys[owner].includes(key));
    assert.ok(bank && !written.has(key) && key !== keys.base[0] && bank !== 'profile');
    const slot = keys[bank].indexOf(key);
    assert.equal(raw, stage.staged[bank][slot]);
    pending[bank][slot] = raw;
    written.add(key);
  }
  assert.deepEqual(pending, journal.interrupted);
  assert.deepEqual([...written].slice(-2), [keys.base[2], keys.base[1]]);
  assert.equal(pending.base[0], stage.before.base[0]);
  assert.equal(pending.base[2], stage.before.base[0]);
  assert.equal(JSON.parse(pending.base[1]).raw, stage.staged.base[0]);

  const [lane] = candidate.approaches;
  const { min, max } = candidate.footprintBounds;
  const natural = openImage(identity, stage.before);
  const site = discoverProceduralSettlementSite(natural.world, 9, 8);
  assert.equal(site?.id, identity.site);
  const { world, storage } = openImage(identity, stage.staged);
  const reserved = (x, z) => (x >= min[0] - 1 && x < max[0] + 1 && z >= min[1] - 1 && z < max[1] + 1) ||
    lane.some(([px, , pz]) => px === x && pz === z);
  const start = lane.at(-1);
  // Continue the signed original north approach on the actual local bearing.
  const tx = start[0], tz = start[2] - 6, bearing = readSettlementPlotBearing(world, tx, tz, site.biome);
  assert.ok(bearing && !bearing.water);
  const link = findVillageConnection(world, site, start, [tx, bearing.topY + 1, tz], reserved);
  assert.ok(link?.forward.ok && link.reverse.ok);
  const road = prepareVillageRoadPlacement({ getWorld: () => world, storage, site, plots: stage.plots,
    routes: [link.route], reserved, retainNaturalApproaches: true, verifyNavigation: true });
  assert.ok(road.ok, JSON.stringify(road));
  const paving = road.record;
  assert.ok(consecutiveVillageRoadStages(placement, paving, identity));
  const { stage: paved } = openVillagePlacementStage(paving, identity);
  assert.deepEqual(paved.before, stage.staged);
  for (const owner of ['manual14', 'pack3', 'pack5', 'profile']) assert.deepEqual(paved.staged[owner], stage.staged[owner]);
  const { world: pavedWorld } = openImage(identity, paved.staged);
  assert.ok(verifyPavedVillageConnections(pavedWorld, [link.route]).ok);
  const roots = new URL('http://localhost/assets/civilization/');
  const assets = new URL('../../assets/civilization/', import.meta.url);
  const { catalog, buildHearthsDoorSuccessor } = await openOrdinaryDesertProduction({ assets: roots, async fetcher(url) {
    return new Response(await readFile(new URL(new URL(url).pathname.slice(roots.pathname.length), assets)));
  } });
  const blueprint = await catalog.inspectBlueprint(house.canonicalId, house.sourceVersion);
  assert.equal(sha(JSON.stringify(blueprint)), house.sourceVersion);
  const pinned = await openPinnedBuilderSources(pinnedBuilder);
  assert.equal(pinned.sources.get(house.canonicalId).version, house.sourceVersion);
  const { hearthsDoorCrossing } = await import(pathToFileURL(resolve(pinnedBuilder,
    'src/building-pool/builder-b-hearths/session08-door-successors.mjs')));
  const plan = candidate.plan, overlay = buildHearthsDoorSuccessor(blueprint), positions = housePositions(overlay, plan);
  const walk = walkHouse(pavedWorld, { overlay, plan, approach: lane, ...positions }, hearthsDoorCrossing);
  assert.equal(walk.doorPairsChecked, 2);
  assert.equal(walk.exteriorWalk.from[2], start[2] + .5);
  const pavedKeys = new Set(paved.road.map(({ at }) => at.join(',')));
  const crossing = walk.exteriorWalk.from[0];
  const outside = link.route.toReversed().map(([x, feet, z]) => [x + .5,
    pavedKeys.has([x, feet - 1, z].join(',')) ? pavedRoadPosition(pavedWorld, x, feet, z).feet : feet, z + .5]);
  const portal = lane.toReversed().map(([, y, z]) => [crossing, y, z + .5]);
  portal.push(walk.exteriorWalk.to);
  const cuts = candidate.footprintCuts.map(({ at, material }) => ({ at, original: material, cold: pavedWorld.get(...at) }));
  assert.deepEqual(cuts.map(row => row.cold), [3, 3]);
  const roof = pavedWorld.pack3Runtime.entries().at(0);
  const fittingAt = pavedWorld.manual14Layer.snapshot().entries[0].at;
  const fitting = pavedWorld.manual14Layer.get(fittingAt);
  const doors = overlay.doors.flatMap(door => door.cells.map(positions.at)).map(at => {
    assert.ok(pavedWorld.getPack2State(...at)?.open);
    return { at, value: pavedWorld.get(...at) };
  });
  const expected = [sha(placement), sha(paving)];
  await writeFile(output, gzipSync(JSON.stringify({ identity, house, placement, paving, expected,
    cuts, outside, portal, journal, nativeExportSha256: sha(bytes),
    originalCourse: { walk, road: link.route, approaches: lane },
    originalShapes: { roof, fitting, doors, ground: { at: controls.ground, value: pavedWorld.get(...controls.ground) } },
    historical: { key: controls.historyKey, bytes: controls.history },
    placementScope: 'One source-bound original house after clearing one native flower',
  })), { flag: 'wx' });
  console.log(JSON.stringify({ identity, expected, cobbles: paved.road.length, outside, portal, walk,
    journalWrites: journal.writes.length, nativeExportSha256: sha(bytes) }));
}
