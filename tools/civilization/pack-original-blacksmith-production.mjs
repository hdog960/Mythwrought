import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { deliveryStockForPolicy, desertBlacksmithStockPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { hasOriginalBlacksmithHearth } from '../../src/civilization/original-blacksmith-hearth.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, prior, output, transfers, courseFile, ...witnessFiles] = process.argv.slice(2);
assert.ok(builder && prior && output && transfers && courseFile && witnessFiles.length === 6,
  'Pass BUILDER PRIOR OUTPUT TRANSFERS COURSE, followed by two terrain, two installed production and two installed geometry reports.');
const [terrainFiles, productionFiles, visualFiles] = [witnessFiles.slice(0, 2), witnessFiles.slice(2, 4), witnessFiles.slice(4)];
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = (evidence, id) => 'sha256:' + sha(evidence.bytes) + '#' + id;
const readEvidence = async file => {
  const bytes = await readFile(file);
  return { bytes, report: JSON.parse(bytes) };
};
const [course, terrain, production, visuals, source] = await Promise.all([
  readEvidence(courseFile), Promise.all(terrainFiles.map(readEvidence)), Promise.all(productionFiles.map(readEvidence)),
  Promise.all(visualFiles.map(readEvidence)), openPinnedBuilderSources(builder),
]);
const { builderHead, builderTree, git, sources, inherited } = source;
const { catalog, packet, geometry } = await openOriginalServiceProduction(prior, { builderHead, builderTree });
const sourceScope = data => [data.builderHead, data.builderTree];
assert.deepEqual(sourceScope(course.report), [builderHead, builderTree]);
assert.ok(course.report.exactMountedSave);
for (const { report } of terrain) {
  assert.deepEqual(sourceScope(report), [builderHead, builderTree]);
  assert.ok(report.saveUnchanged && report.site.biome === 'desert' && report.site.classification === 'city');
}
assert.equal(new Set(terrain.map(({ report }) => report.seed)).size, 2);
assert.equal(new Set(production.map(({ report }) => report.canonicalId)).size, 2);
assert.equal(new Set(visuals.map(({ report }) => report.canonicalId)).size, 2);
const entries = [], payloads = new Map();
let archiveReads = 0;
for (const evidence of production) {
  const live = evidence.report;
  const { canonicalId, sourceVersion } = live;
  assert.equal(live.stage, 'original staffed smithy produced and sold Artifice stock and recovered offline');
  assert.ok(hasOriginalBlacksmithHearth(canonicalId, sourceVersion) && live.workday.worldExact);
  assert.deepEqual(live.errors, []);
  assert.deepEqual(live.cold, { exactLedger: true, exactWorkday: true, offline: true });
  assert.ok(live.workday.citizen.actor.grounded);
  assert.equal(live.workday.citizen.intent, 'work-at-anvil');
  assert.equal(live.workday.citizen.completedCycles, 1);
  const supply = deliveryStockForPolicy(desertBlacksmithStockPolicy(canonicalId));
  assert.equal(live.output.request.source, 'civ:commerce:restock');
  assert.deepEqual(JSON.parse(live.output.outcome), { kind: 'adventure-merchant-restock', merchantId: canonicalId,
    itemId: supply.itemId, cycle: 1, quantity: supply.crafting.outputs[0].quantity,
    recipeId: supply.crafting.id, consumed: supply.crafting.ingredients });
  assert.equal(live.purchase.request.source, 'civ:commerce:action');
  const purchase = JSON.parse(live.purchase.outcome);
  assert.deepEqual([purchase.merchantId, purchase.itemId, purchase.side, purchase.quantity, purchase.totalUnits],
    [canonicalId, supply.itemId, 'buy', 1, 120]);
  assert.deepEqual([live.workday.wallet, live.workday.stock[supply.itemId]], [880, 1]);
  const original = sources.get(canonicalId);
  assert.ok(original?.version === sourceVersion && inherited.get(canonicalId)?.category === 'blacksmith');
  assert.equal(original.sourceBlob, git('rev-parse', builderHead + ':' + original.sourcePath));
  const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, original, transfers);
  archiveReads += Number(archiveRead);
  const placement = originalModulePlacement(blueprint, sourceVersion, 'desert');
  const [turns] = placement.orientations;
  assert.deepEqual(placement.orientations, [0]);
  const sites = terrain.map(native => {
    const row = native.report.results.find(result => result.canonicalId === canonicalId && result.sourceVersion === sourceVersion);
    assert.equal(row?.state, 'native-placement');
    const { accepted } = row;
    assert.ok(accepted.foundations > 0 && accepted.mountedEntrances.length === placement.entrances.length);
    assert.equal(accepted.turns, turns);
    assert.deepEqual(accepted.interiors.rooms, blueprint.spaces.map(({ id, accessNode }) => ({ id, accessNode })));
    assert.ok(accepted.interiors.courses.every(leg => leg.positions > 1 && leg.movementTicks.every(ticks => ticks > 0)));
    const staff = course.report.results.find(result => result.site === native.report.site.id && result.canonicalId === canonicalId);
    assert.deepEqual([staff.sourceVersion, staff.stageSha256, staff.origin], [sourceVersion, accepted.stageSha256, accepted.origin]);
    assert.ok(staff.state === 'native-workday' && staff.forward.ok && staff.reverse.ok && staff.route.length > 16);
    assert.equal(staff.forward.reached, staff.route.length);
    assert.equal(staff.reverse.reached, staff.route.length);
    const identity = { seed: native.report.seed, generator: native.report.generator, site: native.report.site.id };
    return { identity, origin: accepted.origin, turns, stage: accepted.stageSha256, receipt: receipt(native, canonicalId) };
  });
  const installed = sites.find(site => site.identity.site === live.identity.site);
  assert.deepEqual([installed.identity, installed.stage], [live.identity, live.stageSha256]);
  const visual = visuals.find(({ report }) => report.canonicalId === canonicalId);
  assert.ok(visual);
  const geometryProof = visual.report;
  assert.equal(geometryProof.stage, 'verified original forge circulation and cold native stage recovery');
  assert.deepEqual(geometryProof.errors, []);
  assert.ok(geometryProof.ownerRecovery.saveBytesEqual && geometryProof.ownerRecovery.legacyEqual && geometryProof.ownerRecovery.gpuErrors === 0);
  assert.deepEqual([geometryProof.ownerRecovery.hearth, geometryProof.ownerRecovery.anvil], ['open-flue', 'blackiron-horn']);
  assert.deepEqual([geometryProof.scope, geometryProof.sourceVersion, geometryProof.stageSha256],
    [installed.identity, sourceVersion, installed.stage]);
  assert.ok(geometryProof.groundStops.length > 20 && geometryProof.groundStops.every(({ reached }) => reached.onGround && !reached.creative));
  assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));
  const payload = Buffer.from(JSON.stringify(blueprint));
  assert.equal(sha(payload), sourceVersion);
  catalog.sources.push({ ...original, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath,
    sourceExport: original.sourceExport, sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  payloads.set(sourceVersion, payload);
  entries.push({ canonicalId, sourceVersion, classes: ['city'], turns, role: 'staffed blacksmith and Artifice production',
    native: installed.receipt, placements: sites, workday: receipt(course, canonicalId), functional: receipt(evidence, canonicalId),
    originalVisual: receipt(visual, canonicalId), source: { path: original.sourcePath, blob: original.sourceBlob }, placement });
}
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...result, archiveReads, transferReads: entries.length - archiveReads, milliseconds: Math.round(performance.now() - began) }));
