import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolveAuthoredPack3Asset } from '../src/builder-assets/pack3.mjs';

const [sourcePath, sourceVersion, output, mode] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
assert.ok(sourcePath && /^[a-f0-9]{64}$/.test(sourceVersion) && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const source = await readFile(sourcePath);
assert.equal(createHash('sha256').update(source).digest('hex'), sourceVersion);
const blueprint = JSON.parse(source);
assert.equal(blueprint.type, 'civic-hall');
const originalCells = new Map(blueprint.cells.filter(cell => cell.role === 'roof' && cell.asset.startsWith('pack3:'))
  .map(cell => [cell.at.join(','), cell]));
let sample;
for (const { at: [x, y, z] } of originalCells.values()) {
  const compact = mode === '--compact';
  const width = compact ? 16 : 3;
  const original = Array.from({ length: width * width }, (_, index) =>
    originalCells.get([x + index % width, y, z + Math.floor(index / width)].join(',')));
  const cells = compact ? original.filter(cell => cell?.asset === 'pack3:024').slice(0, 80) : original;
  if (cells.length !== (compact ? 80 : 9) || !cells.every(cell => cell && (compact || cell.facing !== 'north') &&
      resolveAuthoredPack3Asset(cell.asset, cell.facing).kind === 'roof-surface')) continue;
  sample = cells.map(({ at, facing, asset }) => ({ authoredAt: at, offset: [at[0] - x, 0, at[2] - z],
    asset, orientation: resolveAuthoredPack3Asset(asset, facing).yaw, authoredRoof: true }));
  break;
}
assert.ok(sample, 'The original must supply a source roof patch of the requested density');
const report = { original: blueprint.id, sourceVersion, sample, errors: [], stage: 'load the original roof geometry witness' };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath, args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 150000 });
page.on('pageerror', error => report.errors.push(error.message));
try {
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await wait(() => window.__mythwroughtTest && Number(document.querySelector('#scene').dataset.loadedChunks) >= 9);
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  report.stage = 'install and verify the exact cache';
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  report.stage = 'stage a contiguous patch of authenticated roof geometry';
  report.placement = await page.evaluate(async ({ cells, compact }) => {
    const [{ createPack3RuntimeStage, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT }, { worldSlotKey }] = await Promise.all([
      import('/src/builder-assets/pack3-runtime.mjs'), import('/src/seeds.mjs'),
    ]);
    const test = window.__mythwroughtTest, canvas = document.querySelector('#scene');
    const { seed, chunks } = test.snapshot();
    const stage = createPack3RuntimeStage({ seed, edits: new Map(), get: (x, y, z) => test.block(x, y, z) },
      { worldId: 'seed-' + seed, allowIndexed: true });
    const keys = chunks.filter(key => key.split(',').length === 2)
      .map(key => key.split(',').map(Number))
      .sort(([ax, az], [bx, bz]) => ax * ax + az * az - bx * bx - bz * bz);
    for (const key of keys) {
      const [cx, cz] = key;
      const offset = compact ? 0 : 5;
      const records = cells.map(({ offset: [dx, , dz], ...cell }) => ({ ...cell, at: [16 * cx + offset + dx, 19, 16 * cz + offset + dz] }));
      if (!records.every(row => test.block(...row.at) === 0)) continue;
      if (stage.placeMany(records, { allowAuthoredRoofs: true }) !== cells.length) throw Error('Original roof patch did not stage');
      const compactMesh = stage.compactChunkMesh(cx, cz);
      if (compact && !compactMesh) throw Error('The original density did not exercise compact indexed roofing');
      const meshVertices = (compactMesh?.vertices ?? stage.chunkMesh(cx, cz)).length / 9;
      const drawCount = compactMesh?.indices.length ?? meshVertices;
      if (meshVertices <= 0 || meshVertices > PACK3_RUNTIME_CHUNK_VERTEX_LIMIT) throw Error('Invalid inherited mesh budget');
      const [x, y, z] = records[0].at;
      const hit = stage.target([x + .5, y + 1, z + .5], [0, -1, 0]);
      if (hit?.cell.join(',') !== records[0].at.join(',')) throw Error('The roof patch has no physical selection surface');
      const storageKey = 'mythwrought-pack3-construction-v1:' + seed;
      if (localStorage.getItem(storageKey) !== null) throw Error('An existing overlay cannot be replaced');
      const overlay = stage.serialize();
      localStorage.setItem(storageKey, overlay);
      return { records, meshVertices, drawCount, hit, storageKey, overlay, canonicalKey: worldSlotKey(seed),
        canonical: localStorage.getItem(worldSlotKey(seed)),
        beforeVertices: Number(canvas.dataset.renderedMeshVertices) };
    }
    throw Error('No streamed terrain chunk has room for the original roof patch');
  }, { cells: sample, compact: mode === '--compact' });
  report.stage = 'recover rotated source roofs with the network offline';
  assert.equal((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker(), true);
  await wait(({ count, vertices }) => {
    const canvas = document.querySelector('#scene');
    return Number(canvas.dataset.loadedChunks) >= 9 && Number(canvas.dataset.pack3PhysicalCount) === count &&
      Number(canvas.dataset.renderedMeshVertices) >= vertices;
  }, { count: sample.length, vertices: report.placement.beforeVertices + report.placement.drawCount });
  report.cold = await page.evaluate(({ records, storageKey, canonicalKey }) => {
    const test = window.__mythwroughtTest, canvas = document.querySelector('#scene');
    return { overlay: localStorage.getItem(storageKey), canonical: localStorage.getItem(canonicalKey),
      blocks: records.map(({ at }) => test.pack3Block(...at)), glError: test.mobAcceptanceSnapshot().glError,
      vertices: Number(canvas.dataset.renderedMeshVertices), indexedSections: Number(canvas.dataset.pack3IndexedSections), offline: !navigator.onLine };
  }, report.placement);
  assert.deepEqual(report.cold.blocks.map(cell => ({ at: cell.at, asset: cell.asset, yaw: cell.yaw, authoredRoof: cell.authoredRoof })),
    report.placement.records.map(({ at, asset, orientation: yaw, authoredRoof }) => ({ at, asset, yaw, authoredRoof })));
  assert.equal(report.cold.overlay, report.placement.overlay);
  assert.equal(report.cold.canonical, report.placement.canonical);
  assert.ok(report.cold.offline && report.cold.glError === 0);
  if (mode === '--compact') assert.ok(report.cold.indexedSections > 0 && report.placement.meshVertices < report.placement.drawCount);
  assert.deepEqual(report.errors, []);
  report.stage = 'original civic roof patch rendered and recovered offline';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
