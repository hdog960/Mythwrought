import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { cinnabarProduceWorkday } from '../../src/civilization/original-cinnabar-produce.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, ...evidenceFiles] = process.argv.slice(2);
assert.ok(builder && production && output && evidenceFiles.length >= 3 && evidenceFiles.length % 3 === 0,
  'Supply the pinned Builder, prior packet, output and triples of terrain, native workday and installed commerce reports');

const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const qualify = async path => {
  const bytes = await readFile(path);
  return { report: JSON.parse(bytes), digest: 'sha256:' + sha(bytes) };
};
const markets = new Map([[cinnabarProduceWorkday.canonicalId, { workday: cinnabarProduceWorkday, classes: ['town'],
  archivedGeometry: 'negative1247-v55-eastern-desert-town' }]]);
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const [{ catalog, packet, geometry }, index] = await Promise.all([
  openOriginalServiceProduction(production, { builderHead, builderTree }),
  readFile(resolve(builder, 'docs/building-pool/unified/qualification/fixture-placement-candidates.json'), 'utf8').then(JSON.parse),
]);
const originals = new Map(index.rows.map(row => [row.canonicalId, row]));
const entries = [], payloads = new Map();

for (let i = 0; i < evidenceFiles.length; i += 3) {
  const [terrain, native, installed] = await Promise.all(evidenceFiles.slice(i, i + 3).map(qualify));
  const { canonicalId, sourceVersion } = native.report;
  const market = markets.get(canonicalId), source = sources.get(canonicalId), original = originals.get(canonicalId);
  assert.ok(market && source && original, 'An original market requires a registered stock workday and Builder placement');
  const { workday, classes, archivedGeometry } = market;
  const { placement } = original;
  const metadata = inherited.get(canonicalId);
  assert.deepEqual([metadata.category, original.sourceVersion, source.version, workday.sourceVersion, placement.orientations],
    ['market-square', sourceVersion, sourceVersion, sourceVersion, [workday.turns]]);
  assert.equal(git('rev-parse', `${builderHead}:${source.sourcePath}`), source.sourceBlob);
  assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));

  assert.deepEqual([terrain.report.builderHead, terrain.report.builderTree, terrain.report.biome], [builderHead, builderTree, metadata.biome]);
  const candidates = terrain.report.rows.flatMap(({ site, results }) => results.flatMap(result =>
    result.canonicalId === canonicalId && result.sourceVersion === sourceVersion && result.payload === sourceVersion &&
      site.biome === metadata.biome && classes.includes(site.classification) ? result.tested.map(test => ({ site, test })) : []));
  const generated = candidates.find(({ test }) => test.turns === workday.turns && test.approach.length > 1 &&
    test.foundationCells > 0 && test.circulation.reachedPositions > 0 && test.workday?.verifiedMovementTicks.every(ticks => ticks > 0));
  assert.ok(generated, 'The original market needs an independent native placement with a connected approach');

  const { pass, errors, produce } = installed.report;
  assert.equal(pass, true);
  assert.deepEqual(errors, []);
  const { terms, placementReference } = produce.stall.binding;
  const { digest: installedDigest, site, seed, generator } = JSON.parse(placementReference);
  assert.notEqual(installedDigest, generated.test.stageSha256);
  assert.deepEqual([site, seed, generator, installedDigest],
    [installed.report.scope.site, installed.report.scope.seed, installed.report.scope.generator, installed.report.placementSha256]);
  for (const stage of [generated.test.stageSha256, installedDigest]) {
    const row = native.report.rows.find(row => row.stage === stage);
    assert.deepEqual([row?.plot.canonicalId, row?.plot.sourceVersion, row?.plot.turns], [canonicalId, sourceVersion, workday.turns]);
    const { fixtures, localRoute, visitor, verifiedMovementTicks } = row.witness;
    assert.deepEqual([fixtures, localRoute, visitor.name, visitor.cell, visitor.floor],
      [workday.fixtures, workday.route, workday.stall, workday.publicCell, workday.floor]);
    assert.ok(verifiedMovementTicks.length === 2 && verifiedMovementTicks.every(ticks => ticks > 0));
  }
  assert.deepEqual([terms.placementVersion, terms.originalStall.buildingId, terms.originalStall.name, terms.merchantId],
    [sourceVersion, canonicalId, workday.stall, `${canonicalId}/stall/${workday.stall}`]);
  const delivered = JSON.parse(produce.delivery.outcome);
  assert.deepEqual([produce.delivery.request.source, delivered.kind, delivered.merchantId, delivered.itemId],
    ['civ:commerce:restock', 'adventure-merchant-restock', terms.merchantId, terms.itemId]);
  assert.ok(produce.vendor.actor.grounded && produce.vendor.completedCycles > 0 && produce.reached.onGround &&
    produce.neighborRefused && produce.exactColdCommerce && produce.inventory[terms.itemId] > 0 && produce.wallet < terms.playerFunds &&
    produce.stall.account.funds > terms.merchantFunds && produce.stall.account.lastSupplyCycle === delivered.cycle);

  const payload = gunzipSync(await readFile(resolve(production, '..', archivedGeometry, sourceVersion + '.json.gz')));
  const blueprint = JSON.parse(payload);
  assert.equal(authenticatePinnedBlueprint(blueprint, source), sourceVersion);
  catalog.sources.push({ ...source, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: source.sourcePath, sourceExport: source.sourceExport,
    sourceBlob: source.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  payloads.set(sourceVersion, payload);
  geometry[sourceVersion] = archivedGeometry;
  entries.push({ canonicalId, sourceVersion, classes, turns: workday.turns, role: 'staffed original market', stall: workday.stall,
    native: `${terrain.digest}#${canonicalId}`, workday: `${native.digest}#${canonicalId}`,
    functional: `${installed.digest}#${canonicalId}`, stage: generated.test.stageSha256, installedStage: installedDigest, archivedGeometry,
    source: { path: source.sourcePath, blob: source.sourceBlob }, placement });
}

const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...result, sourceReads: entries.length, milliseconds: Math.round(performance.now() - began) }));
