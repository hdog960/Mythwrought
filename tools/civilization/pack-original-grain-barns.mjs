import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { barnProductionForStockPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { originalFiberBarns } from '../../src/civilization/original-fiber-barns.mjs';
import { originalRegionalGrainBarns } from '../../src/civilization/original-grain-barns.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { verifySwitchbackReceiving } from './switchback-receiving-evidence.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, nativePath, installedPath, family, ...extra] = process.argv.slice(2);
const switchback = family === '--switchback';
assert.ok(builder && production && output && nativePath && installedPath && extra.length === Number(switchback) &&
  (!family || switchback || family === '--fiber'),
  'Pass the pinned Builder, prior production packet, new output, native and installed evidence, and optionally --fiber or --switchback REVIEW');
const fiber = family === '--fiber';
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { builderHead, builderTree, inherited, sources } = await openPinnedBuilderSources(builder);
const [{ catalog, packet, geometry }, nativeBytes, installedBytes] = await Promise.all([
  openOriginalServiceProduction(production, { builderHead, builderTree }), readFile(nativePath), readFile(installedPath),
]);
const native = JSON.parse(nativePath.endsWith('.gz') ? gunzipSync(nativeBytes) : nativeBytes);
const installed = JSON.parse(installedPath.endsWith('.gz') ? gunzipSync(installedBytes) : installedBytes);
assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
const representativeGrainFamily = ['brookrail', 'wheatfield', 'talus-storehouse'];
const switchbackKey = 'switchback-quarry-granary';
const contracts = fiber ? originalFiberBarns : originalRegionalGrainBarns.filter(({ key }) =>
  switchback ? key === switchbackKey : representativeGrainFamily.includes(key));
const representative = contracts.find(contract => contract.key === (fiber ? 'fernhook' : switchback ? switchbackKey : 'brookrail'));
const outputItem = barnProductionForStockPolicy(representative.stockPolicyRevision).itemId;
assert.equal(installed.stage, fiber ? 'original Fernhook worker supplied fiber, traded and recovered offline' :
  `original ${switchback ? representative.building : 'Brookrail'} worker supplied grain, traded and recovered offline`);
assert.deepEqual(installed.errors, []);
assert.deepEqual([installed.sourceVersion, installed.delivery.merchantId, installed.delivery.itemId,
  installed.account.wallet, installed.account.funds, installed.exactCold],
  [representative.sourceVersion, representative.canonicalId, outputItem, 880, 1120, true]);
assert.equal(installed.actor.actor.grounded, true);
assert.ok(installed.delivery.cycle > 0 && installed.delivery.cycle <= installed.actor.completedCycles);
const reviewed = switchback ? await verifySwitchbackReceiving(extra[0], representative, installed, nativeBytes, installedBytes) : null;

const currentAssets = new URL('../../assets/civilization/', import.meta.url);
const knownGeometry = new Map([
  ['r1:farm-barn:temperate:medium:001', 'negative88-temperate'],
  ['r1:farm-barn:mountain:small:001', 'seed180-mountain'],
  ['r1:farm-barn:enchanted-forest:small:001', 'negative743-woodland'],
]);
const fiberActivities = { fernhook: 'fiber drying', latticegrove: 'drying and sorting', briarhall: 'fiber curing' };
const admitted = new Map(packet.admissions.map(row => [row.canonicalId, row]));
const nativeResults = new Map(native.results.map(row => [row.canonicalId, row]));
assert.equal(nativeResults.size, native.results.length);
const payloads = new Map(), entries = [];
for (const contract of contracts) {
  const { canonicalId, sourceVersion, turns, routeOffset, publicCell } = contract;
  const row = nativeResults.get(canonicalId);
  if (!row) continue;
  const existing = admitted.get(canonicalId);
  if (existing) {
    assert.deepEqual([existing.sourceVersion, existing.placement.orientations], [sourceVersion, [turns]]);
    assert.ok(existing.settlements.includes('village'));
    continue;
  }
  const source = sources.get(canonicalId);
  assert.deepEqual([row.state, row.sourceVersion, row.turns, row.producer.path, row.producer.blob],
    ['native-compatible', sourceVersion, turns, source.sourcePath, source.sourceBlob]);
  assert.deepEqual([source.version, row.workday.activity, row.workday.occupation, row.workday.visitor.cell, row.workday.route],
    [sourceVersion, fiber ? fiberActivities[contract.key] : 'grain handling', 'barn-worker', publicCell, routeOffset]);
  assert.ok(row.nativeSnapshot && row.nativeAccess.walkableCellsChecked > 0);
  assert.ok(row.workday.verifiedMovementTicks.every(ticks => ticks > 0));
  const supply = barnProductionForStockPolicy(contract.stockPolicyRevision);
  const witnessedSupply = barnProductionForStockPolicy(representative.stockPolicyRevision);
  assert.deepEqual([supply.canonicalId, supply.itemId, supply.capacity], [canonicalId, outputItem, witnessedSupply.capacity]);
  assert.deepEqual(row.placement.orientations, [turns]);
  assert.equal(row.fixtureOverrides.length, 0);
  assert.equal(row.structuralBasis.foundationContacts, row.placement.foundations.length);
  assert.equal(row.structuralBasis.outsidePortals, row.placement.entrances.length);
  const archive = knownGeometry.get(canonicalId);
  const payload = switchback ? Buffer.from(JSON.stringify((await readOriginalGeometryTransfer(inherited, source)).blueprint)) :
    gunzipSync(await readFile(archive ? new URL(archive + '/' + sourceVersion + '.json.gz', currentAssets) :
      resolve(nativePath + '.geometry', sourceVersion + '.json.gz')));
  const blueprint = JSON.parse(payload);
  assert.deepEqual([sha(payload), blueprint.id, blueprint.category], [sourceVersion, canonicalId, 'farm-barn']);
  if (!switchback) {
    assert.ok(blueprint.placements.every(cell => ['live:stone', 'live:wood', 'pack4:030'].includes(cell.asset)));
    assert.ok(blueprint.placements.filter(cell => cell.asset === 'pack4:030').length <= 8);
  }
  assert.ok(!catalog.sources.some(entry => entry.canonicalId === canonicalId));
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  payloads.set(sourceVersion, payload);
  geometry[sourceVersion] = archive ?? 'ordinary-desert-production/services';
  entries.push({ canonicalId, sourceVersion, turns, classes: ['village'],
    role: fiber ? 'fiber drying and staffed commerce' : 'grain production and staffed commerce',
    structuralBasis: row.structuralBasis, nativeSnapshot: row.nativeSnapshot,
    native: 'sha256:' + sha(nativeBytes) + '#' + canonicalId, functional: 'sha256:' + sha(installedBytes) + '#' + representative.canonicalId,
    source: row.producer, placement: row.placement, ...reviewed });
}
assert.ok(entries.length, 'The native batch contains no new original barns with compatible evidence');
const outcome = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads,
  candidateOnly: switchback });
console.log(JSON.stringify({ ...outcome, milliseconds: Math.round(performance.now() - started) }));
