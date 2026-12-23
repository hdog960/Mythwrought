import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename } from 'node:path';
import { V8_ACTIVE_KEY } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES } from '../src/world-height-budget.mjs';
import { canopyResidentDigest, preparePack4CanopyResident } from './helpers/pack4-canopy-resident-witness.mjs';

// node tests/civ-upper-pack4-canopy-resident-browser.mjs <pinned-builder-root> <new-report.json> [--native-only]
// Set VEILREACH_ORIGIN, CIV_PACK4_CANOPY_RELEASE, and CIV_PACK4_CANOPY_MANIFEST_SHA256 for the immutable stage.
const [builder, output, mode] = process.argv.slice(2);
assert.ok(builder && output && (mode === undefined || mode === '--native-only'));
const fixture = await preparePack4CanopyResident(builder);
const { initialEntries, geometry, legacyKey, legacy, overlayKey, ...native } = fixture;
const report = { scope: 'Exact original Pack 4 canopy section, at-height stock edits and natural upper owner',
  boundaries: 'One authenticated 25-canopy section. Whole market, individual Pack 5 source choices and physical iPhone checks remain separate.',
  stage: 'native live owner mount, replacement and cold save verified', native, errors: [] };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });

if (mode !== '--native-only') await installed();

function captureStockCanopyBuffers(expected) {
  const buffers = new WeakMap(), deleted = new Set(), draws = [];
  let serial = 0;
  window.__stockCanopyBuffers = { draws, deleted };
  const prototype = WebGL2RenderingContext.prototype;
  const put = prototype.bufferData, draw = prototype.drawElements, remove = prototype.deleteBuffer;
  const digest = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  prototype.bufferData = function (target, data, ...rest) {
    put.call(this, target, data, ...rest);
    const vertex = target === this.ARRAY_BUFFER && data instanceof Float32Array && expected.some(row => row.vertexBytes === data.byteLength);
    const index = target === this.ELEMENT_ARRAY_BUFFER && data instanceof Uint16Array && expected.some(row => row.indexBytes === data.byteLength);
    if (!vertex && !index) return;
    const buffer = this.getParameter(vertex ? this.ARRAY_BUFFER_BINDING : this.ELEMENT_ARRAY_BUFFER_BINDING);
    if (buffer) buffers.set(buffer, { serial: ++serial, digest: digest(data) });
  };
  prototype.drawElements = function (mode, count, type, offset) {
    draw.call(this, mode, count, type, offset);
    if (mode !== this.TRIANGLES || type !== this.UNSIGNED_SHORT || offset || !expected.some(row => row.indexCount === count)) return;
    const vertex = buffers.get(this.getParameter(this.ARRAY_BUFFER_BINDING));
    const index = buffers.get(this.getParameter(this.ELEMENT_ARRAY_BUFFER_BINDING));
    if (!vertex || !index || vertex.recorded) return;
    const program = this.getParameter(this.CURRENT_PROGRAM);
    const position = this.getAttribLocation(program, 'aPos'), material = this.getAttribLocation(program, 'aMat');
    const stockState = position >= 0 && material >= 0 && this.getVertexAttrib(position, this.VERTEX_ATTRIB_ARRAY_STRIDE) === 32 &&
      !this.getVertexAttrib(material, this.VERTEX_ATTRIB_ARRAY_ENABLED) &&
      this.getVertexAttrib(material, this.CURRENT_VERTEX_ATTRIB)[0] === 0;
    vertex.recorded = true;
    void Promise.all([vertex.digest, index.digest]).then(([vertexSha256, indexSha256]) => {
      if (expected.some(row => row.vertices === vertexSha256 && row.indices === indexSha256 && row.indexCount === count))
        draws.push({ vertexSha256, indexSha256, indexCount: count, vertexSerial: vertex.serial, indexSerial: index.serial, stockState });
    });
  };
  prototype.deleteBuffer = function (buffer) {
    const captured = buffers.get(buffer);
    if (captured) deleted.add(captured.serial);
    return remove.call(this, buffer);
  };
}

