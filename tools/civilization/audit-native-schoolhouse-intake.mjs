import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, directory, cityPath, schoolPath, nativePath, workdayPath, browserPath, visualDirectory, ...extra] = process.argv.slice(2);
assert.ok(builder && directory && cityPath && schoolPath && nativePath && workdayPath && browserPath && visualDirectory && !extra.length,
  'Pass pinned Builder, its bounded schoolhouse source, exact city and schoolhouse stages, the three evidence reports, and the visual directory.');
async function read(path) {
  const bytes = await readFile(path);
  return { bytes, value: JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes) };
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [source, { value: manifest }, { value: city }, { value: extension }, native, workday, browser] = await Promise.all([
  openPinnedBuilderSources(builder), read(resolve(directory, 'manifest.json')), read(cityPath), read(schoolPath),
  read(nativePath), read(workdayPath), read(browserPath),
]);
const { builderHead, inherited, sources } = source;
const { scope, id, sourceVersion, origin, turns, rooms, fixtures, replay, stockEntrance } = native.value;
const { schoolhouseCapture: capture, site, seed, generator } = browser.value;
assert.equal(native.value.builderHead, builderHead);
assert.match(id, /^r4:schoolhouse:desert:(?:medium|large):\d+$/);
assert.equal(inherited.get(id)?.sourceVersion, sourceVersion);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
const access = createBoundedBuildingSource(manifest, { expectedBuilderHead: builderHead,
  readBytes: path => readFile(resolve(directory, path)) });
const producer = sources.get(id);
assert.equal(producer?.version, sourceVersion);
const original = await access({ ...producer, sourceSelection: 'bounded' });
assert.equal(sha(JSON.stringify(original)), sourceVersion);
assert.equal(original.id, id);

assert.deepEqual({ site, seed, generator }, scope);
assert.deepEqual(extension.scope, scope);
assert.deepEqual(workday.value.scope, scope);
const cityStage = openVillagePlacementStage(city.paved, scope).stage;
const schoolStage = openVillagePlacementStage(extension.record, scope).stage;
const plot = { canonicalId: id, sourceVersion, origin, turns };
assert.equal(cityStage.plots.length, 20);
assert.deepEqual(schoolStage.plots, [...cityStage.plots, plot]);
assert.deepEqual(schoolStage.before, cityStage.staged);
assert.equal(schoolStage.extension, 'schoolhouse-' + id.split(':').at(-1));
const extensionDigest = sha(extension.record);
assert.equal(extensionDigest, replay.stage.sha256);
assert.equal(extensionDigest, workday.value.stageSha256);
assert.equal(sha(JSON.stringify(schoolStage.staged)), native.value.saveSha256);
assert.equal(workday.value.id, id);
assert.equal(workday.value.sourceVersion, sourceVersion);
assert.ok(rooms.length && rooms.every(({ entranceToRoom, forward, reverse }) =>
  forward === entranceToRoom && reverse === entranceToRoom));
const [roadJoin] = replay.buildings[0].links;
const streetPositions = native.value.existingRoadConnection.length;
assert.ok(roadJoin.forward.ok && roadJoin.reverse.ok);
assert.equal(roadJoin.forward.reached, streetPositions);
assert.equal(roadJoin.reverse.reached, streetPositions);
const { route, outbound, returning, groundedClassroomVisit, neighborRefused } = workday.value;
assert.ok(outbound.ok && outbound.grounded && returning.ok && returning.grounded && groundedClassroomVisit && neighborRefused);
assert.equal(outbound.reached, route.length);
assert.equal(returning.reached, route.length);
assert.equal(workday.value.verifiedFixtures, fixtures.length);

assert.equal(browser.value.stockEntrance, id);
assert.equal(browser.value.schoolhouseFixtures, fixtures.length);
assert.equal(browser.value.schoolhouseReceiptRevision, 3);
assert.equal(browser.value.roadReceiptRevision, 2);
assert.equal(browser.value.placements, schoolStage.plots.length);
assert.equal(browser.value.pavingCells, cityStage.road.length);
assert.ok(browser.value.exactStockSaveAndColdReopen && browser.value.exactTypedReceiptReplay);
assert.deepEqual({ canonicalId: capture.canonicalId, sourceVersion: capture.sourceVersion, origin: capture.origin, turns: capture.turns }, plot);
assert.equal(capture.file, basename(capture.file));
const visual = await readFile(resolve(visualDirectory, capture.file));
assert.equal(sha(visual), capture.sha256);
assert.equal(visual.length, capture.bytes);
assert.equal(visual.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
assert.ok(replay.priorConstructionRetained && replay.stage.exactJournalRepair);
console.log(JSON.stringify({ builderHead, scope, plot, school: native.value.school, extension: schoolStage.extension,
  predecessors: { placementSha256: sha(city.placement), pavingSha256: sha(city.paved) },
  extensionSha256: extensionDigest, extensionReceiptRevision: 3, boundedOriginalSource: sourceVersion,
  auditedRooms: rooms.length, originalFixtures: fixtures.length, stockEntrance: stockEntrance.anchor,
  verifiedStreetPositions: streetPositions, verifiedCreaturePositions: route.length, coldReopen: true,
  visual: { file: capture.file, sha256: capture.sha256, viewport: capture.viewport },
  evidence: { native: sha(native.bytes), workday: sha(workday.bytes), browser: sha(browser.bytes) },
  approvedSettlementClasses: [] }, null, 2));
