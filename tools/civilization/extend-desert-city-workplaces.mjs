import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openProductionBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { settlementClassForSite, settlementLandmarkId } from '../../src/civilization/settlement-identity.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, installedPath, cityBathPath, cityBarnPath, ...terrainPaths] = process.argv.slice(2);
assert.ok(builder && production && output && installedPath && cityBathPath && cityBarnPath &&
  terrainPaths.length === 2 && new Set(terrainPaths).size === 2,
'Pass BUILDER PRODUCTION OUTPUT INSTALLED_ORDINARY_WORKPLACES CITY_BATH CITY_BARN and two independent City placement reports.');
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = (bytes, id) => 'sha256:' + sha(bytes) + '#' + id;
const installedBytes = gunzipSync(await readFile(installedPath));
const installed = JSON.parse(installedBytes);
assert.ok(installed.offline && installed.cold?.exactReceipts && installed.cold.exactLedger);
assert.deepEqual(installed.errors, []);
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
const cityInstalled = await Promise.all([cityBathPath, cityBarnPath].map(async path => {
  const bytes = await readFile(path);
  return { bytes, data: JSON.parse(bytes) };
}));
assert.equal(cityInstalled[0].data.release, cityInstalled[1].data.release);
const terrain = await Promise.all(terrainPaths.map(async path => {
  const bytes = await readFile(path), data = JSON.parse(bytes);
  assert.deepEqual([data.builderHead, data.builderTree], [builderHead, builderTree]);
  assert.ok(data.saveUnchanged && data.site.biome === 'desert' && settlementClassForSite(data.site.id) === 'city');
  return { data, bytes };
}));
assert.equal(new Set(terrain.map(({ data }) => data.seed)).size, 2);

const entries = [];
for (const [canonicalId, occupation, worker, intent, city] of [
  ['r1:bathhouse:desert:medium:001', 'bath-attendant', installed.bath?.attendant, 'attend-warm-room', cityInstalled[0]],
  ['r1:farm-barn:desert:medium:001', 'barn-worker', installed.barn?.worker, 'attend-cart-receiving', cityInstalled[1]],
]) {
  const prior = packet.admissions.find(row => row.canonicalId === canonicalId);
  const source = sources.get(canonicalId), entry = inherited.get(canonicalId);
  assert.ok(prior?.settlements.includes('village') && !prior.settlements.includes('city') && entry.size === 'medium');
  assert.equal(prior.sourceVersion, source.version);
  assert.equal(git('rev-parse', builderHead + ':' + source.sourcePath), source.sourceBlob);
  assert.ok(worker?.actor.grounded && worker.intent === intent && installed.liveVillage.citizens.includes(worker.id));
  const placements = terrain.map(({ data, bytes }) => {
    const row = data.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === prior.sourceVersion);
    assert.equal(row?.state, 'native-placement');
    const { accepted } = row;
    assert.ok(prior.placement.orientations.includes(accepted.turns) && accepted.foundations > 0 && accepted.mountedEntrances.length === 1);
    assert.equal(accepted.interiors.occupation, occupation);
    assert.ok(accepted.interiors.route.length > 1 && accepted.interiors.publicCell.length === 3);
    return { site: data.site.id, origin: accepted.origin, turns: accepted.turns, stage: accepted.stageSha256,
      route: accepted.interiors.route, public: accepted.interiors.publicCell, native: receipt(bytes, canonicalId) };
  });
  assert.equal(new Set(placements.map(({ turns }) => turns)).size, 1);
  const activePlacement = placements.find(row => row.site === city.data.identity.site && row.stage === city.data.stageSha256);
  assert.ok(activePlacement && city.data.canonicalId === canonicalId && city.data.sourceVersion === prior.sourceVersion &&
    city.data.workday.worldExact && city.data.workday.citizen.actor.grounded && city.data.workday.citizen.intent === intent &&
    city.data.cold.exactWorkday && city.data.cold.exactLedger && city.data.cold.offline);
  assert.deepEqual([city.data.errors, city.data.workday.visit.point], [[], activePlacement.public]);
  if (occupation === 'barn-worker') {
    assert.equal(JSON.parse(city.data.output.outcome).merchantId, canonicalId);
    assert.equal(JSON.parse(city.data.purchase.outcome).quantity, 1);
  }
  const classes = [...prior.settlements, 'city'];
  entries.push({ canonicalId, sourceVersion: prior.sourceVersion, classes, turns: placements[0].turns, placements,
    priorReceipts: { ...prior.receipts }, sharedInstalledWorkday: receipt(installedBytes, canonicalId),
    cityWorkplace: receipt(city.bytes, canonicalId),
    source: { path: source.sourcePath, blob: source.sourceBlob } });
  prior.settlements = classes;
}
assert.equal(installed.barn.grain.merchantId, entries[1].canonicalId);
assert.equal(installed.bath.bathMapId, settlementLandmarkId(installed.liveVillage.site.site, 'saffron-court-bathhouse'));
const decision = JSON.stringify({ schema: 'mythwrought.desert-city-workplace-eligibility.v1', builderHead, builderTree,
  additionalCityUses: entries.length, qualifiedVersions: packet.admissions.length, entries }, null, 2) + '\n';
for (const { canonicalId } of entries) packet.admissions.find(row => row.canonicalId === canonicalId).receipts.approval = receipt(Buffer.from(decision), canonicalId);
const index = JSON.stringify(catalog), approvals = JSON.stringify(packet);
const pins = { expectedBuilderHead: builderHead, expectedIndexBytes: Buffer.byteLength(index), expectedIndexSha256: sha(index),
  expectedApprovalBytes: Buffer.byteLength(approvals), expectedApprovalSha256: sha(approvals), geometry };
let geometryReads = 0;
const reopened = await openProductionBoundedSettlementCatalog('http://localhost/city-workplaces/', {
  ...pins, createBuildingCatalog, async fetchGeometry(url) {
    const name = url.pathname.split('/').at(-1);
    if (name === 'catalog.json') return new Response(index);
    if (name === 'production-approvals.json') return new Response(approvals);
    geometryReads++;
    return new Response(gunzipSync(await readFile(resolve(production, '..', geometry[name.slice(0, -5)], name + '.gz'))));
  },
});
assert.equal(reopened.qualifiedVersions, packet.admissions.length);
assert.equal(reopened.catalog.query({}).length, 3030);
for (const { canonicalId, sourceVersion } of entries) {
  assert.ok(reopened.catalog.get(canonicalId).settlements.includes('city'));
  assert.equal((await reopened.catalog.inspectPlacementSource(canonicalId, sourceVersion)).blueprint.id, canonicalId);
}
assert.equal(geometryReads, entries.length);
await mkdir(output);
await Promise.all([writeFile(resolve(output, 'production-approvals.json.gz'), gzipSync(approvals)),
  writeFile(resolve(output, 'catalog-pins.mjs'), 'export const pins = ' + JSON.stringify(pins, null, 2) + ';\n'),
  writeFile(resolve(output, 'decision.json'), decision)]);
console.log(JSON.stringify({ additionalCityUses: entries.length, qualifiedVersions: reopened.qualifiedVersions, geometryReads,
  decisionSha256: sha(decision), milliseconds: Math.round(performance.now() - started) }));
