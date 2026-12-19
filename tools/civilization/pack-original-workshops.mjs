import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { desertLumberyardWorkday } from '../../src/civilization/original-desert-lumberyard.mjs';
import { readVillageExtensionPlacements } from '../../src/civilization/placement-stage.mjs';
import { deliveryStockForPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { originalModulePlacement } from './original-module-placement.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, ...files] = process.argv.slice(2);
assert.ok(builder && production && output && files.length >= 3 && files.length % 3 === 0,
  'Pass the pinned Builder, prior packet, new output and triples of original placement, native workday and installed commerce evidence');

const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
  const bytes = await readFile(path);
  return { report: JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes), digest: 'sha256:' + sha(bytes) };
};
const workdays = new Map([[desertLumberyardWorkday.canonicalId, desertLumberyardWorkday]]);
const { builderHead, builderTree, git, sources, inherited } = await openPinnedBuilderSources(builder);
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
const entries = [], payloads = new Map();

for (let index = 0; index < files.length; index += 3) {
  const [placement, native, installed] = await Promise.all(files.slice(index, index + 3).map(read));
  const { canonicalId, sourceVersion, scope, origin, stage } = native.report;
  const registered = workdays.get(canonicalId), source = sources.get(canonicalId), original = inherited.get(canonicalId);
  assert.ok(registered && source && original);
  assert.deepEqual([registered.sourceVersion, source.version, original.category], [sourceVersion, sourceVersion, 'lumberyard']);
  assert.equal(git('rev-parse', `${builderHead}:${source.sourcePath}`), source.sourceBlob);
  assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));

  const { compound, found } = placement.report;
  assert.deepEqual([placement.report.builderHead, placement.report.id, placement.report.version, found.scope, found.origin],
    [builderHead, canonicalId, sourceVersion, scope, origin]);
  assert.ok(placement.report.nativePlacementPassed && placement.report.protectedSourceUnchanged);
  assert.equal(sha(compound.extensionRecord), stage);
  assert.equal(compound.extensionSha256, stage);
  assert.deepEqual([native.report.route, native.report.observer, native.report.fixtures, native.report.floor],
    [registered.route, registered.publicCell, registered.fixtures, registered.floor]);
  assert.equal(native.report.verifiedLegs, (registered.route.length - 1) * 2);
  assert.ok(native.report.neighborRefused && native.report.traversal.every(run => run.ok && run.grounded));

  const { pass, errors, yard, compound: installedCompound } = installed.report;
  assert.ok(pass && installed.report.exactOfflineRecovery && installedCompound.coldSaveExact && installedCompound.placementAndPavingExact);
  assert.deepEqual(errors, []);
  assert.equal(installedCompound.originalCells, compound.originalGeometry.length);
  const { request, outcome, revision } = installedCompound.extensionReceipt;
  assert.equal(JSON.parse(request.evidence).digest, stage);
  const plots = readVillageExtensionPlacements(request.evidence, outcome);
  assert.deepEqual(plots.find(plot => plot.canonicalId === canonicalId), { canonicalId, sourceVersion, origin, turns: registered.turns });
  const delivery = deliveryStockForPolicy(registered.stockPolicyRevision);
  const supply = JSON.parse(yard.delivery.outcome);
  assert.ok(yard.exactColdCommerce && yard.neighborRefused && yard.reached.onGround && yard.worker.actor.grounded &&
    yard.worker.placementRevision === revision && yard.worker.completedCycles >= supply.cycle && supply.cycle > 0 &&
    yard.inventory.stock[delivery.itemId] > 0);
  assert.deepEqual([yard.delivery.request.source, supply.merchantId, supply.itemId],
    ['civ:commerce:restock', canonicalId, delivery.itemId]);
  assert.ok(yard.merchantAccount.wallet < 1000 && yard.merchantAccount.funds > 1000 && yard.merchantAccount.lastSupplyCycle === supply.cycle);

  const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  const payload = Buffer.from(JSON.stringify(blueprint));
  assert.equal(authenticatePinnedBlueprint(blueprint, source), sourceVersion);
  const contract = originalModulePlacement(blueprint, sourceVersion, original.biome);
  assert.deepEqual(contract.dimensions, original.dimensions);
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  payloads.set(sourceVersion, payload);
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  entries.push({ canonicalId, sourceVersion, role: 'staffed lumber production', classes: ['town'], turns: registered.turns,
    product: delivery.itemId, native: `${placement.digest}#${canonicalId}`, workday: `${native.digest}#${canonicalId}`,
    functional: `${installed.digest}#${canonicalId}`, stage, ledgerSha256: yard.ledgerSha256,
    source: { path: source.sourcePath, blob: source.sourceBlob }, placement: contract });
}

const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...result, sourceReads: entries.length, milliseconds: Math.round(performance.now() - began) }));
