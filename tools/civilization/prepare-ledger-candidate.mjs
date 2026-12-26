// Run in a disposable copy only. Outputs the pending catalog used by the
// installed tests. Neither this packet nor its manifest is a production change.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ledgerSource } from '../../src/civilization/ordinary-ledger-clerk.mjs';
import { bindPendingWriterSources } from './prestige-qualification-flow.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [builder, output, ...directories] = process.argv.slice(2);
assert.ok(directories.length, 'Pass BUILDER EMPTY_OUTPUT ONE_SITE_DIRECTORY...');
assert(!existsSync('.git'), 'Use a disposable copy outside the tracked development checkout');
const production = 'assets/civilization/ordinary-desert-production';
const candidates = await Promise.all(directories.map(async dir => {
  const bytes = await readFile(resolve(dir, 'native-report.json'));
  const { results, site, saveUnchanged } = JSON.parse(bytes);
  const [row] = results, source = ledgerSource({ ...row, turns: row.accepted?.turns });
  const course = row.accepted?.interiors?.clerk;
  assert.ok(results.length === 1 && source && saveUnchanged && row.state === 'native-placement' &&
    site.classification === source.settlement && site.biome === source.biome && course?.outbound.ok && course.returning.ok);
  const { placement, paving } = JSON.parse(await readFile(resolve(dir, 'native-pair.json')));
  assert.deepEqual([sha(placement), sha(paving)], [row.accepted.stageSha256, row.accepted.pavedStageSha256]);
  assert.equal(sha(await readFile(resolve(dir, 'original.json'))), source.sourceVersion);
  return { ...source, placementContractSha256: source.placementSha256, native: 'sha256:' + sha(bytes) + '#' + source.canonicalId };
}));
const pending = await bindPendingWriterSources({ root: process.cwd(), builder: resolve(builder), entries: candidates });
const { builderHead, builderTree } = pending;
const stock = await openOriginalServiceProduction(production, { builderHead, builderTree });
const waiting = 'sha256:' + '0'.repeat(64) + '#pending-installed-run';
await writeOriginalServiceProduction({ output: resolve(output), builderHead, builderTree, packet: stock.packet,
  ...pending.prepareTransfer(stock), candidateOnly: true, entries: pending.bound.map((entry, i) => ({
    ...entry, role: 'clerk', classes: [candidates[i].settlement], turns: 0, native: candidates[i].native,
    functional: waiting, originalVisual: waiting,
  })) });
assert.equal(JSON.parse(await readFile(resolve(output, 'decision.json'))).status, 'pending-canonical-review');
await cp(resolve(output), production, { recursive: true });
execFileSync(process.execPath, ['scripts/ci/build-stage-cache-manifest.mjs'], { stdio: 'inherit' });
console.log(JSON.stringify({ admitted: false, sources: candidates.map(row => row.canonicalId),
  manifestSha256: sha(await readFile('nonblock-stage-assets.json')) }));
