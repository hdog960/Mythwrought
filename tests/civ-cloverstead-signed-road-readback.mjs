import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';

const [output] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh report path.');
const evidence = new URL('../docs/developer-checkpoints/evidence/', import.meta.url);
const started = performance.now();
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
async function readExact(path, digest) {
  const archive = await readFile(new URL(path, evidence));
  assert.equal(sha256(archive), digest);
  return JSON.parse(gunzipSync(archive));
}
const [stock, { paving }, { record, report }] = await Promise.all([
  readExact('2026-12-14/ordinary-temperate-v1162-recovered-stock-and-cold.json.gz',
    '54e4e69f19121c1bbdd845f9a4fbd3945e2f135645bb9bb5dc46133847864d80'),
  readExact('2026-12-14/ordinary-temperate-v1162-recovered-stages.json.gz',
    '6c1df5c73c7ec294b6952eeb27753d9de050f22e082da81aa416915cd6ec9d62'),
  readExact('2026-12-16/business-v1331-cloverstead-thistle-extension.json.gz',
    '7051e887d6c240a33c8539d60edc1f712acd2cdbd6750e1b3af0153f8aac380d'),
]);
const scope = villagePlacementStageScope(record);
const { stage: prior } = openVillagePlacementStage(paving, scope);
const { stage: extension } = openVillagePlacementStage(record, scope);
assert.equal(sha256(record), report.native.stage.sha256);
assert.equal(sha256(paving), stock.receipts.paving);
assert.equal(report.placementDigest, stock.receipts.placement);
assert.equal(scope.site, stock.mapDiscovery.site);
assert.deepEqual(extension.before, prior.staged);
assert.deepEqual(stock.receipts.plots, prior.plots);
assert.deepEqual(extension.plots.slice(0, prior.plots.length), prior.plots);

const handoff = stock.stableStops[259];
assert.deepEqual(handoff.point, [2032.5, 5.93017578125, 309.5]);
assert.equal(handoff.reached.onGround, true);
const byColumn = new Map(prior.road.map(({ at: [x, y, z] }) => [x + ',' + z, [x, y + 1, z]]));
const tavernFrontage = report.approach.routes[0];
const [anchorX, , anchorZ] = tavernFrontage[0];
const terminal = anchorX + ',' + anchorZ, origin = '2032,309';
assert.deepEqual(byColumn.get(terminal), tavernFrontage[0]);
assert.equal(byColumn.get(origin)[1], Math.ceil(handoff.point[1]));

const previous = new Map([[origin, null]]), queue = [origin];
const adjacent = [[-1, 0], [0, -1], [0, 1], [1, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]];
for (const current of queue) {
  if (previous.has(terminal)) break;
  const [x, y, z] = byColumn.get(current);
  for (const [dx, dz] of adjacent) {
    const next = (x + dx) + ',' + (z + dz), point = byColumn.get(next);
    if (!point || previous.has(next) || Math.abs(point[1] - y) > 1) continue;
    previous.set(next, current);
    queue.push(next);
  }
}
assert.ok(previous.has(terminal), 'No connected retained paving');
const retainedRoute = [];
for (let key = terminal; key !== null; key = previous.get(key)) retainedRoute.push(byColumn.get(key));
retainedRoute.reverse();
const linked = [...retainedRoute, ...tavernFrontage.slice(1)];
const physical = await inspectSavedVillageStage(record, world => {
  assert.ok(prior.road.every(({ at }) => world.get(...at) === VILLAGE_ROAD_PAVING_ID));
  return verifyPavedVillageConnections(world, [linked]);
}, { allowCompactPack1: true });
const result = { scope, archivedStockRelease: stock.release, oldStockGroundedStops: stock.groundStops.length,
  originalPaving: stock.receipts.paving, signedExtension: report.native.stage.sha256,
  handoff, retainedRoute, tavernFrontage, totalStops: linked.length, retainedPavers: prior.road.length,
  currentNativeMovement: physical, milliseconds: Math.round(performance.now() - started) };
await writeFile(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
assert.ok(physical.ok, JSON.stringify(physical));
console.log(JSON.stringify({ oldStockGroundedStops: result.oldStockGroundedStops, currentNativeStops: linked.length,
  retainedPavers: result.retainedPavers, milliseconds: result.milliseconds }));
