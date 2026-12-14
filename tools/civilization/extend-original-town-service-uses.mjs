import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { openProductionBoundedSettlementCatalog } from '../../src/civilization/bounded-building-source.mjs';
import { representedSettlementFunctions } from '../../src/civilization/settlement-catalog-offer.mjs';
import { openOriginalServiceProduction } from './write-original-service-production.mjs';

const [production, output, ...extra] = process.argv.slice(2);
assert.ok(production && output && !extra.length, 'Pass the pinned production catalog and a new output directory');
const began = performance.now();
const builderHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const builderTree = '37724a4ae58188243c8482dc97f36ba1cdc39b37';
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-13/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { catalog, packet, geometry } = await openOriginalServiceProduction(production, { builderHead, builderTree });
const scopes = new Map([
  ['ordinary-siltarch-lodging-production-decision.json', 'lodging'],
  ['ordinary-four-original-inns-production-decisions.json', 'lodging'],
  ['ordinary-desert-production-nine-versions.json', 'specialized-trade'],
]);
const sources = new Map(catalog.sources.map(source => [source.canonicalId, source]));
const admissions = new Map(packet.admissions.map(admission => [admission.canonicalId, admission]));
const checked = [];
for (const [file, role] of scopes) {
  const bytes = await readFile(new URL(file, evidence));
  const proof = JSON.parse(bytes);
  assert.deepEqual([proof.builderHead, proof.builderTree], [builderHead, builderTree]);
  const originals = role === 'lodging' ? proof.entries : proof.buildings.filter(row => row.canonicalId === 'r2:butcher:desert:small:01');
  const scope = role === 'lodging' ? 'staffed paid lodging' : 'original Redwash commerce and replenishment';
  for (const original of originals) {
    const { canonicalId, sourceVersion, turns = original.orientation } = original;
    const source = sources.get(canonicalId), admission = admissions.get(canonicalId);
    const previous = 'sha256:' + sha(bytes) + '#' + canonicalId;
    assert.deepEqual([source.version, admission.sourceVersion, admission.placement.sourceVersion, admission.receipts.approval],
      [sourceVersion, sourceVersion, sourceVersion, previous]);
    assert.deepEqual(admission.settlements, ['village']);
    assert.deepEqual(admission.placement.orientations, [turns]);
    const placement = sha(JSON.stringify(admission.placement));
    if (role === 'lodging') {
      assert.equal(original.role, scope);
      assert.equal(original.placementContractSha256, placement);
      assert.ok(original.guestRooms >= 2 && original.functional && original.native);
      assert.deepEqual([admission.receipts.structural, admission.receipts.functional], [original.native, original.functional]);
    } else {
      assert.ok(original.originalBuySell && original.originalSupply && original.nativeDoorway && original.placements.length >= 2);
    }
    checked.push({ canonicalId, sourceVersion, role, scope, turns, previousApproval: previous, placementContractSha256: placement,
      classes: ['village', 'town'], retainedEvidence: { ...admission.receipts } });
  }
}
assert.equal(new Set(checked.map(row => row.canonicalId)).size, 6);
const record = JSON.stringify({ schema: 'mythwrought.original-service-eligibility.v1', builderHead, builderTree,
  previousProductionVersions: admissions.size, additionalTownUses: checked.length, settlementPlacementsApproved: 0,
  entries: checked }, null, 2) + '\n';
const decision = sha(record);
const index = JSON.stringify(catalog);
assert.equal(sha(index), packet.indexSha256);
for (const use of checked) {
  const admission = admissions.get(use.canonicalId);
  admission.settlements = use.classes;
  admission.receipts.approval = 'sha256:' + decision + '#' + use.canonicalId;
}
const approvals = JSON.stringify(packet);
const pins = { expectedBuilderHead: builderHead, expectedIndexBytes: Buffer.byteLength(index), expectedIndexSha256: sha(index),
  expectedApprovalBytes: Buffer.byteLength(approvals), expectedApprovalSha256: sha(approvals), geometry };
let geometryReads = 0;
const opened = await openProductionBoundedSettlementCatalog('http://localhost/ordinary-town-services/', { ...pins, createBuildingCatalog,
  fetchGeometry(url) {
    const file = url.pathname.split('/').at(-1);
    if (file === 'catalog.json') return new Response(index);
    if (file === 'production-approvals.json') return new Response(approvals);
    geometryReads++;
    throw Error('Metadata-only eligibility attempted a geometry read');
  },
});
assert.equal(opened.qualifiedVersions, admissions.size);
assert.equal(opened.catalog.query({}).length, 3030);
for (const use of checked) {
  const entry = opened.catalog.get(use.canonicalId);
  assert.ok(['small', 'medium'].includes(entry.size));
  assert.ok(representedSettlementFunctions('town', [entry.category]).includes(use.role));
  assert.deepEqual(entry.settlements, ['town', 'village']);
  assert.equal(entry.biome, use.canonicalId.split(':')[2]);
  assert.deepEqual(entry.placement.surfaceKinds, admissions.get(use.canonicalId).placement.surfaceKinds);
  assert.equal(entry.sourceVersion, use.sourceVersion);
}
await mkdir(output);
await Promise.all([
  writeFile(resolve(output, 'production-approvals.json.gz'), gzipSync(approvals), { flag: 'wx' }),
  writeFile(resolve(output, 'catalog-pins.mjs'), 'export const pins = ' + JSON.stringify(pins, null, 2) + ';\n', { flag: 'wx' }),
  writeFile(resolve(output, 'decision.json'), record, { flag: 'wx' }),
]);
console.log(JSON.stringify({ additionalTownUses: checked.length, qualifiedVersions: opened.qualifiedVersions,
  geometryReads, decisionSha256: decision, milliseconds: Math.round(performance.now() - began) }));
