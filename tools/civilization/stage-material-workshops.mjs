// Build an isolated, candidate-only test tree outside the checkout. The input catalog stays closed to new admissions.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { materialWorkshops } from '../../src/civilization/original-material-workshops.mjs';
import { bindPendingWriterSources } from './prestige-qualification-flow.mjs';
import { openOriginalServiceProduction, writeOriginalServiceProduction } from './write-original-service-production.mjs';
import { verifyMaterialWorkshopNative } from './material-workshop-native.mjs';

const [builder, output, ...dirs] = process.argv.slice(2);
assert(dirs.length && dirs.length <= 6, 'Pass BUILDER NEW_DIRECTORY and one to six native evidence directories');
const root = await realpath('.'), dest = resolve(output), production = 'assets/civilization/ordinary-desert-production';
assert(!dest.startsWith(root + sep) && root !== dest, 'Use a fresh output outside this checkout');
const rows = await Promise.all(dirs.map(async dir => {
  const { plot, nativeSha256 } = verifyMaterialWorkshopNative(await readFile(resolve(dir, 'native.json')),
    await readFile(resolve(dir, 'pair.json')));
  const row = materialWorkshops.find(r => r.canonicalId === plot.canonicalId && r.sourceVersion === plot.sourceVersion);
  assert(row);
  return { ...row, nativeSha256 };
}));
const pending = await bindPendingWriterSources({ root, builder: resolve(builder), entries: rows });
const { builderHead, builderTree } = pending;
const stock = await openOriginalServiceProduction(production, { builderHead, builderTree });
const { catalog, geometry, payloads } = pending.prepareTransfer(stock);
const notYet = 'sha256:' + '0'.repeat(64) + '#pending-installed-run';
const entries = pending.bound.map((entry, i) => ({
  ...entry, role: rows[i].occupation, classes: [rows[i].classification], turns: 0,
  native: 'sha256:' + rows[i].nativeSha256 + '#' + entry.canonicalId, functional: notYet, originalVisual: notYet,
}));
await mkdir(dest);
const overlay = resolve(dest, 'candidate');
const result = await writeOriginalServiceProduction({
  output: overlay, builderHead, builderTree, catalog, packet: stock.packet, geometry, payloads, candidateOnly: true, entries,
});
assert.equal(JSON.parse(await readFile(resolve(overlay, 'decision.json'))).status, 'pending-canonical-review');
const manifest = 'nonblock-stage-assets.json';
for (const path of ['assets', 'src', 'tests', 'tools', 'scripts', 'package.json', 'recover.html', 'recover.mjs', manifest,
  ...Object.keys(JSON.parse(await readFile(manifest)).assets).filter(path => !['assets', 'src', 'tests', 'tools', 'scripts'].includes(path.split('/')[1]) && path !== './')]) {
  await cp(path, resolve(dest, path), { recursive: true });
}
await cp(overlay, resolve(dest, production), { recursive: true });
for (const args of [[], ['--check']]) {
  execFileSync(process.execPath, ['scripts/ci/build-stage-cache-manifest.mjs', ...args], { cwd: dest, stdio: 'inherit' });
}
const manifestSha256 = createHash('sha256').update(await readFile(resolve(dest, manifest))).digest('hex');
await writeFile(resolve(dest, 'stage.json'), JSON.stringify({ ...result, manifestSha256, admitted: false,
  ids: rows.map(r => r.canonicalId) }, null, 2) + '\n');
console.log(manifestSha256);
