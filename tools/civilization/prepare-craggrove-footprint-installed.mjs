import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope }
  from '../../src/civilization/placement-stage.mjs';
import { prepareVillageRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection, verifyPavedVillageConnections } from '../../src/civilization/village-connection.mjs';
import { pavedRoadPosition } from '../../src/civilization/village-road.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Supply a fresh compressed fixture path');
const sha = raw => createHash('sha256').update(raw).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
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
const open = image => {
  const storage = storageForVillageImage(identity.seed, image);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(identity.seed)));
  assert.equal(source, 'primary');
  assert.equal(world.base.generationProfile.generator, identity.generator);
  mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(image, 'pack3'), allowCompactPack1: true });
  return { world, storage };
};
const { world, storage } = open(stage.staged);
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
const { world: pavedWorld } = open(paved.staged);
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
