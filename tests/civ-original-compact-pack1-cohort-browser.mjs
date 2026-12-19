import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../assets/civilization/seed42/catalog-runtime.mjs';
import { MANUAL14_STORAGE_PREFIX } from '../src/builder-assets/manual14-layer.mjs';
import { manual14ChunkKey } from '../src/builder-assets/manual14-mesh.mjs';
import { housePositions, resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { buildReviewedHearthOverlay } from '../src/civilization/reviewed-hearth-overlay.mjs';
import { BLOCK, CHUNK_SIZE } from '../src/voxel.mjs';

const [input, profile, output] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_COMPACT_PACK1_RELEASE: release } = process.env;
assert.ok(input && profile && output && release && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const bytesAt = async path => path.endsWith('.gz') ? gunzipSync(await readFile(path)) : readFile(path);
const sha = data => createHash('sha256').update(data).digest('hex');
const native = JSON.parse(await bytesAt(input));
assert.ok(native.allowCompactPack1);
const cases = native.results.filter(row => row.state === 'native-compatible')
  .flatMap(row => row.compactPack1Sections.map(section => ({ row, section })));
const covers = (a, b) => a.instances >= b.instances && a.vertices >= b.vertices && a.opaqueBytes >= b.opaqueBytes &&
  b.materialIds.every(id => a.materialIds.includes(id));
const witnesses = cases.filter(({ section }, index) => !cases.some(({ section: other }, previous) =>
  previous !== index && covers(other, section) && (previous < index || !covers(section, other))));
assert.ok(witnesses.length > 0 && witnesses.length <= 8);

async function sourceSection({ row, section }) {
  assert.equal(row.turns, 0);
  const bytes = await bytesAt(input.replace(/\.gz$/, '') + '.geometry/' + row.sourceVersion + '.json.gz');
  assert.equal(sha(bytes), row.sourceVersion);
  const blueprint = JSON.parse(bytes);
  assert.equal(blueprint.id, row.canonicalId);
  const overlay = buildReviewedHearthOverlay(blueprint, row.sourceVersion,
    { fixtureOverlays: { [blueprint.id]: { sourceVersion: row.sourceVersion, overrides: row.fixtureOverrides } } }, buildHearthsDoorSuccessor);
  const { at } = housePositions(overlay, { origin: row.nativeOrigin, turns: row.turns, entrances: [{ facing: 'north' }] });
  const [cx, cz] = section.key.split(',').map(Number);
  const translated = ([x, y, z]) => [x - cx * CHUNK_SIZE, y, z - cz * CHUNK_SIZE];
  const byPoint = new Map(overlay.staticPlacements.map(cell => [cell.at.join(','), cell]));
  const original = overlay.staticPlacements.filter(cell => /^pack[14]:/.test(cell.asset) && manual14ChunkKey(at(cell.at)) === section.key);
  const included = new Set(original.map(cell => cell.at.join(',')));
  const supports = new Map();
  const rows = original.map(cell => {
    const shape = resolveHearthCell(cell);
    const anchors = shape.supportOffsets.map(offset => cell.at.map((value, axis) => value + offset[axis]));
    if (cell.supportAt) anchors.push(cell.supportAt);
    for (const anchor of anchors) {
      const key = anchor.join(',');
      if (included.has(key)) continue;
      const authored = byPoint.get(key);
      assert.equal(authored?.asset, 'live:stone', 'Standalone slice requires an original native stone support');
      supports.set(key, translated(at(anchor)));
    }
    return { asset: cell.asset, numericId: shape.numericId, at: translated(at(cell.at)), orientation: shape.orientation,
      ...(shape.variant !== null ? { variant: shape.variant } : {}),
      ...(cell.supportAt ? { supportAt: translated(at(cell.supportAt)) } : {}) };
  });
  assert.equal(rows.length, section.instances);
  return { rows, supports: [...supports.values()] };
}

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(profile, { executablePath, viewport: { width: 668, height: 375 },
  isMobile: true, hasTouch: true, args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const prior = context.pages();
await context.newPage();
await Promise.all(prior.map(page => page.close()));
await context.setOffline(true);
const reports = [];
let initialStorage;
try {
  for (const witness of witnesses) {
    const { row, section } = witness, { rows, supports } = await sourceSection(witness);
    const page = await context.newPage(), errors = [];
    page.setDefaultNavigationTimeout(180000);
    page.on('pageerror', error => errors.push(error.message));
    if (initialStorage) await page.addInitScript(entries => {
      if (sessionStorage.getItem('compact-pack1-original-witness')) return;
      sessionStorage.setItem('compact-pack1-original-witness', '1');
      localStorage.clear();
      for (const [key, value] of entries) localStorage.setItem(key, value);
    }, initialStorage);
    const ready = () => page.waitForFunction(() => window.__mythwroughtTest?.m5ObservedPose()?.onGround, null, { timeout: 180000 });
    try {
      assert.ok((await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await ready();
      const observedRelease = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
      assert.equal(observedRelease, release);
      initialStorage ??= await page.evaluate(() => Object.entries(localStorage));
      if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
      const placed = await page.evaluate(({ supports, rows, stone }) => {
        const game = window.__mythwroughtTest;
        for (const at of supports) {
          const present = game.block(...at);
          if (present === 0) game.placeFixture(...at, stone);
          else if (present !== stone) throw Error('Original stone support overlaps another source at ' + at);
        }
        return game.placeManualBuilderBatch(rows);
      }, { supports, rows, stone: BLOCK.STONE });
      assert.ok(placed.ok && placed.sourceExact && placed.verifiedSave, JSON.stringify(placed));
      assert.equal(placed.count, rows.length);
      const capture = async () => {
        await page.evaluate(at => window.__mythwroughtTest.aimAt(...at), rows[Math.floor(rows.length / 2)].at);
        await page.waitForFunction(({ instances, vertices }) => {
          const canvas = document.querySelector('#scene');
          return Number(canvas.dataset.manual14VisibleInstances) === instances && Number(canvas.dataset.manual14MeshVertices) === vertices;
        }, section, { timeout: 180000 });
        return page.evaluate(async ({ prefix, rows }) => {
          const [{ mountainV8Storage }] = await Promise.all([import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
          const game = window.__mythwroughtTest, seed = game.m5ObservedPose().seed;
          const records = rows.map(({ at }) => game.manual14Block(...at)).map(cell => cell &&
            { asset: cell.asset, numericId: cell.numericId, orientation: cell.orientation, at: cell.at, variant: cell.variant });
          return { save: mountainV8Storage(localStorage).getItem(prefix + seed), records, faults: game.gpuUploadFaults() };
        }, { prefix: MANUAL14_STORAGE_PREFIX, rows });
      };
      const first = await capture();
      assert.ok(first.save);
      assert.deepEqual(first.records, rows.map(({ supportAt, variant = null, ...rest }) => ({ ...rest, variant })));
      assert.deepEqual(first.faults, []);
      assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
      await ready();
      assert.equal(await page.evaluate(() => navigator.onLine), false);
      const second = await capture();
      assert.deepEqual(second, first);
      assert.deepEqual(errors, []);
      reports.push({ source: row.canonicalId, sourceVersion: row.sourceVersion, section, release, exactColdSidecar: true,
        placed: { rows: rows.length, originalShapeIds: section.materialIds, result: placed },
        rendered: { instances: section.instances, vertices: section.vertices, opaqueBytes: section.opaqueBytes },
        overlaySha256: sha(first.save), errors, renderErrors: first.faults,
        stage: 'original compact Pack 1 section rendered and recovered exactly offline' });
    } catch (error) {
      reports.push({ source: row.canonicalId, sourceVersion: row.sourceVersion, section, errors, failure: error.message });
    } finally {
      await writeFile(output, JSON.stringify({ schema: 'mythwrought.compact-pack1-installed-cohort.v1', reports }, null, 2) + '\n');
      await page.close();
    }
  }
} finally { await context.close(); }
assert.ok(reports.every(report => report.exactColdSidecar));
