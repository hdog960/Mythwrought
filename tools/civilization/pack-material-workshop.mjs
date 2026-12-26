// Package only a completed one-site run. Never copy a browser profile or change a catalog.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { verifyMaterialWorkshop } from './verify-material-workshop.mjs';

const [build, lot, run, out] = process.argv.slice(2);
assert.ok(out, 'Pass PRIVATE_BUILD NATIVE_DIR BROWSER_DIR NEW_EVIDENCE_DIR');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = await readFile(resolve(run, 'report.json')), report = JSON.parse(bytes);
assert.ok(report.verified && report.jobReady && report.admitted === false);
const { canonicalId: id, sourceVersion: version } = report.plot;
const decision = JSON.parse(await readFile(resolve(build, 'candidate/decision.json')));
assert.equal(decision.status, 'pending-canonical-review');
const source = decision.entries.find(e => e.canonicalId === id && e.sourceVersion === version);
assert.equal(source.role, report.role);
assert.equal(source.native, 'sha256:' + report.nativeSha256 + '#' + id);
const service = await readFile(resolve(build, 'candidate/services/' + version + '.json.gz'));
const blueprint = gunzipSync(service);
assert.equal(sha(blueprint), version);
await mkdir(out);
const write = (name, body) => writeFile(resolve(out, name), body, { flag: 'wx' });
for (const file of ['report.json', 'witness.json', 'ledger.json', 'workday.json', 'cold-audit.json', 'front.png',
  'worker.png', 'quote.png', 'trade.png', 'settings-save.png', 'cold-worker.png']) await write(file, await readFile(resolve(run, file)));
for (const file of ['native.json', 'pair.json']) await write(file, await readFile(resolve(lot, file)));
await write('private-manifest.json', await readFile(resolve(build, 'nonblock-stage-assets.json')));
await write('actual-runner.mjs', await readFile(resolve(build, 'tests/civ-material-workshop-browser.mjs')));
await write('service.json.gz', service);
await write('original-source.json', blueprint);
const receipt = {
  schema: 'mythwrought.material-workshop-one-site.v1', id, version, role: report.role, workerId: report.workerId,
  ...(JSON.parse(blueprint).id !== id && { producerId: JSON.parse(blueprint).id }),
  source: source.source, builderHead: decision.builderHead, builderTree: decision.builderTree,
  placementContractSha256: source.placementContractSha256, scope: report.scope, origin: report.plot.origin,
  settlement: report.name, fixtures: report.fixtures, deliveries: report.restock,
  verifiedFunctional: true, ordinarySitesVerified: 1, catalogSitesRequired: 2, admitted: false,
  reportSha256: sha(bytes), nativeSha256: report.nativeSha256, nativePairSha256: report.pairSha256,
  manifestSha256: report.manifestSha256,
};
await write('job-ready-receipt.json', JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(verifyMaterialWorkshop(out)));
