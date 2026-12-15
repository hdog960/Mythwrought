import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildStageCacheManifest } from '../../scripts/ci/build-stage-cache-manifest.mjs';

const [base, candidate, fixturesPath, ...extra] = process.argv.slice(2);
assert.ok(base && candidate && fixturesPath && !extra.length, 'Pass verified v1256 stage, new candidate path and exact scoped native fixture');
const sourceHead = '3e327015be08f34667c54d6f7bd3f36ec4cd4e6e';
const baseDigest = 'b71b71757e27580d3a3f0ce61e83740f87dff88984edde166a1c05ebad4da255';
const baseRelease = '20261214-oasiscourt-and-brassfan-rc1';
const release = '20261214-sunspire-private-rc1';
const version = '20261214-v125601';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const baseline = await readFile(resolve(base, 'nonblock-stage-assets.json'));
assert.equal(sha(baseline), baseDigest);
const { assets } = JSON.parse(baseline);
const fixtureBytes = await readFile(fixturesPath);
const fixture = JSON.parse(fixtureBytes);
assert.equal(fixture.productionQualified, false);
assert.equal(fixture.wholeSettlementQualified, false);
const knownPlacements = {
  'civ:surface-v1:1467945716:3:-1': '1d7faeae4e6f7581dd4f3c1f59dd1bb76e9d74d44f0c99f316a05b2d462e092b',
  'civ:surface-v1:1417612859:0:-4': 'afd6181f6e1b16c0e8d828ee5072ab3b88d499c92b1800b6b50b172ccb30fcb3',
};
assert.equal(fixture.rows.length, Object.keys(knownPlacements).length);
const scopePins = Object.fromEntries(fixture.rows.map(row => {
  assert.equal(sha(row.placement), knownPlacements[row.identity.site]);
  assert.deepEqual([sha(row.placement), sha(row.paving)], [row.placementSha256, row.pavingSha256]);
  assert.ok(row.course.forward.ok && row.course.reverse.ok && row.pavingCells > 0);
  return [row.identity.site, [row.placementSha256, row.pavingSha256]];
}));
const geometryURL = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-sunspire-school-1287-blueprint.json.gz', import.meta.url);
const geometry = await readFile(geometryURL);
assert.equal(sha(gunzipSync(geometry)), fixture.version);

await mkdir(candidate);
for (const [entry, digest] of Object.entries(assets)) {
  const name = entry === './' ? 'index.html' : entry;
  const input = resolve(base, name), output = resolve(candidate, name);
  assert.equal(sha(await readFile(input)), digest, entry);
  await mkdir(dirname(output), { recursive: true });
  await copyFile(input, output);
}
for (const extra of ['sw-m5.js', 'recover.html', 'manifest.webmanifest']) await copyFile(resolve(base, extra), resolve(candidate, extra));
async function edit(name, transform) {
  const path = resolve(candidate, name);
  const before = await readFile(path, 'utf8'), after = transform(before);
  assert.notEqual(after, before, 'Expected private stage edit in ' + name);
  await writeFile(path, after);
}
const root = new URL('../../', import.meta.url);
for (const module of ['src/civilization/ordinary-desert-village.mjs', 'src/civilization/original-desert-city-services.mjs'])
  await copyFile(new URL(module, root), resolve(candidate, module));
