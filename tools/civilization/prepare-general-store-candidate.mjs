// PENDING CANDIDATE ONLY. Prepares one detached build for installed general store job runs. It approves nothing; never commit or publish the result.
//   node tools/civilization/prepare-general-store-candidate.mjs BUILDER NEW_OUTPUT NATIVE_REPORT...
// Run from the root of a detached checkout. Each native report must hold one accepted placement of a registered store that the catalog does not carry yet.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { generalStoreSources } from '../../src/civilization/original-general-store.mjs';
import { bindPendingWriterSources } from './prestige-qualification-flow.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const [builder, output, ...reports] = process.argv.slice(2), sha = bytes => createHash('sha256').update(bytes).digest('hex');
assert.ok(output && reports.length, 'Pass BUILDER NEW_OUTPUT NATIVE_REPORT...');
const production = 'assets/civilization/ordinary-desert-production';
const natives = await Promise.all(reports.map(async path => {
  const bytes = await readFile(path), { saveUnchanged, results: [row] } = JSON.parse(bytes);
  assert.ok(saveUnchanged && row.state === 'native-placement', 'Not an accepted native placement: ' + path);
  const source = generalStoreSources.find(candidate => candidate.canonicalId === row.canonicalId && candidate.sourceVersion === row.sourceVersion);
  assert.ok(source, 'Not a registered general store: ' + row.canonicalId);
  return { source, evidence: 'sha256:' + sha(bytes) + '#' + row.canonicalId };
}));

// The stock pending binder reads each exact original from the frozen Builder and re-derives its placement contract.
const pending = await bindPendingWriterSources({ root: process.cwd(), builder: resolve(builder),
  entries: natives.map(({ source: { canonicalId, sourceVersion, biome, placementSha256 } }) => ({ canonicalId, sourceVersion, biome, placementContractSha256: placementSha256 })) });
const { builderHead, builderTree } = pending, stock = await openOriginalServiceProduction(production, { builderHead, builderTree });
const { catalog, geometry, payloads } = pending.prepareTransfer(stock), notYet = 'sha256:' + '0'.repeat(64) + '#pending-installed-run';
const result = await writeOriginalServiceProduction({ output: resolve(output), builderHead, builderTree, catalog, packet: stock.packet, geometry, payloads, candidateOnly: true,
  entries: pending.bound.map((entry, index) => ({ ...entry, role: natives[index].source.occupation ?? natives[index].source.worker?.occupation ?? 'shopkeeper', classes: ['village'], turns: 0, native: natives[index].evidence, functional: notYet, originalVisual: notYet })) });
const { status } = JSON.parse(await readFile(resolve(output, 'decision.json')));
assert.equal(status, 'pending-canonical-review');

// Lay it over this detached tree only, then reseal the offline manifest.
await cp(resolve(output), production, { recursive: true });
execFileSync(process.execPath, ['scripts/ci/build-stage-cache-manifest.mjs'], { stdio: 'inherit' });
console.log(JSON.stringify({ status, admitted: false, stores: natives.map(({ source }) => source.canonicalId), ...result, MANIFEST_SHA256: sha(await readFile('nonblock-stage-assets.json')) }, null, 2));
