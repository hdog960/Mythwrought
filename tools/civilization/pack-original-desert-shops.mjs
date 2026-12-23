import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { originalDesertShopWorkplaces } from '../../src/civilization/original-desert-shop-workplaces.mjs';
import { originalShopWares } from '../../src/civilization/original-shop-wares.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, production, output, transfers, visualFile, bookshopFile, jewelerFile, first, independent] = process.argv.slice(2);
assert.ok(builder && production && output && transfers && visualFile && bookshopFile && jewelerFile && first && independent,
  'Pass BUILDER PRODUCTION OUTPUT TRANSFERS VISUAL BOOKSHOP_INSTALLED JEWELER_INSTALLED and two native City reports.');
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = (bytes, id) => 'sha256:' + sha(bytes) + '#' + id;
const [{ builderHead, builderTree, git, inherited, sources }, [visualBytes, ...evidence]] = await Promise.all([
  openPinnedBuilderSources(builder), Promise.all([visualFile, bookshopFile, jewelerFile, first, independent].map(path => readFile(path))),
]);
const visual = JSON.parse(visualBytes);
assert.equal(visual.stage, 'verified original shop rendering, grounded circulation and offline recovery');
assert.ok(visual.ownerRecovery.saveBytesEqual && visual.ownerRecovery.legacyEqual && visual.ownerRecovery.gpuErrors === 0 &&
  visual.ownerRecovery.renderer.vertices > 0 && visual.ownerRecovery.renderer.visibleSections > 0 &&
  visual.groundStops.length > 0 && visual.groundStops.every(({ reached }) => reached.onGround && !reached.creative));
assert.deepEqual(visual.errors, []);
const installed = evidence.slice(0, 2).map(bytes => ({ bytes, data: JSON.parse(bytes) }));
const terrain = evidence.slice(2).map(bytes => ({ bytes, data: JSON.parse(bytes) }));
assert.equal(new Set(terrain.map(({ data }) => data.seed)).size, 2);
for (const { data } of terrain) {
  assert.deepEqual([data.builderHead, data.builderTree], [builderHead, builderTree]);
  assert.ok(data.saveUnchanged && data.site.biome === 'desert' && settlementClassForSite(data.site.id) === 'city');
}
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
const { createTradeFixtureContract } = await import(pathToFileURL(resolve(builder, 'tools/building-pool/fixture-placement-contracts.mjs')));
const entries = [], payloads = new Map();
let archiveReads = 0;
// This packet's two reports and representative optical review cover the
// historically admitted medium storefronts only.
const mediumShops = originalDesertShopWorkplaces.filter(({ canonicalId }) => canonicalId.includes(':medium:'));
assert.equal(mediumShops.length, 2);
for (const contract of mediumShops) {
  const { canonicalId, sourceVersion, turns, route, publicCell } = contract;
  const original = sources.get(canonicalId);
  assert.equal(original.version, sourceVersion);
  assert.equal(original.sourceBlob, git('rev-parse', builderHead + ':' + original.sourcePath));
  assert.ok(!catalog.sources.some(row => row.canonicalId === canonicalId) && !packet.admissions.some(row => row.canonicalId === canonicalId));
  const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, original, transfers);
  const placement = createTradeFixtureContract(blueprint, { sourceVersion, turns, maxFoundationCells: 3000 });
  archiveReads += Number(archiveRead);
  assert.deepEqual([blueprint.id, blueprint.title, blueprint.extents.x, blueprint.extents.z],
    [canonicalId, contract.building, contract.extents.x, contract.extents.z]);
  for (const fixture of contract.fixtures) assert.ok(blueprint.voxels.some(cell => cell.material === fixture.asset &&
    cell.physicalVariant === fixture.variant && (cell.orientation ?? 0) === fixture.orientation &&
    [cell.x, cell.y, cell.z].every((coordinate, axis) => coordinate === fixture.at[axis])));
  const placements = terrain.map(({ bytes, data }) => {
    const row = data.results.find(row => row.canonicalId === canonicalId && row.sourceVersion === sourceVersion);
    assert.equal(row?.state, 'native-placement');
    const { accepted } = row, { workday } = accepted.interiors;
    assert.ok(accepted.foundations > 0 && accepted.mountedEntrances.length === placement.entrances.length);
    assert.equal(accepted.turns, turns);
    assert.deepEqual([workday.visitor.cell, workday.localRoute, workday.appearance], [publicCell, route, contract.appearance]);
    assert.ok(workday.verifiedMovementTicks.length === 2 && workday.verifiedMovementTicks.every(ticks => ticks > 0));
    return { site: data.site.id, origin: accepted.origin, turns, stage: accepted.stageSha256, native: receipt(bytes, canonicalId) };
  });
  const proof = installed.find(({ data }) => data.canonicalId === canonicalId);
  assert.ok(proof && proof.data.sourceVersion === sourceVersion && proof.data.release === visual.release);
  const active = placements.find(row => row.site === proof.data.identity.site && row.stage === proof.data.stageSha256);
  assert.ok(active && proof.data.workday.worldExact && proof.data.workday.citizen.actor.grounded &&
    proof.data.workday.citizen.intent === contract.intents.rest[contract.publicShift] && proof.data.cold.offline &&
    proof.data.cold.exactLedger && proof.data.cold.exactWorkday);
  assert.deepEqual([proof.data.errors, proof.data.workday.visit.point], [[], publicCell.map((value, axis) => value + active.origin[axis])]);
  const { item } = originalShopWares.find(row => row.canonicalId === canonicalId);
  const stock = JSON.parse(proof.data.output.outcome), purchase = JSON.parse(proof.data.purchase.outcome);
  assert.deepEqual([stock.merchantId, stock.itemId, purchase.merchantId, purchase.itemId, purchase.quantity],
    [canonicalId, item.id, canonicalId, item.id, 1]);

  const payload = Buffer.from(JSON.stringify(blueprint));
  assert.equal(sha(payload), sourceVersion);
  catalog.sources.push({ ...original, sourceSelection: 'bounded' });
  catalog.geometry.records.push({ canonicalId, version: sourceVersion, sourcePath: original.sourcePath,
    sourceExport: original.sourceExport, sourceBlob: original.sourceBlob, producerId: blueprint.id, bytes: payload.length });
  geometry[sourceVersion] = 'ordinary-desert-production/services';
  payloads.set(sourceVersion, payload);
  entries.push({ canonicalId, sourceVersion, classes: ['city'], turns, item: item.id, role: contract.occupation,
    native: active.native, originalPlacement: active, additionalPlacements: placements.filter(row => row !== active),
    functional: receipt(proof.bytes, canonicalId), originalVisual: receipt(visualBytes, visual.canonicalId),
    source: { path: original.sourcePath, blob: original.sourceBlob }, placement });
}
const representative = entries.find(row => row.canonicalId === visual.canonicalId && row.sourceVersion === visual.sourceVersion);
assert.ok(representative && [representative.originalPlacement, ...representative.additionalPlacements]
  .some(row => row.site === visual.scope.site && row.stage === visual.stageSha256));
const result = await writeOriginalServiceProduction({ output, builderHead, builderTree, catalog, packet, geometry, entries, payloads });
console.log(JSON.stringify({ ...result, archiveReads, transferReads: payloads.size - archiveReads,
  milliseconds: Math.round(performance.now() - started) }));