const servedGeometry = './assets/civilization/sunspire-scoped-original.json.gz';
await writeFile(resolve(candidate, servedGeometry), geometry, { flag: 'wx' });
const privateModule = 'src/civilization/sunspire-school.mjs';
const live = await readFile(new URL(privateModule, root), 'utf8');
const hook = 'const blueprint = await catalog?.loadBlueprint(sunspireSchoolId, { settlement: \'city\', version: sourceVersion });';
assert.ok(live.includes(hook));
const scopedTransport = [
  'const scopedPins = ' + JSON.stringify(scopePins) + ';',
  'async function readPrivateSunspire(scope, placement, paving) {',
  "  const url = new URL(globalThis.location.href);",
  "  if (!['localhost', '127.0.0.1'].includes(url.hostname) || !url.searchParams.has('alpha-preview')) return null;",
  '  const pin = scopedPins[scope.site];',
  '  if (!pin || pin[0] !== placement || pin[1] !== paving) return null;',
  "  const response = await fetch(new URL('../../assets/civilization/sunspire-scoped-original.json.gz', import.meta.url));",
  '  if (!response.ok || !response.body) return null;',
  "  const raw = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();",
  "  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', raw))].map(byte => byte.toString(16).padStart(2, '0')).join('');",
  "  return digest === sourceVersion ? JSON.parse(new TextDecoder().decode(raw)) : null;",
  '}',
].join('\n');
await writeFile(resolve(candidate, privateModule), live
  .replace('export const sunspireSchoolId', scopedTransport + '\n\nexport const sunspireSchoolId')
  .replace('{ scope, placement, paving, placementSha256 }, catalog)', '{ scope, placement, paving, placementSha256, pavedStageSha256 }, catalog)')
  .replace(hook, hook.slice(0, -1) + ' ??\n    await readPrivateSunspire(scope, placementSha256, pavedStageSha256);'),
{ flag: 'wx' });
await edit('src/main.mjs', source => source.replace('      ordinaryVillageWorkday(occupation,site){', [
  '      ordinarySunspireVisit(site){',
  "        const visit=ordinaryStock.find(owner=>owner.site===site)?.observe();",
  "        return visit?.label==='Sunspire Open-Sky Mosaic School'?visit:null;",
  '      },',
  '      ordinaryVillageWorkday(occupation,site){',
].join('\n')));
await edit('sw-m5.js', source => source.replaceAll(baseRelease, release).replace('const SOURCE_ASSETS=[\n',
  'const SOURCE_ASSETS=[\n  "./' + privateModule + '",\n  "' + servedGeometry + '",\n'));
await edit('sw-nonblock-stage.js', source => source.replaceAll(baseRelease, release).replace("const STAGE_VERSION='20261214-v1256'", "const STAGE_VERSION='" + version + "'"));
const manifest = await buildStageCacheManifest(candidate, { updatePins: true });
assert.equal(manifest.version, version);
const manifestBytes = JSON.stringify(manifest, null, 2) + '\n';
await writeFile(resolve(candidate, 'nonblock-stage-assets.json'), manifestBytes, { flag: 'wx' });
const prefix = './assets/civilization/ordinary-desert-production/';
const pinsFile = await readFile(resolve(candidate, prefix + 'catalog-pins.mjs'), 'utf8');
const { geometry: productionGeometry } = JSON.parse(/^export const pins = (\{[\s\S]*\});\s*$/.exec(pinsFile)[1]);
const geometryEntries = new Set(Object.entries(productionGeometry).map(([pin, directory]) =>
  './assets/civilization/' + directory + '/' + pin + '.json.gz'));
assert.equal(geometryEntries.size, 196);
const unchanged = Object.entries(assets).filter(([entry]) => entry.startsWith(prefix) || geometryEntries.has(entry));
assert.ok([...geometryEntries].every(entry => Object.hasOwn(assets, entry)));
assert.ok(unchanged.every(([entry, digest]) => manifest.assets[entry] === digest));
const approvalsPath = prefix + 'production-approvals.json.gz';
const approvals = JSON.parse(gunzipSync(await readFile(resolve(candidate, approvalsPath))));
assert.equal(approvals.admissions.length, 196);
assert.ok(approvals.admissions.every(row => row.canonicalId !== 'r4:schoolhouse:desert:large:01'));
for (const entry of ['./' + privateModule, servedGeometry]) assert.match(manifest.assets[entry], /^[a-f0-9]{64}$/);
console.log(JSON.stringify({ sourceHead, baseDigest, version, release, fixtureSha256: sha(fixtureBytes),
  manifestSha256: sha(manifestBytes), assets: Object.keys(manifest.assets).length, qualifiedVersions: approvals.admissions.length,
  productionAssetHashes: unchanged.length, sourceVersion: fixture.version, scopePins }));
