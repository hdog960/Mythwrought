import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pack3OverlayKey } from '../src/builder-assets/pack3-live.mjs';
import { resolvePack3BuilderAsset } from '../src/builder-assets/pack3.mjs';
import { pack3AssetBudget, pack3CompactAssetBudget, pack3HasFullRoofUnderlay, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
  PACK3_RUNTIME_EXPANDED_INPUT_LIMIT, PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../src/builder-assets/pack3-runtime.mjs';
import { touchingRoofUnderlays } from '../src/builder-assets/pack3-roof-contact.mjs';
import { indexedRoofFixtures, literalRoofMaterialFixtures, readOriginalRoof } from './helpers/pack3-indexed-roof-fixtures.mjs';
import { capturePack3TerrainSources, compareCompactPack3Roof } from './helpers/compact-pack3-roof-parity-browser.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_INDEXED_ROOF_FIXTURE: input, CIV_INDEXED_ROOF_REPORT: output, CIV_INDEXED_ROOF_BATCH: batchPath,
  CIV_INDEXED_ROOF_PROFILE: profile, CIV_INDEXED_ROOF_RELEASE: expectedRelease,
  CIV_INDEXED_ROOF_ART_PARITY_SHA256: parityManifestSha256, CIV_INDEXED_ROOF_ART_PROBE: probe,
  CIV_INDEXED_ROOF_ART_LITERAL: expectLiteral, CIV_INDEXED_ROOF_DEFAULT_GPU: defaultGpu,
  CIV_INDEXED_ROOF_CANDIDATE: candidate = 'snow-small' } = process.env;
