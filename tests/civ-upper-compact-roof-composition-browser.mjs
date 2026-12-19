import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename } from 'node:path';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, PACK3_RUNTIME_INDEX_INPUT_LIMIT } from '../src/builder-assets/pack3-runtime.mjs';
import { resolvePack3BuilderAsset } from '../src/builder-assets/pack3.mjs';
import { V8_ACTIVE_KEY } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES } from '../src/world-height-budget.mjs';
import { capturePack3TerrainSources, compareCompactPack3Roof } from './helpers/compact-pack3-roof-parity-browser.mjs';
import { captureUpperCompactRoofDraw, prepareUpperCompactRoofWitness, prepareUpperOrdinaryIndexedRoofWitness, prepareUpperPack3InstanceWitness,
  upperWitnessDigest } from './helpers/upper-compact-roof-witness.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_INDEXED_ROOF_REPORT: output,
  CIV_INDEXED_ROOF_RELEASE: release, CIV_INDEXED_ROOF_ART_PARITY_SHA256: manifestSha256, CIV_UPPER_ROOF_WITNESS: witness } = process.env;
assert.ok(output && release && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin) && /^[0-9a-f]{64}$/.test(manifestSha256));
assert.ok(witness === undefined || ['dense-clay', 'ordinary-snow-medium', 'instances-forest-small'].includes(witness), 'Unknown upper composition witness');
const ordinaryIndexed = witness === 'ordinary-snow-medium';
const instanced = witness === 'instances-forest-small';
const mine = process.env.CIV_PACK3_INSTANCE_MINE === '1';
const certified = process.env.CIV_PACK3_INSTANCE_CERTIFIED === '1';
assert.ok(!(mine || certified) || instanced, 'The certified or edited roof scope requires the exact Forest strip witness');
const installUrl = instanced ? new URL('?pack3-roof-instancing', origin) : origin;
const staged = await fetch(new URL('nonblock-stage-assets.json', origin));
assert.ok(staged.ok);
const manifestBytes = Buffer.from(await staged.arrayBuffer());
assert.equal(upperWitnessDigest(manifestBytes), manifestSha256);
const { version, assets } = JSON.parse(manifestBytes);
const paths = ['./src/main.mjs', './src/terrain-mesh-composition.mjs', './src/indexed-terrain-geometry.mjs', './src/builder-assets/pack3-runtime.mjs',
  './src/builder-assets/pack3-roof-compaction.mjs', './src/builder-assets/pack3-roof-contact.mjs', './src/storybook-materials.mjs'];
if (instanced) paths.push('./src/builder-assets/pack3-roof-instancing.mjs', './src/builder-assets/pack3-roof-instance-gpu.mjs',
  './src/veilreach/nearby-terrain.mjs', './src/world-height-budget.mjs', './src/gpu-pipeline.mjs', './src/builder-assets/pack3-live.mjs');
const installedAssets = Object.fromEntries(paths.map(path => [path, assets[path]]));
for (const digest of Object.values(installedAssets)) assert.match(digest, /^[0-9a-f]{64}$/);
const fixture = instanced ? await prepareUpperPack3InstanceWitness(process.env.CIV_PACK3_INSTANCE_BUILDER, { planMine: mine, certified }) :
  ordinaryIndexed ? await prepareUpperOrdinaryIndexedRoofWitness() :
  await prepareUpperCompactRoofWitness({ dense: witness === 'dense-clay' });
for (const [path, digest] of Object.entries(fixture.requiredAssets ?? {})) assert.equal(installedAssets['./' + path], digest);
const { source, sourceVersion, seed, generator, owner, key, stance, aim, geometry, upload } = fixture;
const scope = instanced ? 'Installed exact original Forest roof with native strip instances and natural upper terrain composition' :
  ordinaryIndexed ? 'Installed exact ordinary indexed Snow roof and natural upper terrain composition' :
  'Installed exact original Clay roof and natural upper terrain composition';
const report = { scope, source, sourceVersion, seed,
  generator, owner, key, stance, aim, stage: 'install exact composed owner', expectedUpload: upload,
  ...(instanced && { drawBounds: fixture.drawBounds, certified }),
  ...(mine && { edit: { ...fixture.edit, backup: upperWitnessDigest(fixture.edit.backup) } }),
  manifest: { version, sha256: manifestSha256, assets: installedAssets }, errors: [] };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });

