import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { buildStageCacheManifest } from '../../scripts/ci/build-stage-cache-manifest.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { packTerrainRuns } from '../../src/terrain-save-runs.mjs';
import { openManual14CityTownReceipts } from './inspect-manual14-city-town-receipts.mjs';

const [base, expectedManifest, output, ...extra] = process.argv.slice(2);
assert.ok(base && /^[\da-f]{64}$/.test(expectedManifest) && output && !extra.length,
  'Pass the verified base stage, its manifest SHA-256 and a new private stage directory');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const baseline = await readFile(resolve(base, 'nonblock-stage-assets.json'));
assert.equal(sha(baseline), expectedManifest);
const { version: baseVersion, assets } = JSON.parse(baseline);
const sourceModule = 'src/civilization/reviewed-authored-source.mjs';
const worker = await readFile(resolve(base, 'sw-m5.js'), 'utf8');
const baseRelease = /^const ASSET_RELEASE='([^']+)';$/m.exec(worker)?.[1];
assert.ok(baseRelease && /^\d{8}-v\d+$/.test(baseVersion));
const release = '20261214-private-joint-city-town-expanded-rc1';
const version = baseVersion + '01';

const { sources, report: { seed, generator, cases } } = await openManual14CityTownReceipts();
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const directory = './assets/civilization/private-city-town-expanded/';
const archivePath = name => new URL(name, evidence);
const inputs = await Promise.all(cases.map(async ({ archive, archiveSha256, scope, placementSha256, pavedSha256 }, index) => {
  const bytes = await readFile(archivePath(archive));
  assert.equal(sha(bytes), archiveSha256);
  const source = sources[index];
  assert.equal(scope.site, source.site);
  const { stage } = openVillagePlacementStage(source.record, scope);
  const { runs } = packTerrainRuns(stage.staged.base[0]);
  const name = `site-${index + 1}.json.gz`;
  return { name, bytes, pin: { site: scope.site, bytes: bytes.length, archiveSha256, placementSha256, sha256: pavedSha256 },
    packed: { site: scope.site, sha256: pavedSha256, buildings: stage.plots.length, runs } };
}));
const terrainName = 'terrain-runs.json.gz';
const terrain = gzipSync(JSON.stringify({ version: 1, seed, generator, sites: inputs.map(input => input.packed) }));
const terrainPin = { bytes: terrain.length, archiveSha256: sha(terrain) };
const pinCode = (pin, name) => `{ ...${JSON.stringify(pin)}, url: new URL(${JSON.stringify('../../' + directory.slice(2) + name)}, import.meta.url) }`;

await mkdir(output);
for (const [entry, digest] of Object.entries(assets)) {
  const name = entry === './' ? 'index.html' : entry;
  const input = resolve(base, name), target = resolve(output, name);
  assert.equal(sha(await readFile(input)), digest, entry);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(input, target);
}
for (const file of ['recover.html', 'recover.mjs']) {
  if (!Object.hasOwn(assets, './' + file)) await copyFile(resolve(base, file), resolve(output, file));
}
await mkdir(resolve(output, directory), { recursive: true });
for (const { name, bytes } of inputs) await writeFile(resolve(output, directory, name), bytes, { flag: 'wx' });
await writeFile(resolve(output, directory, terrainName), terrain, { flag: 'wx' });

const modulePath = resolve(output, sourceModule);
const module = await readFile(modulePath, 'utf8');
const declaration = 'const reviewedWorlds = new Map([[reviewedAuthoredSeed, { generator, editions }]]);';
assert.ok(module.includes(declaration), 'The verified base must contain the reviewed source registry');
const privateEdition = [
  declaration,
  'if (["127.0.0.1", "localhost", "[::1]"].includes(globalThis.location?.hostname)) {',
  `  reviewedWorlds.set(${seed}, { generator: ${JSON.stringify(generator)}, editions: { 1: {`,
  '    expandedConstruction: true,',
  `    sites: [${inputs.map(({ pin, name }) => pinCode(pin, name)).join(', ')}],`,
  `    terrainArchive: ${pinCode(terrainPin, terrainName)},`,
  '  } } });',
  '}',
].join('\n');
await writeFile(modulePath, module.replace(declaration, privateEdition));
const newAssets = [...inputs.map(input => input.name), terrainName].map(name => directory + name);
const anchor = 'const SOURCE_ASSETS=[\n';
assert.ok(worker.includes(anchor));
await writeFile(resolve(output, 'sw-m5.js'), worker.replaceAll(baseRelease, release)
  .replace(anchor, anchor + newAssets.map(name => `  ${JSON.stringify(name)},\n`).join('')));
const stageWorker = resolve(output, 'sw-nonblock-stage.js');
const stage = await readFile(stageWorker, 'utf8');
await writeFile(stageWorker, stage.replaceAll(baseRelease, release).replace(baseVersion, version));
const manifest = await buildStageCacheManifest(output, { updatePins: true });
assert.equal(manifest.version, version);
for (const name of newAssets) assert.ok(manifest.assets[name]);
assert.ok(Object.entries(assets).every(([name, hash]) => !name.startsWith('./assets/civilization/') ||
  manifest.assets[name] === hash), 'The private stage must retain all existing Civilization catalog assets');
const bytes = JSON.stringify(manifest, null, 2) + '\n';
await writeFile(resolve(output, 'nonblock-stage-assets.json'), bytes, { flag: 'wx' });
console.log(JSON.stringify({ release, version, baseManifestSha256: expectedManifest, manifestSha256: sha(bytes),
  seed, generator, archivePins: inputs.map(input => input.pin), terrainPin, assets: Object.keys(manifest.assets).length,
  productionCatalogChanged: false }));