async function installed() {
  const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
    CIV_PACK4_CANOPY_RELEASE: release, CIV_PACK4_CANOPY_MANIFEST_SHA256: manifestSha256 } = process.env;
  const { seed, generator, key, stance, angle, away, removed, initial, reduced, replaced } = native;
  let browser;
  try {
    assert.ok(/^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin) && release && /^[0-9a-f]{64}$/.test(manifestSha256));
    const response = await fetch(new URL('nonblock-stage-assets.json', origin));
    assert.ok(response.ok);
    const manifestBytes = Buffer.from(await response.arrayBuffer());
    assert.equal(canopyResidentDigest(manifestBytes), manifestSha256);
    const { version, assets } = JSON.parse(manifestBytes);
    const paths = ['./src/main.mjs', './src/builder-assets/manual14-layer.mjs', './src/builder-assets/manual14-mesh.mjs',
      './src/builder-assets/manual-five-pack-live.mjs', './src/gpu-recovery.mjs', './src/terrain-mesh-composition.mjs',
      './src/world-height-budget.mjs'];
    const stagedAssets = Object.fromEntries(paths.map(path => [path, assets[path]]));
    for (const digest of Object.values(stagedAssets)) assert.match(digest, /^[0-9a-f]{64}$/);
    report.manifest = { version, sha256: manifestSha256, assets: stagedAssets };
    const { chromium } = createRequire(import.meta.url)('playwright');
    browser = await chromium.launch({ executablePath,
      args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const context = await browser.newContext({ viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(error.message));
    await page.addInitScript(({ active, entries }) => {
      if (localStorage.getItem(active) === null) for (const [name, value] of entries) localStorage.setItem(name, value);
    }, { active: V8_ACTIVE_KEY, entries: initialEntries });
    await page.addInitScript(captureStockCanopyBuffers, [initial, reduced, replaced]);
    const wait = (test, args = undefined) => page.waitForFunction(test, args, { timeout: 180000, polling: 120 });
    const ready = () => wait(({ seed, generator }) => {
      const profile = window.__mythwroughtTest?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator;
    }, { seed, generator });
    const position = async (at, target) => {
      if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
      await page.evaluate(({ at, target }) => {
        const game = window.__mythwroughtTest;
        const pose = game.teleportCave(...at);
        if (target) {
          const dx = target[0] - pose.x, dy = target[1] - pose.feet - 1.55, dz = target[2] - pose.z;
          game.setOrientation(Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)));
        }
      }, { at, target });
      await wait(at => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && !pose.creative && Math.abs(pose.feet - at[1]) < .04 &&
          Math.hypot(pose.x - at[0] - .5, pose.z - at[2] - .5) < .17;
      }, at);
    };
    const ownerLoaded = () => wait(key => window.__mythwroughtTest.snapshot().chunks.includes(key), key);
    const read = () => page.evaluate(async ({ overlayKey, legacyKey, geometry }) => {
      const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const storage = mountainV8Storage(localStorage);
      const game = window.__mythwroughtTest, scene = document.querySelector('#scene').dataset;
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      return { primary: storage.getItem(overlayKey), previous: storage.getItem(overlayKey + ':previous-good'),
        legacy: localStorage.getItem(legacyKey), entries: geometry.map(({ at }) => {
          const entry = game.manual14Block(...at);
          return entry && { at: entry.at, asset: entry.asset, numericId: entry.numericId, orientation: entry.orientation };
        }), offline: !navigator.onLine, gpuRetries: game.gpuUploadFaults(), glError, contextLost,
        owners: Number(scene.upperGpuOwners), residentBytes: Number(scene.upperGpuBytes), manualCount: Number(scene.manual14VisibleInstances),
        auxDraws: Number(scene.pack4OpaqueIndexedDraws), lastEdited: scene.lastEditedChunks?.split(';'), batches: Number(scene.meshEditBatches) };
    }, { overlayKey, legacyKey, geometry });
    const firstNewDraw = async (expected, minimumSerial = 0) => {
      const tracked = await wait(({ expected, minimumSerial }) => window.__stockCanopyBuffers.draws.find(row =>
        row.vertexSerial > minimumSerial && row.vertexSha256 === expected.vertices && row.indexSha256 === expected.indices &&
        row.indexCount === expected.indexCount), { expected, minimumSerial });
      const receipt = await tracked.jsonValue();
      assert.equal(receipt.stockState, true, 'Packed stock draw did not bind the exact position stride and constant material');
      return receipt;
    };
    const retiredBoth = (receipt) => wait(({ vertexSerial, indexSerial }) =>
      window.__stockCanopyBuffers.deleted.has(vertexSerial) && window.__stockCanopyBuffers.deleted.has(indexSerial), receipt);
    const assess = async (title, expected, receipt, { count = 25, previous, edit = false } = {}) => {
      const { primary, previous: previousRaw, entries, legacy: observedLegacy, glError, contextLost, ...data } = await read();
      assert.equal(typeof primary, 'string', 'The exact packed owner has no persisted Manual 1/4 sidecar');
      assert.equal(canopyResidentDigest(primary), expected.saveSha256);
      if (previous) {
        assert.equal(typeof previousRaw, 'string', 'The previous-good Manual 1/4 sidecar is missing');
        assert.equal(canopyResidentDigest(previousRaw), previous.saveSha256);
      }
      const original = count === 25 ? geometry : geometry.filter(row => row.at.join(',') !== removed.join(','));
      assert.deepEqual(entries.filter(Boolean), original);
      assert.equal(observedLegacy, legacy);
      assert.equal(glError, 0);
      assert.equal(contextLost, false);
      assert.ok(data.offline && data.auxDraws > 0 && data.manualCount === count);
      assert.ok(data.owners > 0 && data.owners <= UPPER_GPU_OWNERS && data.residentBytes >= expected.ownerBytes &&
        data.residentBytes <= UPPER_RESIDENT_BYTES);
      assert.deepEqual(data.gpuRetries, []);
      if (edit) assert.ok(data.lastEdited.includes(key) && data.batches > 0, 'The live publisher did not report editing this stock owner');
      report[title] = { ...data, receipt, saveSha256: expected.saveSha256 };
    };
    const screenshot = async name => {
      const image = await page.screenshot();
      const filename = output + '.' + name + '.png';
      await writeFile(filename, image, { flag: 'wx' });
      return { file: basename(filename), sha256: canopyResidentDigest(image) };
    };
    const place = rows => page.evaluate(rows => window.__mythwroughtTest.placeManualBuilderBatch(rows), rows);

    report.stage = 'install and cold-open the exact offline stage';
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await ready();
    report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
    assert.equal(report.release, release);
    assert.equal(await page.evaluate(async () => {
      const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }), true);
    await wait(() => Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await ready();
    const rendererDigests = await page.evaluate(async paths => Object.fromEntries(await Promise.all(paths.map(async path => {
      const response = await fetch(new URL(path, location.origin));
      if (!response.ok) throw Error('Offline staged file is missing ' + path);
      const bytes = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
      return [path, Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')];
    }))), paths);
    assert.deepEqual(rendererDigests, stagedAssets);
    report.stage = 'publish the full canopy using the real at-height stock edit';
    await position(stance, angle);
    await ownerLoaded();
    assert.equal((await read()).primary, null);
    const placed = await place(geometry);
    assert.deepEqual(placed, { ok: true, kind: 'pack1-pack4-atomic-batch', count: 25, sourceExact: true, verifiedSave: true, worldSchema: 1 });
    const first = await firstNewDraw(initial);
    await assess('firstDraw', initial, first, { edit: true });
    report.grounded = await screenshot('grounded');

    report.stage = 'replace and retire the loaded handles through ordinary edits';
    const removal = await page.evaluate(at => window.__mythwroughtTest.removeManual14Fixture(...at), removed);
    assert.equal(removal.ok, true);
    const second = await firstNewDraw(reduced, first.vertexSerial);
    await retiredBoth(first);
    await assess('reducedDraw', reduced, second, { count: 24, previous: initial, edit: true });
    assert.equal((await place(geometry.filter(row => row.at.join(',') === removed.join(',')))).ok, true);
    const third = await firstNewDraw(replaced, second.vertexSerial);
    await retiredBoth(second);
    await assess('replacedDraw', replaced, third, { previous: reduced, edit: true });

    report.stage = 'leave the physical owner and recover its unchanged save on arrival';
    await position(away);
    await retiredBoth(third);
    await wait(key => !window.__mythwroughtTest.snapshot().chunks.includes(key), key);
    await position(stance, angle);
    await ownerLoaded();
    const returned = await firstNewDraw(replaced, third.vertexSerial);
    await assess('returnedDraw', replaced, returned, { previous: reduced });

    report.stage = 'cold offline reopen into the canonical canopy draw order';
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await ready();
    await position(stance, angle);
    await ownerLoaded();
    const cold = await firstNewDraw(initial);
    await assess('coldDraw', initial, cold, { previous: reduced });
    report.groundedCold = await screenshot('grounded-cold');
    assert.deepEqual(report.errors, []);
    report.stage = 'stock natural owner edited, retired, restreamed and reopened cold offline';
  } catch (error) {
    report.failure = error.message;
    throw error;
  } finally {
    await writeFile(output, JSON.stringify(report, null, 2) + '\n');
    await browser?.close();
  }
}