const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
try {
  browser = await chromium.launch({ executablePath,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  await page.addInitScript(({ active, entries }) => {
    if (localStorage.getItem(active) === null) for (const [name, value] of entries) localStorage.setItem(name, value);
  }, { active: V8_ACTIVE_KEY, entries: fixture.entries });
  await page.addInitScript(capturePack3TerrainSources);
  await page.addInitScript(captureUpperCompactRoofDraw, { ...upload, trackRetirement: mine });
  if (mine) await page.addInitScript(captureUpperCompactRoofDraw, fixture.edit.upload);
  const wait = (fn, args) => page.waitForFunction(fn, args, { timeout: 180000, polling: 90 });
  const rendererReady = () => wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator;
  }, { seed, generator });
  const readWorkerRelease = () => page.evaluate(async () => {
    const worker = navigator.serviceWorker.controller;
    if (!worker) throw Error('No controlling installed worker');
    const channel = new MessageChannel();
    const result = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Controlling worker release receipt timed out')), 5000);
      channel.port1.onmessage = event => { clearTimeout(timeout); resolve(event.data); };
      worker.postMessage('mythwrought-worker-release', [channel.port2]);
    }).finally(() => channel.port1.close());
    return { release: result, script: worker.scriptURL };
  });
  const position = async (receipt = '__upperCompactRoofDraw') => {
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    await page.evaluate(({ stance, aim }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...stance);
      game.aimAt(...aim);
    }, { stance, aim });
    await wait(({ key, stance, receipt }) => {
      const game = window.__mythwroughtTest, pose = game.m5ObservedPose(), scene = document.querySelector('#scene').dataset;
      return pose.onGround && !pose.creative && Math.abs(pose.feet - stance[1]) < .04 &&
        Math.hypot(pose.x - stance[0] - .5, pose.z - stance[2] - .5) < .17 &&
        scene.veilreachVisibleOwners?.split(';').includes(key) && window[receipt];
    }, { key, stance, receipt });
  };
  const read = () => page.evaluate(async ({ overlayKey, legacyKey, cells, backupKey, seed }) => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { worldSlotKey } = await import('/src/seeds.mjs');
    const game = window.__mythwroughtTest, data = document.querySelector('#scene').dataset;
    const store = mountainV8Storage(localStorage);
    return { exactDraw: window.__upperCompactRoofDraw, editedDraw: window.__pack3RoofEditedDraw, raw: store.getItem(overlayKey),
      cells: cells.map(at => game.pack3Block(...at)), legacy: localStorage.getItem(legacyKey), offline: !navigator.onLine,
      backup: backupKey && store.getItem(backupKey), editBatches: Number(data.meshEditBatches),
      retired: window.__pack3RoofRetired, activeSave: store.getItem(worldSlotKey(seed)),
      upperBytes: Number(data.upperGpuBytes), upperOwners: Number(data.upperGpuOwners), faults: game.gpuUploadFaults() };
  }, { overlayKey: fixture.overlayKey, legacyKey: fixture.legacyKey, cells: geometry.map(row => row.at), backupKey: fixture.edit?.backupKey, seed });
  const verifyResidency = ({ upperBytes, upperOwners, offline, faults }, expected = upload) => {
    assert.ok(offline && Number.isSafeInteger(upperOwners) && upperOwners > 0 && upperOwners <= UPPER_GPU_OWNERS);
    assert.ok(upperBytes >= expected.vertexBytes + expected.indexBytes && upperBytes <= UPPER_RESIDENT_BYTES);
    assert.deepEqual(faults, []);
    return { upperBytes, upperOwners };
  };
  const captureGroundedView = async name => {
    const bytes = await page.screenshot();
    const path = output + '.' + name + '.png';
    await writeFile(path, bytes, { flag: 'wx' });
    return { file: basename(path), sha256: upperWitnessDigest(bytes) };
  };
  await page.goto(installUrl.toString(), { waitUntil: 'domcontentloaded' });
  await rendererReady();
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.release, release);
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  if (instanced) {
    report.onlineWorker = await readWorkerRelease();
    assert.equal(report.onlineWorker.release, release);
  }
  await context.setOffline(true);
  report.stage = 'draw the exact natural owner and original indexed roof';
  await position();
  const before = await read();
  assert.equal(upperWitnessDigest(before.raw), fixture.overlaySha256);
  if (instanced) assert.ok(JSON.parse(before.raw).entries.every(row => certified ? !Object.hasOwn(row, 'authoredRoof') : row.authoredRoof === true));
  const material = resolvePack3BuilderAsset(geometry[0].asset).blockId;
  assert.ok(before.cells.every(cell => cell?.id === material && cell.yaw === 0));
  assert.equal(before.legacy, fixture.legacy);
  report.beforeResidency = verifyResidency(before);
  report.beforeDraw = before.exactDraw;
  if (ordinaryIndexed || instanced) report.beforeGroundedView = await captureGroundedView('grounded');
  if (mine) {
    const edit = fixture.edit;
    report.stage = 'submit original Pack 3 mine through the stock control';
    await page.evaluate(({ stance, yaw, pitch }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...stance);
      game.setOrientation(yaw, pitch);
    }, edit);
    await page.locator('#dig').tap();
    await wait(cell => window.__mythwroughtTest.pack3Block(...cell) === null, edit.cell);
    await position('__pack3RoofEditedDraw');
    const edited = await read();
    report.editedWarm = verifyResidency(edited, edit.upload);
    report.editedWarm.draw = edited.editedDraw;
    report.editedWarm.retired = edited.retired;
    assert.ok(edited.editBatches > before.editBatches);
    assert.deepEqual(before.retired, { buffer: false, vao: false });
    assert.deepEqual(edited.retired, { buffer: true, vao: true });
    assert.equal(upperWitnessDigest(edited.raw), edit.overlaySha256);
    assert.equal(edited.backup, before.raw);
    assert.equal(edited.legacy, before.legacy);
    assert.equal(edited.activeSave, before.activeSave);
    report.editedWarmView = await captureGroundedView('mine');
    report.stage = 'recover the exact edited original owner cold offline';
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await rendererReady();
    report.coldWorker = await readWorkerRelease();
    assert.deepEqual(report.coldWorker, report.onlineWorker);
    await position('__pack3RoofEditedDraw');
    const restored = await read();
    report.editedCold = verifyResidency(restored, edit.upload);
    report.editedCold.draw = restored.editedDraw;
    assert.deepEqual(restored.editedDraw, edited.editedDraw);
    assert.deepEqual(restored.cells, edited.cells);
    assert.equal(restored.raw, edited.raw);
    assert.equal(restored.backup, before.raw);
    assert.equal(restored.legacy, before.legacy);
    assert.equal(restored.activeSave, before.activeSave);
    report.editedColdView = await captureGroundedView('mine-cold');
    assert.deepEqual(report.errors, []);
    report.stage = 'stock mine updated the signed roof sidecar and rebuilt the same owner after offline reload';
  } else {
    report.stage = 'recover the exact composed owner cold offline';
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await rendererReady();
    if (instanced) {
      report.coldWorker = await readWorkerRelease();
      assert.deepEqual(report.coldWorker, report.onlineWorker);
    }
    await position();
    const after = await read();
    assert.equal(after.raw, before.raw);
    assert.deepEqual(after.cells, before.cells);
    assert.equal(after.legacy, before.legacy);
    assert.deepEqual(after.exactDraw, before.exactDraw);
    report.afterResidency = verifyResidency(after);
    report.afterDraw = after.exactDraw;
    if (ordinaryIndexed || instanced) report.afterGroundedView = await captureGroundedView('grounded-cold');
    report.exactOriginalCells = after.cells.length;
    report.overlaySha256 = upperWitnessDigest(after.raw);
    report.stage = 'verify the original material with the installed terrain shader';
    const optical = await page.evaluate(compareCompactPack3Roof, { raw: after.raw, seed, count: geometry.length,
      observedCells: after.cells, assets: installedAssets, indexLimit: PACK3_RUNTIME_INDEX_INPUT_LIMIT,
      vertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, expectedVisibleVertices: fixture.instanced?.oldInputs ?? fixture.opticalReference?.inputs ?? 23052,
      contactUnderlay: !ordinaryIndexed, replayRise: 0, ordinaryIndexed, instanced: fixture.instanced, instanceBounds: fixture.drawBounds?.[1] });
    report.artParity = optical;
    assert.equal(optical.overlaySha256, report.overlaySha256);
    assert.equal(optical.glError, 0);
    if (instanced) {
      assert.equal(optical.attributes.instanceQuads, fixture.instanced.instances);
      assert.equal(optical.attributes.triangles * 3, fixture.instanced.oldInputs);
      assert.equal(optical.attributes.literalTriangles * 3 + optical.attributes.instanceQuads * 6, fixture.instanced.oldInputs);
      assert.equal(optical.visibleInputs, fixture.instanced.physicalInputs);
      assert.equal(optical.attributes.packedBytes, fixture.instanced.sectionBytes);
    } else if (ordinaryIndexed) {
      const { inputs, ...hashes } = fixture.opticalReference;
      for (const [field, digest] of Object.entries(hashes)) assert.equal(optical.attributes[field], digest);
      assert.equal(optical.attributes.triangles * 3, inputs);
      assert.equal(optical.attributes.literalTriangles, 0);
    } else {
      assert.equal(optical.attributes.literalTriangles, optical.attributes.triangles);
    }
    assert.equal(optical.attributes.maxUvError, 0);
    assert.ok(optical.views.every(view => view.visible > 100 && view.artPixels > 100 && view.silhouette === 0 && view.maxRgbDelta <= 1));
    assert.deepEqual(report.errors, []);
    report.stage = instanced ? 'exact composed owner drawn and recovered offline with strict original strip parity' :
      ordinaryIndexed ? 'exact composed owner drawn and recovered offline with strict ordinary indexed parity' :
      'exact composed owner drawn and recovered offline with strict literal parity';
  }
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await browser?.close();
}