assert.ok(output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const fixture = indexedRoofFixtures[candidate] ?? literalRoofMaterialFixtures[candidate];
assert.ok(batchPath || fixture);
assert.ok(!profile || expectedRelease, 'A prepared profile requires its verified installed release');
assert.ok(!defaultGpu || defaultGpu === '1');
assert.ok(!probe || (probe === 'detail-residual' && parityManifestSha256), 'A roof art probe needs exact installed parity mode');
assert.ok(!expectLiteral || (expectLiteral === '1' && parityManifestSha256 && !probe), 'Literal roof proof needs exact installed parity mode');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
let parityManifest;
let probeBaseline;
if (parityManifestSha256) {
  const parityFixture = candidate === 'desert-contact-upper' || expectLiteral && Object.hasOwn(literalRoofMaterialFixtures, candidate);
  assert.ok(expectedRelease && !batchPath && !profile && parityFixture &&
    /^[a-f0-9]{64}$/.test(parityManifestSha256), 'Art parity needs the exact stock terrain shader in a fresh installation');
  const response = await fetch(new URL('nonblock-stage-assets.json', origin));
  assert.ok(response.ok, 'Exact installed asset manifest is missing');
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(sha256(bytes), parityManifestSha256);
  const { version, assets } = JSON.parse(bytes);
  const rendererAssets = ['./src/main.mjs', './src/builder-assets/pack3-runtime.mjs', './src/builder-assets/pack3-roof-compaction.mjs',
    './src/builder-assets/pack3-roof-contact.mjs', './src/storybook-materials.mjs'];
  for (const path of rendererAssets) assert.match(assets[path], /^[a-f0-9]{64}$/);
  parityManifest = { version, sha256: parityManifestSha256, assets: Object.fromEntries(rendererAssets.map(path => [path, assets[path]])) };
  if (probe) {
    const path = '../docs/developer-checkpoints/evidence/2026-12-14/pack3-v1231-0c63b466-upper-parity-first-rgb-refusal.json';
    const bytes = await readFile(new URL(path, import.meta.url));
    assert.equal(sha256(bytes), '9b9e009c1bf88d614578f32c47b72d1dfc204cbf9656e4999bd1db90392d2739');
    const first = JSON.parse(bytes);
    assert.deepEqual(parityManifest, first.manifest);
    probeBaseline = first.artParity;
  }
}
const selections = batchPath ? JSON.parse(await readFile(batchPath, 'utf8')).cases : [fixture];
assert.ok(Array.isArray(selections) && selections.length > 0 && selections.length <= 16);
const { chromium } = createRequire(import.meta.url)('playwright');
const options = { executablePath,
  args: ['--enable-webgl', ...(defaultGpu ? [] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] };
const viewport = { viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true };
const browser = profile ? null : await chromium.launch(options);
const context = profile ? await chromium.launchPersistentContext(profile, { ...options, ...viewport }) : await browser.newContext(viewport);
const existingTabs = context.pages();
if (profile) await context.newPage();
await Promise.all(existingTabs.map(page => page.close()));
if (profile) await context.setOffline(true);

let installed = Boolean(profile);
async function runSelection(selection) {
  const fixture = await readOriginalRoof(selection, input);
  assert.equal(new Set(fixture.geometry.map(row => row.at.join(','))).size, selection.count);
  const counts = new Map();
  const positioned = fixture.geometry.map(({ at, asset }) => ({ at, asset, yaw: 0 }));
  const masks = selection.contacts ? touchingRoofUnderlays(positioned, pack3HasFullRoofUnderlay) : null;
  let roofVertices = 0, roofBytes = 0, rawVertices = 0, visibleVertices = 0;
  for (const row of positioned) {
    const { asset } = row;
    counts.set(asset, (counts.get(asset) ?? 0) + 1);
    const cost = (selection.compact ? pack3CompactAssetBudget : pack3AssetBudget)(asset, 0, false, masks?.get(row));
    roofVertices += cost.vertices;
    roofBytes += cost.bytes;
    rawVertices += pack3AssetBudget(asset, 0).raw;
    visibleVertices += cost.raw;
  }
  assert.ok(rawVertices > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT);
  if (selection.compact) assert.ok(visibleVertices <= PACK3_RUNTIME_INDEX_INPUT_LIMIT);
  if (selection.contacts) assert.ok(rawVertices > PACK3_RUNTIME_EXPANDED_INPUT_LIMIT && visibleVertices < rawVertices);
  assert.ok(roofVertices <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT && roofBytes <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT * 36);
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(180000);
  const report = { source: fixture.canonicalId, sourceVersion: fixture.sourceVersion,
    asset: selection.asset, yaw: 0, roofVertices, roofBytes,
    ...(selection.compact && { compact: true, rawVertices, elevationOffset: selection.elevationOffset }),
    ...(selection.contacts && { contacts: true, visibleVertices }),
    layout: selection.alignment, section: [selection.chunkX ?? 0, selection.section, selection.chunkZ ?? 0],
    ...(selection.asset ? {} : { materials: Object.fromEntries(counts) }),
    stage: 'install original indexed roof candidate', graphicsMode: defaultGpu ? 'browser-default' : 'forced-swiftshader', errors: [] };
  const wait = (fn, value, timeout = 180000) => page.waitForFunction(fn, value, { timeout, polling: 90 });
  const waitForIndexedDraw = () => wait(() => Number(document.querySelector('#scene').dataset.pack3IndexedDraws) > 0);
  const aimAtRoof = () => page.evaluate(at => window.__mythwroughtTest.aimAt(...at), fixture.geometry.at(Math.floor(selection.count / 2)).at);
  const readRoof = ({ seed, geometry }) => page.evaluate(async ({ key, geometry }) => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const test = window.__mythwroughtTest;
    const { pack3IndexedSections, pack3IndexedDraws } = document.querySelector('#scene').dataset;
    return { raw: mountainV8Storage(localStorage).getItem(key) ?? localStorage.getItem(key), cells: geometry.map(({ at }) => test.pack3Block(...at)),
      indexedSections: Number(pack3IndexedSections), indexedDraws: Number(pack3IndexedDraws), faults: test.gpuUploadFaults() };
  }, { key: pack3OverlayKey(seed), geometry });
  page.on('pageerror', error => report.errors.push(error.message));
  let mounted = false;

  try {
    if (parityManifest) await page.addInitScript(capturePack3TerrainSources);
    const route = profile || !(selection.contacts || selection.legacySource) ? '?alpha-preview' : '';
    const response = await page.goto(origin + route, { waitUntil: 'domcontentloaded' });
    if (installed) assert.ok(response.fromServiceWorker());
    await wait(() => Boolean(window.__mythwroughtTest));
    report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
    if (expectedRelease) assert.equal(report.release, expectedRelease);
    if (!installed) {
      assert.equal(await page.evaluate(async () => {
        const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
        return (await ensureM5OfflineCache()).supported;
      }), true);
      await wait(() => Boolean(navigator.serviceWorker.controller));
      await context.setOffline(true);
      installed = true;
    }
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    const seed = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose().seed);
    report.stage = 'mount exact roof cells through the live Pack 3 builder';
    const empty = await readRoof({ seed, geometry: fixture.geometry });
    assert.ok(empty.cells.every(cell => !cell), 'The isolated witness overlaps existing Pack 3 construction');
    mounted = true;
    await page.evaluate(async rows => {
      for (const row of rows) {
        const placed = await window.__mythwroughtTest.placeBuilderAsset(row);
        if (!placed.ok) throw Error(JSON.stringify({ row, placed }));
      }
    }, fixture.geometry);
    await aimAtRoof();
    await waitForIndexedDraw();
    const before = await readRoof({ seed, geometry: fixture.geometry });
    assert.ok(before.raw, 'Canonical Pack 3 roof overlay is missing');
    assert.ok(before.cells.every((cell, index) => cell?.id === resolvePack3BuilderAsset(fixture.geometry[index].asset).blockId && cell?.yaw === 0),
      'Live roof changed one or more original Pack 3 cells');
    assert.deepEqual(before.faults, []);
    report.stage = 'restore the indexed original roof offline';
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await wait(() => Boolean(window.__mythwroughtTest));
    await aimAtRoof();
    await waitForIndexedDraw();
    const after = await readRoof({ seed, geometry: fixture.geometry });
    assert.equal(after.raw, before.raw);
    assert.deepEqual(after.cells, before.cells);
    assert.deepEqual(after.faults, []);
    assert.deepEqual(report.errors, []);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    if (parityManifest) {
      report.stage = 'compare exact installed upper roof shader with original attributes';
      report.manifest = parityManifest;
      report.artParity = await page.evaluate(compareCompactPack3Roof, { raw: after.raw, seed, count: selection.count,
        observedCells: after.cells, assets: parityManifest.assets, indexLimit: PACK3_RUNTIME_INDEX_INPUT_LIMIT,
        vertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, expectedVisibleVertices: visibleVertices,
        contactUnderlay: Boolean(selection.contacts), probeBaseline });
      assert.equal(report.artParity.overlaySha256, sha256(after.raw));
      assert.equal(report.artParity.glError, 0);
      if (expectLiteral) {
        assert.equal(report.artParity.attributes.literalTriangles, report.artParity.attributes.triangles);
        assert.equal(report.artParity.attributes.maxUvError, 0);
      }
      assert.ok(report.artParity.views.every(view => view.visible > 100), 'The upper roof camera did not see enough of the source');
      assert.ok(report.artParity.views.every(view => view.artPixels > 100), 'The upper roof camera did not exercise enough high-art samples');
      assert.ok(report.artParity.views.every(view => view.silhouette === 0 && view.maxRgbDelta <= 1),
        'Installed upper roof pixels differ from the expanded source');
    }
    Object.assign(report, { stage: 'indexed original roof rendered and recovered exactly offline', seed,
      exactOriginalCells: before.cells.length, indexedSections: after.indexedSections, indexedDraws: after.indexedDraws,
      overlaySha256: sha256(after.raw) });
  } catch (error) {
    report.failure = error.message;
  } finally {
    if (batchPath && installed && mounted) {
      await page.evaluate(rows => {
        const game = window.__mythwroughtTest;
        for (const { at } of rows) if (game?.pack3Block(...at)) game.removePack3Fixture(...at);
      }, fixture.geometry).catch(error => { report.cleanupFailure = error.message; });
    }
    await page.close();
  }
  return report;
}
const reports = [];
try {
  for (const selection of selections) {
    const report = await runSelection(selection);
    reports.push(report);
    const saved = batchPath ? { schema: 'mythwrought.indexed-roof-installed-cohort.v1', reports } : report;
    await writeFile(output, JSON.stringify(saved, null, 2) + '\n');
    if (report.cleanupFailure) throw Error(report.cleanupFailure);
  }
  assert.ok(reports.every(report => report.stage === 'indexed original roof rendered and recovered exactly offline'));
} finally {
  await context.close();
  await browser?.close();
}
