import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { readReviewedSnowFixtureOverlays } from './native-hearth-overlay.mjs';

const [builderPath, geometryPath, mode, ...extra] = process.argv.slice(2);
const releases = new Map([
  [undefined, {
    directory: 'seed42', reviewed: 'v390-seed42-reviewed-catalog.json', transport: 'v390-seed42-approval-transport.json',
    stock: 'v390-seed42-stock-reviewed-region.json', stage: '2026-12-05/v362-seed42-terrain-planned-city.stage.json.gz',
  }],
  ['--temperate', {
    directory: 'negative88-temperate', reviewed: 'v392-negative88-temperate-reviewed-catalog.json',
    transport: 'v392-negative88-temperate-city-approval-transport.json', stock: 'v393-negative88-temperate-stock-reviewed-region.json',
    stage: '2026-12-10/v392-negative88-temperate-city.stage.json.gz', native: 'v392-negative88-temperate-city-native.json',
  }],
  ['--woodland', {
    directory: 'negative743-woodland', reviewed: 'v395-woodland-reviewed-catalog.json', transport: 'v395-woodland-approval-transport.json',
    stock: 'v395-woodland-stock-reviewed-region.json', stage: '2026-12-10/v395-woodland.stage.json.gz',
  }],
  ['--generated-desert-village', {
    directory: 'seed27051-desert-village', date: '2026-12-11',
    reviewed: 'v462-generated-village-reviewed-catalog.json', transport: 'v462-generated-village-approval-transport.json',
    stock: 'v462-generated-village-stock-reviewed-region.json', stage: '2026-12-11/v462-generated-village-stage.json.gz',
  }],
  ['--extended-desert-village', {
    directory: 'seed27070-desert-village', date: '2026-12-11', sharedGeometry: 'seed27051-desert-village',
    reviewed: 'v469-v48-desert-village-reviewed-catalog.json', transport: 'v469-v48-desert-village-approval-transport.json',
    stock: 'v469-v48-desert-village-stock-reviewed.json', stage: '2026-12-11/v468-v48-desert-village-stage.json.gz',
  }],
  ['--v51-desert-village', {
    directory: 'seed27193-desert-village', date: '2026-12-11', sharedGeometry: 'seed27051-desert-village',
    reviewed: 'v487-v51-desert-village-reviewed-catalog.json', transport: 'v487-v51-desert-village-approval-transport.json',
    stock: 'v487-v51-desert-village-stock-reviewed.json', stage: '2026-12-11/v487-v51-desert-village-stage.json.gz',
  }],
  ['--v52-desert-village', {
    directory: 'seed27193-v52-desert-village', date: '2026-12-11', sharedGeometry: 'seed27051-desert-village',
    reviewed: 'v491-v52-desert-village-reviewed-catalog.json', transport: 'v491-v52-desert-village-approval-transport.json',
    stock: 'v491-v52-desert-village-stock-reviewed.json', stage: '2026-12-11/v491-v52-desert-village-stage.json.gz',
  }],
  ['--extended-snow', {
    directory: 'seed27070-snow', date: '2026-12-11', sharedGeometry: 'seed180-snow', snowFixtures: true,
    reviewed: 'v470-v48-snow-east-reviewed-catalog.json', transport: 'v470-v48-snow-east-approval-transport.json',
    stock: 'v470-v48-snow-east-stock-reviewed.json', stage: '2026-12-11/v470-v48-snow-east-stage.json.gz',
  }],
  ['--v52-snow', {
    directory: 'seed27193-v52-snow', date: '2026-12-11', sharedGeometry: 'seed180-snow', snowFixtures: true,
    detourApproach: true,
    reviewed: 'v505-v52-snow-reviewed-catalog.json', transport: 'v505-v52-snow-approval-transport.json',
    stock: 'v505-v52-snow-stock-reviewed.json', stage: '2026-12-11/v503-v52-snow-village-stage.json.gz',
  }],
  ['--town', {
    directory: 'seed19-town', reviewed: 'v396-seed19-reviewed-catalog.json', transport: 'v396-seed19-approval-transport.json',
    stock: 'v396-seed19-stock-reviewed-region.json', stage: '2026-12-10/v396-seed19-town.stage.json.gz',
  }],
  ['--larkhollow', {
    directory: 'seed180-larkhollow', reviewed: 'v408-larkhollow-reviewed-catalog.json', transport: 'v408-larkhollow-approval-transport.json',
    stock: 'v408-larkhollow-stock-reviewed-region.json', stage: '2026-12-10/v408-larkhollow-after-snow-mountain.stage.json.gz',
  }],
  ['--brookmere', {
    directory: 'seed180-brookmere', reviewed: 'v410-brookmere-reviewed-catalog.json', transport: 'v410-brookmere-approval-transport.json',
    stock: 'v410-brookmere-stock-reviewed-region.json', stage: '2026-12-10/v410-brookmere-after-larkhollow.stage.json.gz',
  }],
  ['--duneflute', {
    directory: 'seed180-duneflute', reviewed: 'v412-duneflute-reviewed-catalog.json', transport: 'v412-duneflute-approval-transport.json',
    stock: 'v412-duneflute-stock-reviewed-region.json', stage: '2026-12-10/v412-duneflute-after-brookmere.stage.json.gz',
  }],
  ['--mountain', {
    directory: 'seed180-mountain', reviewed: 'v403-mountain-reviewed-catalog.json', transport: 'v403-mountain-approval-transport.json',
    stock: 'v403-mountain-stock-reviewed-region.json', stage: '2026-12-10/v401-mountain-after-snow.stage.json.gz',
  }],
  ['--snow', {
    directory: 'seed180-snow', reviewed: 'v397-snow-reviewed-catalog.json', transport: 'v397-snow-approval-transport.json',
    stock: 'v397-snow-stock-reviewed-region.json', stage: '2026-12-10/v397-snow.stage.json.gz', snowFixtures: true,
  }],
]);
const release = releases.get(mode);
assert.ok(builderPath && geometryPath && !extra.length && release,
  'Pass the pinned Builder checkout, reviewed geometry directory and an optional reviewed district mode.');
