import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename } from 'node:path';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../src/builder-assets/pack3-runtime.mjs';
import { V8_ACTIVE_KEY } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES } from '../src/world-height-budget.mjs';
import { capturePack3TerrainSources, compareCompactPack3Roof } from './helpers/compact-pack3-roof-parity-browser.mjs';
import { preparePack3BattlementWitness } from './helpers/pack3-battlement-optical-witness.mjs';
import { captureUpperCompactRoofDraw, upperWitnessDigest } from './helpers/upper-compact-roof-witness.mjs';

// node tests/civ-pack3-battlement-optical-browser.mjs <pinned-builder-root> <new-report.json> [--native-only]
const [builder, output, mode] = process.argv.slice(2);
assert.ok(builder && output && (mode === undefined || mode === '--native-only'));
const fixture = await preparePack3BattlementWitness(builder);
const { entries, geometry, overBudget, legacy, legacyKey, overlayKey, ...native } = fixture;
const report = { scope: 'Exact 50 original Sunward battlements, natural upper owner draw and original GPU optics',
  boundaries: 'One original section from the Desert Gatehouse. Full structure, defense functions, production and physical iPhone remain separate.',
  native, stage: 'authenticated exact fixture and hard overflow refusal reproduced', errors: [] };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
if (mode !== '--native-only') await installed();