const builder = resolve(builderPath), geometry = resolve(geometryPath);
const root = new URL('../../', import.meta.url);
const evidence = new URL('docs/developer-checkpoints/evidence/', root);
const output = new URL('assets/civilization/' + release.directory + '/', root);
const sharedRuntime = new URL('assets/civilization/seed42/catalog-runtime.mjs', root);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const readEvidence = async name => JSON.parse(await readFile(new URL((release.date ?? '2026-12-10') + '/' + name, evidence), 'utf8'));
const [review, transport, stock, bundle, index, packet, native] = await Promise.all([
  readEvidence(release.reviewed), readEvidence(release.transport), readEvidence(release.stock),
  readFile(new URL(release.stage, evidence)),
  readFile(resolve(geometry, 'catalog.json')),
  readFile(resolve(geometry, 'approvals.json')),
  release.native ? readEvidence(release.native) : null,
]);
const { builderHead, scope, placementSha256, pavedStageSha256, selection } = review;
assert.equal(execFileSync('git', ['-C', builder, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), builderHead);
assert.equal(execFileSync('git', ['-C', builder, 'status', '--porcelain'], { encoding: 'utf8' }), '');
assert.ok(stock.exactColdOrdinarySave && stock.browserAppliedNativeCohort);
assert.deepEqual(stock.scope, scope);
assert.equal(stock.placementSha256, placementSha256);
assert.equal(stock.pavedStageSha256, pavedStageSha256);
assert.equal(sha256(packet), transport.browserPacket.sha256);
assert.equal(packet.length, transport.browserPacket.bytes);
const approval = JSON.parse(packet);
assert.equal(sha256(index), approval.indexSha256);
assert.equal(approval.builderHead, builderHead);
assert.deepEqual(approval.scope, scope);
assert.equal(approval.placementSha256, placementSha256);
assert.equal(approval.pavedStageSha256, pavedStageSha256);
assert.deepEqual(approval.admissions, review.candidates);
assert.ok(approval.admissions.every(row => row.receipts.approval.startsWith('sha256:')));
const { placement, paved } = JSON.parse(gunzipSync(bundle));
assert.equal(sha256(placement), placementSha256);
assert.equal(sha256(paved), pavedStageSha256);
const { before, plots } = openVillagePlacementStage(placement, scope).stage;
assert.deepEqual(selection, plots);
const { records } = JSON.parse(index).geometry;
assert.deepEqual(new Map(records.map(({ canonicalId, version }) => [canonicalId, version])),
  new Map(selection.map(({ canonicalId, sourceVersion }) => [canonicalId, sourceVersion])));

// Compile the original Builder exports and resolve the shared engine imports
// to the running game's owners. Geometry remains in independently bounded files.
const { build, version: esbuildVersion } = createRequire(import.meta.url)('esbuild');
assert.equal(esbuildVersion, '0.27.2');
const shared = new Map(['world-height.mjs', 'voxel.mjs', 'builder-assets/pack2.mjs']
  .map(name => [resolve(builder, 'src', name), '../../../src/' + name]));
const builderDoors = resolve(builder, 'src/building-pool/builder-b-hearths/session08-door-successors.mjs');
const stableDoorPolicy = 'mythwrought:legacy-stable-doors';
const compiled = await build({
  absWorkingDir: builder,
  stdin: { resolveDir: builder, sourcefile: 'reviewed-catalog-runtime.mjs', contents: `
export { createBuildingCatalog } from './src/building-pool/unified/catalog.mjs';
export { buildHearthsDoorSuccessor } from './src/building-pool/builder-b-hearths/session08-door-successors.mjs';
` },
  bundle: true, format: 'esm', target: 'es2022', write: false,
  banner: { js: `// Generated from Mythwrought Builder ${builderHead} by pack-reviewed-city.mjs.` },
  plugins: [{ name: 'shared-game-owners', setup(plugin) {
    plugin.onResolve({ filter: /^mythwrought:legacy-stable-doors$/ }, () => ({
      path: '../../../src/civilization/legacy-stable-doors.mjs', external: true,
    }));
    plugin.onLoad({ filter: /session08-door-successors\.mjs$/ }, async args => {
      if (resolve(args.path) !== builderDoors) return;
      // Keep the frozen Builder solver and use the same receiving policy as the game.
      const source = await readFile(builderDoors, 'utf8');
      const leafGuard = "  if(leaves.length!==1)throw Error('Missing unique historical stowed leaf');";
      const jambRead = 'map.get(key([old.at[0],3,old.at[2]]))';
      const knownJamb = "['live:wood','pack1:006','pack2:013','pack5:080'].includes(jamb.asset)";
      assert.equal(source.split(leafGuard).length, 2, 'Pinned Builder leaf guard changed');
      assert.equal(source.split(jambRead).length, 2, 'Pinned Builder jamb lookup changed');
      assert.equal(source.split(knownJamb).length, 2, 'Pinned Builder jamb material rule changed');
      const contents = `import { isOriginalOpenStableBay, isOriginalSolidPack1Jamb, readOriginalStableDoorJamb } from '${stableDoorPolicy}';\n` +
        source.replace(leafGuard, '  if(isOriginalOpenStableBay(original,portal,leaves,map))continue;\n' + leafGuard)
          .replace(jambRead, 'readOriginalStableDoorJamb(original,portal,old,map)')
          .replace(knownJamb, `(${knownJamb}||isOriginalSolidPack1Jamb(jamb,old,map))`);
      return { contents, loader: 'js', resolveDir: dirname(builderDoors) };
    });
    plugin.onResolve({ filter: /^\./ }, args => {
      const target = shared.get(resolve(args.resolveDir, args.path));
      if (target) return { path: target, external: true };
    });
  } }],
});

const metadata = { scope, builderHead, placementSha256, pavedStageSha256, selection,
  priorSaveSha256: sha256(JSON.stringify(before)), includePack3: Object.hasOwn(before, 'pack3'),
  indexBytes: index.length, indexSha256: approval.indexSha256, approvalBytes: packet.length, approvalSha256: sha256(packet) };
if (native) {
  assert.deepEqual(native.scope, scope);
  assert.equal(native.placementSha256, placementSha256);
  assert.equal(native.native.paved.stageSha256, pavedStageSha256);
  const { minX, minZ, size } = native.census;
  assert.ok([minX, minZ, size].every(Number.isSafeInteger) && size > 0 && !native.protectedNeighborSites?.length);
  metadata.district = { minX, minZ, size };
}
if (mode === '--town' || mode === '--duneflute') {
  const { buildOchreshadeFurnishingRepairOverlay } = await import(pathToFileURL(resolve(builder,
    'src/building-pool/unified/regional-service-furnishing-repairs.mjs')));
  const { original, staticPlacements, doors } = buildOchreshadeFurnishingRepairOverlay();
  const stable = selection.find(plot => plot.canonicalId === original.id);
  assert.equal(sha256(JSON.stringify(original)), stable.sourceVersion);
  assert.deepEqual(staticPlacements, original.placements);
  assert.equal(doors.length, 8);
  metadata.doorOverlays = { [original.id]: doors };
}
if (release.snowFixtures) metadata.fixtureOverlays = await readReviewedSnowFixtureOverlays(builder, geometry, selection);
if (release.detourApproach) metadata.detourApproach = true;
const geometryFiles = await Promise.all(records.map(async record => {
  assert.match(record.version, /^[a-f0-9]{64}$/);
  const name = record.version + '.json';
  const bytes = await readFile(resolve(geometry, name));
  assert.equal(bytes.length, record.bytes, name);
  assert.equal(sha256(bytes), record.payloadSha256 ?? record.version, name);
  if (release.sharedGeometry) {
    const retained = new URL('assets/civilization/' + release.sharedGeometry + '/' + name + '.gz', root);
    assert.deepEqual(gunzipSync(await readFile(retained)), bytes, 'Shared geometry changed for ' + name);
  }
  return [name, bytes];
}));
const files = [['catalog.json', index], ['approvals.json', packet], ...(release.sharedGeometry ? [] : geometryFiles)];
const archives = await Promise.all(files.map(async ([name, bytes]) => {
  const archive = name + '.gz';
  try {
    const existing = await readFile(new URL(archive, output));
    // Different zlib releases can write different container bytes around the
    // identical authorized payload. Keep an already published copy byte-exact.
    if (gunzipSync(existing, { maxOutputLength: bytes.length }).equals(bytes)) return [archive, existing];
  } catch (error) {
    if (!['ENOENT', 'Z_DATA_ERROR', 'Z_BUF_ERROR', 'ERR_BUFFER_TOO_LARGE'].includes(error.code)) throw error;
  }
  return [archive, gzipSync(bytes, { level: 9 })];
}));
const packedBytes = archives.reduce((total, [, bytes]) => total + bytes.length, 0);
await mkdir(output, { recursive: true });
const runtime = compiled.outputFiles[0].contents;
if (mode !== undefined) assert.deepEqual(Buffer.from(runtime), await readFile(sharedRuntime), 'Shared Builder runtime changed');
else await writeFile(sharedRuntime, runtime);
await Promise.all([...archives,
  ['review.mjs', '// Generated by tools/civilization/pack-reviewed-city.mjs.\n' +
    'export const review = ' + JSON.stringify(metadata, null, 2) + ';\n'],
].map(([name, bytes]) => writeFile(new URL(name, output), bytes)));
console.log(JSON.stringify({ builderHead, scope, buildings: selection.length, packedBytes,
  runtimeBytes: compiled.outputFiles[0].contents.length, priorSaveSha256: metadata.priorSaveSha256 }));