async function installed() {
  const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_BATTLEMENT_RELEASE: release,
    CIV_BATTLEMENT_MANIFEST_SHA256: manifestSha256 } = process.env;
  let browser;
  try {
    assert.ok(/^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin) && release && /^[0-9a-f]{64}$/.test(manifestSha256));
    const response = await fetch(new URL('nonblock-stage-assets.json', origin));
    assert.ok(response.ok);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(upperWitnessDigest(bytes), manifestSha256);
    const { version, assets } = JSON.parse(bytes);
    const paths = ['./src/main.mjs', './src/builder-assets/pack3-runtime.mjs', './src/builder-assets/pack3-roof-compaction.mjs',
      './src/builder-assets/pack3-roof-contact.mjs', './src/terrain-mesh-composition.mjs', './src/storybook-materials.mjs'];
    const staged = Object.fromEntries(paths.map(path => [path, assets[path]]));
    for (const digest of Object.values(staged)) assert.match(digest, /^[0-9a-f]{64}$/);
    assert.equal(staged['./src/builder-assets/pack3-runtime.mjs'], native.runtimeSha256);
    report.manifest = { version, sha256: manifestSha256, assets: staged };
    const { chromium } = createRequire(import.meta.url)('playwright');
    browser = await chromium.launch({ executablePath,
      args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const context = await browser.newContext({ viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(error.message));
    await page.addInitScript(({ active, entries }) => {
      if (localStorage.getItem(active) === null) for (const [name, value] of entries) localStorage.setItem(name, value);
    }, { active: V8_ACTIVE_KEY, entries });
    await page.addInitScript(capturePack3TerrainSources);
    await page.addInitScript(captureUpperCompactRoofDraw, native.upload);
    const wait = (test, args) => page.waitForFunction(test, args, { timeout: 180000, polling: 120 });
    const ready = () => wait(({ worldSeed, generator }) => {
      const profile = window.__mythwroughtTest?.fourBiomeProfile();
      return profile?.seed === worldSeed && profile.generator === generator;
    }, native);
    const position = async () => {
      if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
      await page.evaluate(({ stance, aim }) => {
        const game = window.__mythwroughtTest, pose = game.teleportCave(...stance);
        const dx = aim[0] - pose.x, dy = aim[1] - pose.feet - 1.55, dz = aim[2] - pose.z;
        game.setOrientation(Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)));
      }, { stance: native.stance, aim: native.aim });
      await wait(({ key, stance }) => {
        const game = window.__mythwroughtTest, pose = game.m5ObservedPose(), scene = document.querySelector('#scene').dataset;
        return pose.onGround && !pose.creative && Math.abs(pose.feet - stance[1]) < .04 &&
          Math.hypot(pose.x - stance[0] - .5, pose.z - stance[2] - .5) < .17 &&
          game.snapshot().chunks.includes(key) && scene.veilreachVisibleOwners?.split(';').includes(key) &&
          window.__upperCompactRoofDraw;
      }, native);
    };
    const read = () => page.evaluate(async ({ overlayKey, legacyKey, geometry }) => {
      const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const game = window.__mythwroughtTest, scene = document.querySelector('#scene').dataset;
      const snapshot = game.mobAcceptanceSnapshot();
      return { raw: mountainV8Storage(localStorage).getItem(overlayKey), legacy: localStorage.getItem(legacyKey),
        cells: geometry.map(({ at }) => game.pack3Block(...at)), draw: window.__upperCompactRoofDraw,
        offline: !navigator.onLine, owners: Number(scene.upperGpuOwners), bytes: Number(scene.upperGpuBytes),
        faults: game.gpuUploadFaults(), glError: snapshot.glError, contextLost: snapshot.contextLost };
    }, { overlayKey, legacyKey, geometry });
    const verifyRead = ({ raw, legacy: control, cells, draw, faults, offline, owners, bytes, glError, contextLost }) => {
      assert.equal(typeof raw, 'string');
      assert.equal(upperWitnessDigest(raw), native.overlaySha256);
      assert.equal(control, legacy);
      assert.equal(cells.length, geometry.length);
      assert.ok(cells.every(cell => cell?.asset === 'pack3:070' && cell.yaw === 0));
      assert.deepEqual(draw, { vertexSha256: native.upload.vertices, indexSha256: native.upload.indices,
        indexCount: native.upload.indexCount });
      assert.ok(offline && owners > 0 && owners <= UPPER_GPU_OWNERS && bytes >= native.upload.ownerBytes && bytes <= UPPER_RESIDENT_BYTES);
      assert.deepEqual(faults, []);
      assert.equal(glError, 0);
      assert.equal(contextLost, false);
      return { draw, owners, bytes, cells: cells.length, overlaySha256: native.overlaySha256 };
    };
    const capture = async name => {
      const image = await page.screenshot();
      const file = output + '.' + name + '.png';
      await writeFile(file, image, { flag: 'wx' });
      return { file: basename(file), sha256: upperWitnessDigest(image) };
    };

    report.stage = 'install exact release and warm the release service worker';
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
    report.stage = 'check stock exact physical owner on its first cold offline open';
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await ready();
    await position();
    report.first = verifyRead(await read());
    report.grounded = await capture('grounded');

    report.stage = 'cold offline reopened stock owner and exact sidecar';
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await ready();
    await position();
    const reopened = await read();
    report.cold = verifyRead(reopened);
    report.groundedCold = await capture('grounded-cold');

    report.stage = 'installed hard original-input refusal control';
    report.refusal = await page.evaluate(async ({ seed, overBudget }) => {
      const { createPack3RuntimeStage, Pack3ChunkBudgetExceeded } = await import('/src/builder-assets/pack3-runtime.mjs');
      const stage = createPack3RuntimeStage({ seed, edits: new Map(), get: () => 0 }, { allowIndexed: true });
      const before = stage.serialize();
      try {
        stage.placeMany(overBudget);
        throw Error('Over-budget input entered the installed construction owner');
      } catch (error) {
        if (!(error instanceof Pack3ChunkBudgetExceeded)) throw error;
        return { section: error.sectionKey, unchanged: before === stage.serialize(), reason: error.message };
      }
    }, { seed: native.worldSeed, overBudget });
    assert.equal(report.refusal.unchanged, true);
    assert.equal(report.refusal.section, native.control.section);

    for (const [name, rise, skyArt] of [['sky', 0, true], ['origin-height', -native.phaseOffset[1], false]]) {
      report.stage = 'strict installed original battlement parity ' + name;
      const optical = await page.evaluate(compareCompactPack3Roof, { raw: reopened.raw, seed: native.worldSeed,
        count: geometry.length, observedCells: reopened.cells, assets: staged,
        indexLimit: PACK3_RUNTIME_INDEX_INPUT_LIMIT, vertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT,
        expectedVisibleVertices: native.nativeSection.raw, contactUnderlay: false, replayRise: rise, skyArt });
      (report.optics ??= {})[name] = optical;
      assert.equal(optical.overlaySha256, native.overlaySha256);
      assert.equal(optical.glError, 0);
      assert.equal(optical.attributes.literalTriangles, optical.attributes.triangles);
      assert.equal(optical.attributes.maxUvError, 0);
      if (!skyArt && native.phaseOffset[0] === 0 && native.phaseOffset[2] === 0)
        assert.equal(optical.attributes.packedSha256, native.nativeSection.vertexSha256);
      assert.ok(optical.views.every(view => view.visible > 100 && view.artPixels > 100 &&
        view.silhouette === 0 && view.maxRgbDelta <= 1), 'Exact installed battlement shader exceeded existing parity gates');
    }
    assert.deepEqual(report.errors, []);
    report.stage = 'original stock battlements drawn and cold recovered with strict source-height and sky optics';
  } catch (error) {
    report.failure = error.message;
    throw error;
  } finally {
    await writeFile(output, JSON.stringify(report, null, 2) + '\n');
    await browser?.close();
  }
}
