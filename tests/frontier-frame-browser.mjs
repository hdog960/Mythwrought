import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { frontierBrushObservationGeneration } from '../src/age-of-integration/frontier-ashlar-observation.mjs';
import { frontierLandmarkGeneration } from '../src/age-of-integration/frontier-landmark-owner.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { WINDFOLD_FRAME_GENERATOR } from '../src/veilreach-expansion/frontier-structure-catalog.mjs';
import { frontierAtmosphereBindings, lightDustMarker, lightDustMarkerRecipe } from '../src/veilreach-expansion/frontier-field-vial.mjs';
import { SKY_DAY_MS } from '../src/world-clock.mjs';
import { collectPadScale, witnessRetreat } from './frontier-wallrunner-stock.mjs';

import { frontierAshlarBrush, frontierAshlarBrushRecipe, frontierBellfloatThread,
  frontierSleetLining, frontierWinterHandlingPouch, frontierWinterHandlingPouchRecipe, privateHandcraftRecipe } from '../src/age-of-integration/private-inventory-ports.mjs';
import { walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { frontierSleetLiningRecipe } from '../src/veilreach-expansion/frontier-recipes.mjs';

const ashlarBrushEffect = process.argv.includes('--halflight-ashlar-brush-effect');
const ashlarBrush = ashlarBrushEffect || process.argv.includes('--halflight-ashlar-brush');
const origin = process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4327/';
const evidence = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));

const coldSampler = process.argv.includes('--cloudwell-cold-sampler');
const groupWinterReferences = process.argv.includes('--cloudwell-winter-pouch-group');
const winterPouch = groupWinterReferences || process.argv.includes('--cloudwell-winter-pouch');
const winterRoute = winterPouch
  ? await evidence('../docs/developer-checkpoints/evidence/2026-12-14/original-cloudwell-winter-pouch-route-native.json')
  : null;
const native = ashlarBrush
  ? (await evidence('../docs/developer-checkpoints/evidence/2026-12-12/v847-native-ancient-frontier-materials.json'))
    .results.find(({ ancient }) => ancient.id === 'halflight-cairns')
  : winterRoute ?? JSON.parse(await readFile(process.env.FRONTIER_FRAME_PLAN, 'utf8'));
const { twig, shards, fiber } = JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v664-bound-wedge-quartz-native-course.json', import.meta.url), 'utf8'));
const { seed, ancient } = native;
const halflightSlatPath = process.env.HALFLIGHT_SLAT_PLAN;
const halflightSlat = ashlarBrush
  ? (await evidence('../docs/developer-checkpoints/evidence/2026-12-12/v904-halflight-slat-and-defense-diagnosis.json')).slat.native
  : halflightSlatPath ? JSON.parse(await readFile(halflightSlatPath, 'utf8')) : null;
const brushRoute = ashlarBrush
  ? await evidence('../docs/developer-checkpoints/evidence/2026-12-14/original-halflight-bellfloat-thread-route-native.json')
  : null;
const brushLandmark = ashlarBrushEffect
  ? (await evidence('../docs/developer-checkpoints/evidence/2026-12-12/v798-frontier-native-landmark-awards.json'))
    .results.find(({ id }) => id === 'halflight-cairns')
  : null;
const dew = winterPouch ? await evidence('../docs/developer-checkpoints/evidence/2026-12-12/v826-native-frontier-field-owner.json')
  : process.env.FRONTIER_DEW_PLAN ? JSON.parse(await readFile(process.env.FRONTIER_DEW_PLAN, 'utf8')) : null;
const layout = winterPouch ? 'cloudwell-ring' : process.env.FRONTIER_ATMOSPHERE_LAYOUT;
const atmosphericPlan = winterPouch ? await evidence('../docs/developer-checkpoints/evidence/2026-12-12/v838-native-frontier-atmosphere-materials.json')
  : layout ? JSON.parse(await readFile(process.env.FRONTIER_ATMOSPHERE_PLAN, 'utf8')) : null;
const samples = atmosphericPlan?.results.filter(row => row.layout === layout);
const markPlan = process.env.FRONTIER_LIGHT_DUST_PLAN ? JSON.parse(await readFile(process.env.FRONTIER_LIGHT_DUST_PLAN, 'utf8')) : null;
const generator = samples?.[0]?.generator ?? native.generator ?? WINDFOLD_FRAME_GENERATOR;
if (halflightSlat) assert.deepEqual([halflightSlat.seed, halflightSlat.generator, ancient.id],
  [seed, generator, 'halflight-cairns']);
if (dew) assert.deepEqual([dew.seed, dew.generator], [seed, WINDFOLD_FRAME_GENERATOR]);
if (layout) assert.ok(dew && seed === atmosphericPlan.seed && samples.length,
  'Atmosphere qualification needs the exact mounted sources and native vial ingredients');
if (markPlan) assert.ok(layout === 'windfold-chain' && markPlan.generator === generator && markPlan.lichen.length >= 2);
if (coldSampler) assert.ok(layout === 'cloudwell-ring' && dew.mud.length >= 5);
if (ashlarBrushEffect) {
  assert.deepEqual([brushLandmark.generator, brushLandmark.island.seen.point, brushLandmark.originalGeometry.approach,
    brushLandmark.point, brushLandmark.originalGeometry.signature], [
    generator, [554, 155, 516], [627, 142, 589], [631, 142, 589], [630, 146, 587],
  ]);
}
if (winterPouch) {
  assert.ok(!coldSampler && !ashlarBrush && !markPlan && !halflightSlatPath);
  assert.deepEqual([seed, generator, winterRoute.plants.length, winterRoute.fiber.length],
    [27206, 'mythwrought-world-ascension-v92-cloudwell-ring', 3, 4]);
}
let exactStage;
if (brushRoute) {
  const { track, perch, species, forward, reverse } = brushRoute;
  assert.ok(!coldSampler && !dew && !layout && !markPlan && !halflightSlatPath);
  assert.deepEqual([brushRoute.seed, brushRoute.generator, ancient.id], [seed, generator, 'halflight-cairns']);
  assert.deepEqual([species, perch, track[0], track.at(-1)], [
    'frontier-astral-bellfloat', [634.5, 142, 594.5], [624, 142, 600], [634, 142, 595],
  ]);
  assert.ok(forward.ok && reverse.ok && forward.reached === track.length && reverse.reached === track.length);
}
if (brushRoute || winterPouch) {
  const expected = process.env.FRONTIER_FRAME_EXPECTED_MANIFEST_SHA256;
  const release = process.env.FRONTIER_FRAME_EXPECTED_RELEASE;
  assert.match(expected ?? '', /^[a-f0-9]{64}$/);
  assert.ok(release && process.env.FRONTIER_FRAME_REPORT);
  const response = await fetch(new URL('nonblock-stage-assets.json', origin), { signal: AbortSignal.timeout(15000) });
  assert.ok(response.ok, 'The exact installed stage manifest is unavailable');
  const bytes = Buffer.from(await response.arrayBuffer());
  const manifestSha256 = createHash('sha256').update(bytes).digest('hex');
  assert.equal(manifestSha256, expected);
  exactStage = { release, manifestSha256, version: JSON.parse(bytes).version, origin };
}
const slot = { key: worldSlotKey(179), save: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const context = await browser.newContext({ viewport: { width: 932, height: 430 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
await page.clock.install({ time: new Date('2026-12-12T18:00:00Z') });
const report = { seed, generator, ...(ancient ? { ancientCell: ancient.target } : {}), errors: [],
  ...(exactStage ? { installation: exactStage, node: process.version, browser: browser.version() } : {}) };
const gathering = 'frontier-survival-v1', achievements = 'adventure:frontier-achievements';
const award = 'veilreach:achievement:from-the-original-frame';
const brushClaim = 'halflight-cairns:ashlar-brush', returnCairn = 'veilreach:achievement:return-cairn';
const brushEdge = [630.03, 146.5, 587.97];
const brushOccluded = [630, 145, 587];
const wait = (predicate, arg, timeout = 90000) => page.waitForFunction(predicate, arg, { timeout, polling: 120 });
const active = () => wait(generator => window.__mythwroughtTest?.fourBiomeProfile()?.generator === generator &&
  document.querySelector('#notice')?.hidden && Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 18, generator);
const menu = () => page.locator('#menu').tap();
const closeHelp = () => page.locator('#closeHelp').tap();
const dig = () => page.locator('#dig').tap();
const block = cell => page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell);

const read = generation => page.evaluate(({ database, store, key }) => new Promise((resolve, reject) => {
  const open = indexedDB.open(database);
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    if (!db.objectStoreNames.contains(store)) { db.close(); resolve(null); return; }
    const tx = db.transaction(store), request = tx.objectStore(store).get(key);
    tx.oncomplete = () => { db.close(); resolve(request.result ?? null); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  };
}), { database: V8_STORAGE_PREFIX + GAMEPLAY_DB, store: GAMEPLAY_STORE,
  key: JSON.stringify(['world:' + seed, generator, generation]) });

async function receipt(generation, match) {
  const expires = Date.now() + 45000;
  do {
    const saved = JSON.parse(await read(generation))?.receipts.find(match);
    if (saved) return saved;
    await page.waitForTimeout(120);
  } while (Date.now() < expires);
  assert.fail('Expected a committed source receipt for ' + generation);
}

async function place(at, aim, cell) {
  await page.evaluate(({ at: [x, y, z], aim }) => {
    const game = window.__mythwroughtTest;
    game.teleportCave(Math.floor(x), y, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
    if (aim) game.aimAtStagedPoint(...aim);
  }, { at, aim });
  await wait(({ at: [x, y, z], cell }) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    const scene = document.querySelector('#scene');
    return pose.onGround && !pose.creative && game.flightInfo().resident &&
      (!cell || scene.dataset.targetBlock === cell.join(',')) && scene.dataset.pendingChunks === '0' &&
      Math.hypot(pose.x - x, pose.feet - y, pose.z - z) < .05;
  }, { at, cell });
}

const position = ({ stance, body, pose, aim, cell }) => place(stance ?? pose ?? [body.x, body.feet, body.z], aim, cell);

let harvestRevision = 0;
async function gather(witness, staged = true) {
  report.stage = 'gather original cell ' + witness.cell.join(',');
  if (staged) await position(witness);
  else await aimAtReachedWinterMaterial(witness);
  for (let attempt = 0; attempt < 6; attempt++) {
    await dig();
    if (await wait(cell => window.__mythwroughtTest.block(...cell) === 0, witness.cell, 7000)
      .then(() => true, error => { if (error.name !== 'TimeoutError') throw error; return false; })) break;
  }
  const recovered = await receipt(gathering, record => record.revision === harvestRevision + 1);
  harvestRevision++;
  assert.deepEqual(JSON.parse(recovered.outcome).cell, witness.cell);
  return recovered;
}

async function verifyFrame() {
  const itemId = ancient.itemId ?? 'artifice:material:frontier-windfold-beam-tenon';
  const sourceAction = ancient.sourceAction ?? 'harvest:mining:windfold-beam-tenon';
  const name = ancient.name ?? 'Windfold Beam Tenon';
  const hasAward = ancient.id === 'fallen-beam-court';
  const generations = [gathering, ...(hasAward || ashlarBrushEffect ? [achievements] : []),
    ...(ashlarBrushEffect ? [frontierLandmarkGeneration, frontierBrushObservationGeneration] : [])];
  const frame = { ...ancient.stances[0], cell: ancient.target };
  report.stage = 'verify bare-hand refusal at the original signature';
  await wait(() => Boolean(document.querySelector('#frontierInventory')));
  await position(frame);
  await dig();
  await wait(() => document.querySelector('#status').textContent.includes('Equip the Bound Wedge'));
  assert.equal(await block(frame.cell), ancient.block);
  assert.equal(JSON.parse(await read(gathering)).revision, 0);
  for (const witness of [twig, ...shards]) await gather(witness);
  const firstFiber = await gather(fiber), renewAt = JSON.parse(firstFiber.outcome).readyAt;
  const now = await page.evaluate(() => Date.now());
  await page.clock.fastForward(Math.max(0, renewAt - now) + 1000);
  await wait(({ cell, block }) => window.__mythwroughtTest.block(...cell) === block, fiber);
  await gather(fiber);

  report.stage = 'craft and equip the original Bound Wedge';
  await menu();
  const advanced = page.locator('#advancedMenu'), inventory = page.locator('#frontierInventory');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await inventory.getByRole('button', { name: 'Craft Bound Wedge', exact: true }).tap();
  await inventory.getByText('1 × Bound Wedge', { exact: true }).waitFor();
  const wedge = await receipt(gathering, row => row.request.source === 'artifice:recipe:bound-wedge');
  assert.equal(wedge.revision, harvestRevision + 1);
  await inventory.getByRole('button', { name: 'Equip Bound Wedge', exact: true }).tap();
  await closeHelp();

  report.stage = 'recover ' + name + ' without removing the original cutstone';
  await position(frame);
  await dig();
  const sample = await receipt(gathering, row => row.request.source === sourceAction);
  assert.deepEqual(JSON.parse(sample.outcome), { kind: 'harvest-collected', cell: ancient.target, itemId, quantity: 1 });
  assert.equal(await block(frame.cell), ancient.block);
  const awarded = hasAward ? await receipt(achievements, row => row.claim === award) : null;
  if (awarded) assert.deepEqual(JSON.parse(awarded.outcome).resources, [
    { resourceId: 'veilreach:resource:windfold-beam-tenon', revision: sample.revision, claim: sample.claim },
  ]);
  const firstClaim = await read(gathering);
  await dig();
  assert.equal(await read(gathering), firstClaim);
  await menu();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await inventory.getByText('1 × ' + name, { exact: true }).waitFor();
  await closeHelp();
  if (halflightSlat) {
    harvestRevision = sample.revision;
    report.slat = await craftHalflightSlat(advanced, inventory);
  }
  if (brushRoute) {
    report.ashlarBrush = { stockPreparation: 'staged original Wedge, Washer and Slat inputs',
      stagedObservation: center(brushRoute.track[0]), nativeCourse: brushRoute.track };
    await craftHalflightAshlarBrush(advanced, inventory, report.ashlarBrush);
    if (ashlarBrushEffect) {
      report.ashlarBrush.effect = {};
      await useAshlarBrush(advanced, inventory, report.ashlarBrush.effect, report.ashlarBrush.crafted);
    }
  }
  const saves = await Promise.all(generations.map(read));

  report.stage = 'reopen the exact receipts and cutstone without network';
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  if (hasAward) {
    await page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
    await page.getByRole('heading', { name: 'From the Original Frame', exact: true }).waitFor();
  }
  assert.deepEqual(await Promise.all(generations.map(read)), saves);
  assert.equal(await block(frame.cell), ancient.block);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), slot.key), slot.save);
  if (brushRoute) await verifyAshlarBrushCold(advanced, inventory, report.ashlarBrush);
  if (ashlarBrushEffect) {
    await verifyAshlarBrushEffectCold(advanced, inventory, report.ashlarBrush.effect);
    assert.deepEqual(await Promise.all(generations.map(read)), saves);
    assert.equal(await block(frame.cell), ancient.block);
  }
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, bareHandRefused: true, cutstonePreserved: true, liveInventory: true, wedge, sample,
    awarded, digest: saves.map(raw => createHash('sha256').update(raw).digest('hex')), exactOfflineRecovery: true });
}

async function craftHalflightSlat(advanced, inventory) {
  const twigId = 'artifice:material:dry-twig';
  const itemId = 'artifice:material:splitwood-slat';
  const recipe = 'artifice:recipe:splitwood-slat';
  const button = inventory.getByRole('button', { name: 'Craft Splitwood Slat', exact: true });
  const inspect = async () => {
    await menu();
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    await button.waitFor();
    return button.isEnabled();
  };
  assert.equal(halflightSlat.twigs.length, 2);
  assert.equal(await inspect(), false);
  await closeHelp();
  const first = await gather(halflightSlat.twigs[0]);
  assert.equal(await inspect(), false);
  await closeHelp();
  const second = await gather(halflightSlat.twigs[1]);
  const snapshot = JSON.parse(await read(gathering));
  const before = JSON.parse(snapshot.state).inventory.stock;
  assert.equal(before[twigId], 2);
  assert.equal(before[itemId], undefined);
  assert.equal(await inspect(), true);
  await button.tap();
  const crafted = await receipt(gathering, row => row.request.source === recipe);
  assert.equal(crafted.revision, snapshot.revision + 1);
  assert.equal(JSON.parse(crafted.request.evidence).elapsedTicks, 9);
  const outcome = JSON.parse(crafted.outcome);
  assert.deepEqual(outcome.ingredients, [{ itemId: twigId, quantity: 2 }]);
  assert.deepEqual(outcome.outputs, [{ itemId, quantity: 1 }]);
  await inventory.getByText('1 × Splitwood Slat', { exact: true }).waitFor();
  assert.equal(await button.isDisabled(), true);
  const expected = { ...before, [itemId]: 1 };
  delete expected[twigId];
  assert.deepEqual(JSON.parse(JSON.parse(await read(gathering)).state).inventory.stock, expected);
  await closeHelp();
  return { crafted, twigs: [first, second], refusedWithZeroAndOneTwig: true, duplicateRefused: true };
}

const center = ([x, feet, z]) => [x + .5, feet, z + .5];
const stock = record => JSON.parse(record.state).inventory.stock;
const halflightTerrain = () =>
  page.evaluate(key => localStorage.getItem(key), V8_STORAGE_PREFIX + worldSlotKey(seed));

async function openFrontierInventory(advanced) {
  await menu();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
}

async function craftHalflightAshlarBrush(advanced, inventory, proof) {
  const recipe = frontierAshlarBrushRecipe, thread = frontierBellfloatThread.id, brush = frontierAshlarBrush.id;
  const ingredients = [thread, 'artifice:material:frontier-lantern-cairn-washer', 'artifice:material:splitwood-slat']
    .map(itemId => ({ itemId, quantity: 1 }));
  const outputs = [{ itemId: brush, quantity: 1 }];
  assert.equal(recipe.durationTicks, 25);
  assert.deepEqual(recipe.ingredients.map(({ itemId, quantity }) => ({ itemId, quantity })), ingredients);
  assert.deepEqual(recipe.outputs.map(({ itemId, quantity }) => ({ itemId, quantity })), outputs);

  const craft = inventory.getByRole('button', { name: 'Craft Ashlar Brush', exact: true });
  const collect = page.getByRole('button', { name: 'Collect Bellfloat Thread', exact: true });
  const start = await read(gathering), before = JSON.parse(start);
  assert.equal(stock(before)[thread], undefined);
  for (const { itemId } of ingredients.slice(1)) assert.equal(stock(before)[itemId], 1);
  report.stage = 'refuse the original Brush recipe before earning the Thread';
  await openFrontierInventory(advanced);
  await craft.waitFor();
  assert.ok(await craft.isDisabled());
  await closeHelp();
  proof.missingThreadCraftRefused = true;

  const { species, perch, track } = brushRoute;
  report.stage = 'stage only the accepted Bellfloat observation stance';
  await selectSky('#skySetDay');
  await place(center(track[0]), [perch[0], perch[1] + 1, perch[2]]);
  await wait(species => window.__mythwroughtTest.frontierWildlife(species).length === 0, species);
  assert.equal(await collect.isVisible(), false);

  report.stage = 'witness the original same actor fly and return at night';
  await selectSky('#skySetNight');
  proof.airborne = await wait(({ species, perch }) => {
    const animal = window.__mythwroughtTest.frontierWildlife(species).find(row =>
      row.origin.every((value, axis) => value === perch[axis]) && row.health > 0 && !row.grounded &&
      row.motionMode === 'fly' && row.position[1] >= perch[1] + 1.45);
    if (animal) return { id: animal.id, species: animal.species.id, origin: animal.origin,
      position: animal.position, motionMode: animal.motionMode, grounded: animal.grounded };
  }, { species, perch }).then(handle => handle.jsonValue());
  assert.equal(proof.airborne.species, species);
  assert.match(proof.airborne.id, new RegExp('^mob-' + seed.toString(36) + '-[1-9a-z][0-9a-z]*$'));
  proof.landed = await wait(({ species, perch, actor }) => {
    const animal = window.__mythwroughtTest.frontierWildlife(species).find(row =>
      row.id === actor && row.grounded && row.health > 0 &&
      Math.hypot(...row.position.map((value, axis) => value - perch[axis])) <= .16);
    if (animal) return { id: animal.id, position: animal.position, grounded: animal.grounded };
  }, { species, perch, actor: proof.airborne.id }).then(handle => handle.jsonValue());
  assert.equal(await collect.isVisible(), false);
  assert.equal(await read(gathering), start);
  proof.distantCollectionRefused = true;

  report.stage = 'walk the exact original grounded route to the collection stance';
  proof.stops = [];
  for (const step of track.slice(1)) {
    const target = center(step);
    proof.stops.push({ target, actual: await walkStockStop(page, target) });
  }

  report.stage = 'collect the original verified native Bellfloat shed';
  const supportCell = [Math.floor(perch[0]), perch[1] - 1, Math.floor(perch[2])];
  const support = await block(supportCell);
  assert.ok(Number.isInteger(support) && support > 0);
  const terrain = await halflightTerrain();
  assert.ok(terrain, 'Original Halflight terrain save after stock material gathering');
  await collect.tap();
  const shed = await receipt(gathering, row => row.request.source === 'harvest:foraging:bellfloat-thread');
  const shedEvidence = JSON.parse(shed.request.evidence);
  assert.equal(shed.revision, before.revision + 1);
  assert.equal(shed.request.attemptId, 'bellfloat-thread:634:142:594:1');
  assert.equal(shed.claim, shed.request.attemptId);
  assert.deepEqual(shedEvidence.origin, perch);
  assert.equal(shedEvidence.bird, proof.landed.id);
  assert.ok([shedEvidence.airborneAt, shedEvidence.landedAt, shedEvidence.takenAt].every(Number.isSafeInteger));
  assert.ok(shedEvidence.airborneAt < shedEvidence.landedAt && shedEvidence.landedAt <= shedEvidence.takenAt);
  assert.deepEqual(JSON.parse(shed.outcome), { kind: 'harvest-collected', origin: perch, itemId: thread,
    quantity: 1, readyAt: shedEvidence.takenAt + SKY_DAY_MS });
  proof.shed = shed;
  await collect.waitFor({ state: 'hidden' });
  const gathered = JSON.parse(await read(gathering));
  assert.deepEqual(gathered.receipts, [...before.receipts, shed]);
  assert.deepEqual(stock(gathered), { ...stock(before), [thread]: 1 });
  proof.duplicateShedRefused = true;

  report.stage = 'craft the original 25-tick Ashlar Brush with exact stock inputs';
  await openFrontierInventory(advanced);
  await inventory.getByText('1 \u00d7 Bellfloat Thread', { exact: true }).waitFor();
  assert.ok(await craft.isEnabled());
  await craft.tap();
  const crafted = await receipt(gathering, row => row.request.source === recipe.id);
  assert.equal(crafted.revision, gathered.revision + 1);
  assert.equal(JSON.parse(crafted.request.evidence).elapsedTicks, 25);
  const outcome = JSON.parse(crafted.outcome);
  assert.deepEqual(outcome.ingredients, ingredients);
  assert.deepEqual(outcome.outputs, outputs);
  await inventory.getByText('1 \u00d7 Ashlar Brush', { exact: true }).waitFor();
  assert.ok(await craft.isDisabled());
  const final = JSON.parse(await read(gathering));
  const expected = { ...stock(gathered), [brush]: 1 };
  for (const { itemId } of ingredients) delete expected[itemId];
  assert.deepEqual(final.receipts, [...gathered.receipts, crafted]);
  assert.deepEqual(stock(final), expected);
  assert.equal(await block(supportCell), support);
  assert.equal(await halflightTerrain(), terrain);
  await closeHelp();
  Object.assign(proof, { crafted, beforeStock: stock(before), finalStock: stock(final),
    duplicateCraftRefused: true, supportCell, support, terrainSha256: createHash('sha256').update(terrain).digest('hex') });
}

async function verifyAshlarBrushCold(advanced, inventory, proof) {
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), exactStage.release);
  assert.equal(await block(proof.supportCell), proof.support);
  assert.equal(createHash('sha256').update(await halflightTerrain()).digest('hex'), proof.terrainSha256);
  await openFrontierInventory(advanced);
  await inventory.getByText('1 \u00d7 Ashlar Brush', { exact: true }).waitFor();
  assert.ok(await inventory.getByRole('button', { name: 'Craft Ashlar Brush', exact: true }).isDisabled());
  await closeHelp();
  proof.offline = { exactGatheringBytes: true, exactTerrain: true, exactHistoricalSave: true, ashlarBrushVisible: true };
}

const brushAction = () => page.getByRole('button', { name: 'Brush inscription', exact: true });
const readInscriptionAction = () => page.getByRole('button', { name: 'Read inscription', exact: true });

async function equipFrontierTool(advanced, inventory, name) {
  await openFrontierInventory(advanced);
  const equipped = inventory.getByRole('button', { name: 'Unequip ' + name, exact: true });
  if (!await equipped.isVisible()) await inventory.getByRole('button', { name: 'Equip ' + name, exact: true }).tap();
  await equipped.waitFor();
  assert.equal(await equipped.getAttribute('aria-pressed'), 'true');
  await closeHelp();
}

async function walkToBrushInscription() {
  const start = center(brushLandmark.originalGeometry.approach);
  await place(start);
  const actual = await walkStockStop(page, center(brushLandmark.point));
  return { stagedApproach: start, actual };
}

async function observeBrushTarget(aim, target) {
  const startFrame = await page.evaluate(aim => {
    if (aim) {
      const [x, y, z] = aim, game = window.__mythwroughtTest, pose = game.m5ObservedPose();
      game.setOrientation(Math.atan2(x - pose.x, z - pose.z),
        Math.atan2(y - pose.feet - 1.55, Math.hypot(x - pose.x, z - pose.z)));
    }
    return Number(document.querySelector('#scene').dataset.renderedFrames);
  }, aim);
  return wait(({ startFrame, target, point }) => {
    const game = window.__mythwroughtTest, player = game.m5ObservedPose(), scene = document.querySelector('#scene');
    const [x, feet, z] = point;
    if (Number(scene.dataset.renderedFrames) >= startFrame + 13 && scene.dataset.targetBlock === target &&
        player.onGround && !player.creative && game.flightInfo().resident &&
        Math.abs(player.feet - feet) < .025 && Math.hypot(player.x - x, player.z - z) < .14) {
      return { player, target: scene.dataset.targetBlock, frame: Number(scene.dataset.renderedFrames) };
    }
  }, { startFrame, target: target.join(','), point: center(brushLandmark.point) }, 30000).then(handle => handle.jsonValue());
}

async function useAshlarBrush(advanced, inventory, proof, crafted) {
  const { island, point, sourceVersion, originalGeometry: { signature } } = brushLandmark;
  const readLandmark = () => read(frontierLandmarkGeneration);
  const readStroke = () => read(frontierBrushObservationGeneration);
  const brush = brushAction(), inscription = readInscriptionAction();
  const source = brushLandmark.id, kind = 'frontier-inscription-brushed';
  const landmarkRef = { generation: frontierLandmarkGeneration, kind: 'frontier-structure-observed', source, revision: 2 };
  const terrain = await halflightTerrain(), inventoryBytes = await read(gathering);
  assert.equal(await readStroke(), null);
  assert.ok(terrain && inventoryBytes);

  report.stage = 'record the original High Saddle prerequisite and walk the Cairns approach';
  await wait(() => document.querySelector('#scene')?.dataset.mobWriter === 'active');
  await selectSky('#skySetDay');
  proof.stagedHighSaddle = center(island.seen.point);
  await place(proof.stagedHighSaddle);
  proof.highSaddle = await receipt(frontierLandmarkGeneration, row => row.claim === island.seen.id);
  assert.equal(proof.highSaddle.revision, 1);
  assert.deepEqual(JSON.parse(proof.highSaddle.outcome), {
    kind: 'frontier-site-visited', source: island.seen.id, point: island.seen.point,
  });
  proof.approach = await walkToBrushInscription();

  report.stage = 'refuse the equipped Brush until the original inscription is recorded';
  await equipFrontierTool(advanced, inventory, frontierAshlarBrush.name);
  proof.beforeReading = await observeBrushTarget(brushEdge, signature);
  await inscription.waitFor();
  assert.equal(await brush.isVisible(), false);
  assert.equal(await readStroke(), null);
  await inscription.tap();
  proof.inscription = await receipt(frontierLandmarkGeneration, row => row.claim === source);
  assert.equal(proof.inscription.revision, landmarkRef.revision);
  assert.equal(proof.inscription.request.sourceRevision, sourceVersion);
  assert.deepEqual(JSON.parse(proof.inscription.outcome), { kind: landmarkRef.kind, source, point });
  const historical = await readLandmark();
  assert.deepEqual(JSON.parse(historical).receipts, [proof.highSaddle, proof.inscription]);
  proof.returnCairn = await receipt(achievements, row => row.claim === returnCairn);
  assert.deepEqual(JSON.parse(proof.returnCairn.outcome).landmarks, [
    { kind: 'frontier-site-visited', source: island.seen.id, revision: 1, generation: frontierLandmarkGeneration },
    { kind: landmarkRef.kind, source, revision: 2, generation: frontierLandmarkGeneration },
  ]);
  const historicalAward = await read(achievements);

  report.stage = 'refuse the original face with the Bound Wedge and the blocked center aim with the Brush';
  await equipFrontierTool(advanced, inventory, 'Bound Wedge');
  proof.boundWedge = await observeBrushTarget(brushEdge, signature);
  assert.equal(await brush.isVisible(), false);
  assert.equal(await readStroke(), null);
  await equipFrontierTool(advanced, inventory, frontierAshlarBrush.name);
  proof.occludedCenter = await observeBrushTarget(signature.map(value => value + .5), brushOccluded);
  assert.equal(await brush.isVisible(), false);
  assert.equal(await readStroke(), null);

  report.stage = 'brush the unobstructed original face using the visible stock action';
  proof.beforeStroke = await observeBrushTarget(brushEdge, signature);
  await brush.waitFor();
  assert.ok(await brush.isEnabled() && await inscription.isVisible());
  const originalStone = await block(signature), lowerStone = await block(brushOccluded);
  assert.equal(originalStone, ancient.block);
  await brush.tap();
  proof.stroke = await receipt(frontierBrushObservationGeneration, row => row.claim === brushClaim);
  await wait(() => document.querySelector('#status')?.textContent.includes('Inscription brushed'));
  proof.afterStroke = await observeBrushTarget(null, signature);
  await brush.waitFor({ state: 'hidden' });
  assert.ok(await inscription.isVisible());
  const sibling = JSON.parse(await readStroke()), result = JSON.parse(proof.stroke.outcome);
  assert.equal(sibling.revision, 1);
  assert.deepEqual(sibling.receipts, [proof.stroke]);
  assert.equal(sibling.state, proof.stroke.outcome);
  assert.equal(proof.stroke.revision, 1);
  assert.deepEqual(proof.stroke.request, { actorId: 'player:veilreach', source: kind, sourceRevision: sourceVersion,
    attemptId: brushClaim, expectedRevision: 0, evidence: proof.stroke.outcome });
  assert.ok(Number.isSafeInteger(result.worldRevision) && result.worldRevision >= 0);
  assert.deepEqual(result, {
    kind, context: { worldId: 'world:' + seed, profileId: generator, generation: frontierBrushObservationGeneration,
      actorId: 'player:veilreach', sourceVersion },
    tool: frontierAshlarBrush.id, point, signature, inscription: landmarkRef,
    gatheringRevision: crafted.revision, craftRevision: crafted.revision, craftClaim: crafted.claim,
    worldRevision: result.worldRevision, face: [630, 146, 588],
  });
  assert.equal(await readLandmark(), historical);
  assert.equal(await read(achievements), historicalAward);
  assert.equal(await read(gathering), inventoryBytes);
  assert.equal(await halflightTerrain(), terrain);
  assert.equal(await block(signature), originalStone);
  assert.equal(await block(brushOccluded), lowerStone);
  Object.assign(proof, { historicalLandmarksSha256: createHash('sha256').update(historical).digest('hex'),
    historicalAwardSha256: createHash('sha256').update(historicalAward).digest('hex'),
    exactHistoricalLandmarks: true, exactHistoricalAward: true, originalStone, lowerStone,
    exactGatheringAndTerrain: true, duplicateRefused: true });
}

async function verifyAshlarBrushEffectCold(advanced, inventory, proof) {
  report.stage = 'recover the exact Halflight landmark and Brush ledgers and refuse a cold duplicate';
  await wait(() => document.querySelector('#scene')?.dataset.mobWriter === 'active');
  const journal = page.locator('dialog.adventure-fixture-dialog');
  await page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
  await journal.getByRole('heading', { name: 'Return Cairn', exact: true }).waitFor();
  await journal.getByRole('button', { name: 'Close', exact: true }).tap();
  proof.coldApproach = await walkToBrushInscription();
  await equipFrontierTool(advanced, inventory, frontierAshlarBrush.name);
  proof.coldTarget = await observeBrushTarget(brushEdge, brushLandmark.originalGeometry.signature);
  assert.ok(await readInscriptionAction().isVisible());
  assert.equal(await brushAction().isVisible(), false);
  assert.equal(await block(brushLandmark.originalGeometry.signature), proof.originalStone);
  assert.equal(await block(brushOccluded), proof.lowerStone);
  proof.coldDuplicateRefused = true;
}

async function craftFieldVial() {
  const fieldRecipe = 'artifice:recipe:frontier-field-vial';
  const vial = 'artifice:tool:frontier-field-vial';
  const inventory = page.locator('#frontierInventory');
  const equip = label => inventory.getByRole('button', { name: label + ' Field Vial', exact: true }).tap();

  const mud = coldSampler ? [dew.mud[0], dew.mud[1], dew.mud[2], dew.mud[4]] : dew.mud.slice(0, 2);
  for (const witness of [twig, ...mud]) await gather(witness);
  for (let turn = 0; turn < 3; turn++) {
    const source = await gather(fiber), renew = JSON.parse(source.outcome).readyAt;
    if (turn < 2) {
      await page.clock.setSystemTime(new Date(renew));
      await wait(({ cell, block }) => window.__mythwroughtTest.block(...cell) === block, fiber);
    }
  }
  report.stage = 'craft Clay Blank, Cordage, Wooden Peg and the original Field Vial';
  await menu();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  const blank = ['Clay Blank', 'artifice:recipe:clay-blank'];
  const preparation = [blank, ...(coldSampler ? [blank] : []), ['Cordage', 'artifice:recipe:cordage'],
    ['Wooden Peg', 'artifice:recipe:wooden-peg'], ['Field Vial', fieldRecipe]];
  let revision = harvestRevision;
  const blanks = [];
  for (const [name, recipe] of preparation) {
    await inventory.getByRole('button', { name: 'Craft ' + name, exact: true }).tap();
    const record = await receipt(gathering, row => row.request.source === recipe && row.revision === revision + 1);
    revision = record.revision;
    if (recipe === blank[1]) blanks.push(record);
  }
  if (coldSampler) {
    assert.equal(blanks.length, 2);
    assert.ok(blanks.every(record => JSON.parse(record.request.evidence).elapsedTicks === 7));
    assert.notEqual(blanks[0].claim, blanks[1].claim);
    assert.equal(JSON.parse(JSON.parse(await read(gathering)).state).inventory.stock['artifice:material:clay-blank'], 1);
    report.clayBlanks = blanks;
  }
  const craft = await receipt(gathering, row => row.request.source === fieldRecipe);
  assert.deepEqual(JSON.parse(craft.outcome).outputs, [{ itemId: vial, quantity: 1 }]);
  assert.equal(JSON.parse(craft.request.evidence).elapsedTicks, 23);
  await equip('Equip');
  await closeHelp();
  return { craft, equip, advanced };
}

const selectSky = async selector => {
  await menu();
  await page.locator(selector).tap();
  await closeHelp();
};

async function verifyDew() {
  const fieldRecipe = 'artifice:recipe:frontier-field-vial';
  const dewBadge = 'veilreach:achievement:filled-at-dawn';
  const dewItem = 'artifice:material:frontier-meadow-dawn-dew';
  const sample = page.getByRole('button', { name: 'Collect dawn dew', exact: true });
  const { craft, equip, advanced } = await craftFieldVial();
  const site = dew.dawn.cells[0];
  await place(site.stance);
  report.stage = 'check that the original meadow refuses an equipped vial outside dawn';
  await selectSky('#skySetDay');
  assert.equal(await sample.isVisible(), false);
  await selectSky('#skySetNight');
  assert.equal(await sample.isVisible(), false);
  await page.clock.fastForward(Math.floor(SKY_DAY_MS * 5 / 24));
  await sample.waitFor({ state: 'visible' });
  await menu();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await equip('Unequip');
  await closeHelp();
  assert.equal(await sample.isVisible(), false);
  await menu();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await equip('Equip');
  await closeHelp();

  report.stage = 'collect one native meadow sample and authenticate Filled at Dawn';
  await sample.tap();
  const recovered = await receipt(gathering, row => row.request.source === 'harvest:foraging:meadow-dawn-dew');
  const weather = JSON.parse(recovered.request.evidence), found = JSON.parse(recovered.outcome);
  assert.deepEqual(weather.cell, site.cell);
  assert.ok(weather.phaseMs >= SKY_DAY_MS * 4 / 24 && weather.phaseMs < SKY_DAY_MS * 8 / 24);
  assert.equal(weather.sourceVersion, dew.original);
  assert.deepEqual([found.itemId, found.quantity], [dewItem, 1]);
  await sample.waitFor({ state: 'hidden' });
  const awarded = await receipt(achievements, row => row.claim === dewBadge);
  assert.deepEqual(JSON.parse(awarded.outcome).resources, [
    { resourceId: fieldRecipe, revision: craft.revision, claim: craft.claim },
    { resourceId: 'veilreach:resource:meadow-dawn-dew', revision: recovered.revision, claim: recovered.claim },
  ]);
  const saves = await Promise.all([read(gathering), read(achievements)]);
  report.stage = 'reopen the grounded dawn sample, vial and Adventure award offline';
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  await page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
  await page.getByRole('heading', { name: 'Filled at Dawn', exact: true }).waitFor();
  assert.deepEqual(await Promise.all([read(gathering), read(achievements)]), saves);
  assert.deepEqual(await page.evaluate(key => localStorage.getItem(key), slot.key), slot.save);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, craft, recovered, awarded, noonRefused: true, midnightRefused: true,
    unequippedRefused: true, duplicateRefused: true, weather, digest: saves.map(raw => createHash('sha256').update(raw).digest('hex')),
    exactOfflineRecovery: true });
}

async function verifyAtmosphere() {
  if (coldSampler || winterPouch) {
    report.stage = 'complete the original Cloudwell Wallrunner encounter';
    await selectSky('#skySetDay');
    await place([575.5, 152, 521.5]);
    const id = 'frontier-frostcrown-wallrunner';
    await witnessRetreat({ page, wait, report, id });
    await collectPadScale({ page, wait, report, id, records: read,
      waitReceipt: (generation, claim) => receipt(generation, row => row.claim === claim) });
    harvestRevision = report.padScale.receipt.revision;
  }
  const { craft, equip, advanced } = await craftFieldVial();
  const recovered = [];
  const currentSamples = coldSampler || winterPouch ? samples.filter(({ id }) => id === 'veilreach:resource:rime-needle-cluster') : samples;
  if (coldSampler || winterPouch) assert.equal(currentSamples.length, 1);
  for (const row of currentSamples) {
    const binding = frontierAtmosphereBindings.find(({ resourceId }) => resourceId === row.id);
    const site = row.cells[0], [opens, closes] = row.hours, isDew = binding.slug === 'meadow-dawn-dew';
    const label = isDew ? 'Collect dawn dew' : 'Collect ' + binding.item.name;
    const sample = page.getByRole('button', { name: label, exact: true });
    report.stage = 'verify original hours and owned vial for ' + row.name;
    await place(site.stance);
    await selectSky('#skySetNight');
    assert.equal(await sample.isVisible(), false);
    await page.clock.fastForward(row.phaseMs);
    await sample.waitFor({ state: 'visible' });
    await menu();
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    await equip('Unequip');
    await closeHelp();
    assert.equal(await sample.isVisible(), false);
    await menu();
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    await equip('Equip');
    await closeHelp();
    report.stage = 'collect ' + row.name + ' from original ground';
    await sample.tap();
    const recovery = await receipt(gathering, record => record.request.source === binding.source);
    const proof = JSON.parse(recovery.request.evidence), found = JSON.parse(recovery.outcome);
    assert.deepEqual(proof.cell, site.cell);
    assert.equal(proof.sourceVersion, row.sourceVersion);
    assert.ok(proof.phaseMs >= SKY_DAY_MS * opens / 24 && proof.phaseMs < SKY_DAY_MS * closes / 24);
    assert.deepEqual([found.itemId, found.quantity], [binding.item.id, 1]);
    await sample.waitFor({ state: 'hidden' });
    await menu();
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
    await page.locator('#frontierInventory').getByText('1 × ' + binding.item.name, { exact: true }).waitFor();
    await closeHelp();
    recovered.push({ source: row.id, receipt: recovery, wrongHourRefused: true, unequippedRefused: true, duplicateRefused: true });
  }
  if (coldSampler) report.coldSampler = await handcraftColdSampler(advanced);
  if (winterPouch) {
    harvestRevision = recovered[0].receipt.revision;
    report.winterPouch = { vial: craft, originalRime: recovered[0], materials: [] };
    await handcraftWinterPouch(advanced, report.winterPouch);
    if (groupWinterReferences)
      await collectWinterReference(advanced, currentSamples[0], report.winterPouch);
  }
  const generations = [gathering];
  if (currentSamples.some(({ id }) => id === 'veilreach:resource:meadow-dawn-dew')) {
    await receipt(achievements, row => row.claim === 'veilreach:achievement:filled-at-dawn');
    generations.push(achievements);
  }
  const exact = await Promise.all(generations.map(read));
  report.stage = 'recover every original atmospheric receipt offline';
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  if (winterPouch) await verifyWinterPouchCold(advanced, report.winterPouch);
  if (generations.includes(achievements)) {
    await page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
    await page.getByRole('heading', { name: 'Filled at Dawn', exact: true }).waitFor();
  }
  assert.deepEqual(await Promise.all(generations.map(read)), exact);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), slot.key), slot.save);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, layout, craft, recovered, exactOfflineRecovery: true,
    digest: exact.map(raw => createHash('sha256').update(raw).digest('hex')) });
}

async function aimAtReachedWinterMaterial({ cell, stance, aim }) {
  await page.evaluate(([x, y, z]) => {
    const game = window.__mythwroughtTest, player = game.m5ObservedPose();
    game.setOrientation(Math.atan2(x - player.x, z - player.z),
      Math.atan2(y - player.feet - 1.55, Math.hypot(x - player.x, z - player.z)));
  }, aim);
  await wait(({ cell, stance: [x, feet, z] }) => {
    const game = window.__mythwroughtTest, player = game.m5ObservedPose();
    return player.onGround && !player.creative && game.flightInfo().resident &&
      Math.abs(player.feet - feet) < .045 && Math.hypot(player.x - x, player.z - z) < .14 &&
      document.querySelector('#scene').dataset.targetBlock === cell.join(',');
  }, { cell, stance }, 35000);
}

async function collectWinterMaterials(witnesses, routes, sink) {
  for (const [index, witness] of witnesses.entries()) {
    const route = routes[index - 1];
    const steps = [];
    if (route?.track) {
      assert.ok(route.forward.ok && route.reverse.ok);
      assert.deepEqual(center(route.track[0]), witnesses[index - 1].stance);
      assert.deepEqual(center(route.track.at(-1)), witness.stance);
      for (const cell of route.track.slice(1)) {
        const target = center(cell);
        steps.push({ target, actual: await walkStockStop(page, target) });
      }
    }
    if (!route?.track) await place(witness.stance);
    const harvested = await gather(witness, false);
    const result = JSON.parse(harvested.outcome);
    assert.equal(result.itemId, witness.plant ? 'artifice:material:frontier-' + witness.plant : 'artifice:material:plant-fiber');
    assert.equal(result.quantity, 1);
    assert.equal(harvested.request.source, 'harvest:foraging:' + (witness.plant ?? 'gleamstep-rush'));
    assert.equal(await block(witness.cell), 0);
    sink.push({ cell: witness.cell, steps, stagedStance: route?.track ? null : witness.stance, harvested });
  }
}

async function handcraftWinterPouch(advanced, proof) {
  const inventory = page.locator('#frontierInventory'), fiberMat = privateHandcraftRecipe('artifice:recipe:fiber-mat');
  const steps = [['Fiber Mat', fiberMat, 12], [frontierSleetLining.name, frontierSleetLiningRecipe, 26],
    [frontierWinterHandlingPouch.name, frontierWinterHandlingPouchRecipe, 29]];
  const buttonFor = label => inventory.getByRole('button', { name: 'Craft ' + label, exact: true });
  report.stage = 'refuse the original Winter Handling Pouch before gathering its Sleet Lining materials';
  await openFrontierInventory(advanced);
  assert.ok(await buttonFor(frontierSleetLining.name).isDisabled());
  assert.ok(await buttonFor(frontierWinterHandlingPouch.name).isDisabled());
  await closeHelp();

  report.stage = 'walk and gather the original Frostcrown rooted ingredients';
  await collectWinterMaterials(winterRoute.plants, winterRoute.plantRoutes, proof.materials);
  report.stage = 'walk and gather the four original independent rushes';
  await collectWinterMaterials(winterRoute.fiber, winterRoute.fiberRoutes, proof.materials);
  assert.equal(new Set(proof.materials.map(row => row.harvested.claim)).size, 7);
  const terrain = await halflightTerrain();
  assert.ok(terrain, 'Original Cloudwell terrain slot after seven stock gatherings');
  proof.terrainSha256 = createHash('sha256').update(terrain).digest('hex');
  proof.crafts = [];

  await openFrontierInventory(advanced);
  for (const [label, recipe, duration] of steps) {
    report.stage = 'stock craft the original ' + label;
    const before = JSON.parse(await read(gathering)), expected = { ...stock(before) };
    const button = buttonFor(label);
    assert.equal(recipe.durationTicks, duration);
    assert.ok(await button.isEnabled());
    await button.tap();
    const craft = await receipt(gathering, row => row.request.source === recipe.id && row.revision === before.revision + 1);
    assert.equal(JSON.parse(craft.request.evidence).elapsedTicks, duration);
    const { ingredients, outputs } = JSON.parse(craft.outcome);
    assert.deepEqual(ingredients, recipe.ingredients);
    assert.deepEqual(outputs, recipe.outputs);
    for (const { itemId, quantity } of ingredients) {
      assert.ok(expected[itemId] >= quantity);
      expected[itemId] -= quantity;
      if (expected[itemId] === 0) delete expected[itemId];
    }
    const [{ itemId, quantity }] = outputs;
    expected[itemId] = (expected[itemId] ?? 0) + quantity;
    const after = JSON.parse(await read(gathering));
    assert.deepEqual(after.receipts, [...before.receipts, craft]);
    assert.deepEqual(stock(after), expected);
    await inventory.getByText(expected[itemId] + ' \u00d7 ' + label, { exact: true }).waitFor();
    assert.ok(await button.isDisabled());
    proof.crafts.push(craft);
  }
  await closeHelp();
  assert.equal(await halflightTerrain(), terrain);
  proof.exactTerrainDuringCraft = true;
}

async function verifyWinterPouchCold(advanced, proof) {
  const inventory = page.locator('#frontierInventory');
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), exactStage.release);
  assert.equal(createHash('sha256').update(await halflightTerrain()).digest('hex'), proof.terrainSha256);
  for (const { cell } of proof.materials) assert.equal(await block(cell), 0);
  await openFrontierInventory(advanced);
  await inventory.getByText('1 \u00d7 ' + frontierWinterHandlingPouch.name, { exact: true }).waitFor();
  assert.ok(await inventory.getByRole('button', { name: 'Craft ' + frontierWinterHandlingPouch.name, exact: true }).isDisabled());
  if (groupWinterReferences) await verifyWinterReferenceGrouping();
  await closeHelp();
  proof.cold = { exactTerrain: true, consumedOriginalCells: true, originalPouchVisible: true, repeatRefused: true,
    ...(groupWinterReferences && { originalReferenceGrouped: true }) };
}

async function verifyWinterReferenceGrouping() {
  const inventory = page.locator('#frontierInventory');
  const reference = '1 \u00d7 Rime Needle Cluster';
  const group = inventory.getByRole('region', { name: 'Winter Handling Pouch', exact: true });
  await group.getByText(reference, { exact: true }).waitFor();
  assert.equal(await inventory.getByText(reference, { exact: true }).count(), 1);
}

async function collectWinterReference(advanced, row, proof) {
  const site = row.cells[1];
  const binding = frontierAtmosphereBindings.find(({ resourceId }) => resourceId === row.id);
  const before = JSON.parse(await read(gathering));
  assert.equal(stock(before)[binding.item.id], undefined);
  assert.notDeepEqual(site.cell, JSON.parse(proof.originalRime.receipt.request.evidence).cell);
  report.stage = 'collect the second original reference for the Winter Handling Pouch';
  await place(site.stance);
  await selectSky('#skySetNight');
  await page.clock.fastForward(row.phaseMs);
  const sample = page.getByRole('button', { name: 'Collect ' + binding.item.name, exact: true });
  await sample.tap();
  const recovered = await receipt(gathering, record =>
    record.request.source === binding.source && record.revision === before.revision + 1);
  const observation = JSON.parse(recovered.request.evidence);
  assert.deepEqual([observation.cell, observation.sourceVersion], [site.cell, row.sourceVersion]);
  assert.ok(observation.phaseMs >= SKY_DAY_MS * row.hours[0] / 24 && observation.phaseMs < SKY_DAY_MS * row.hours[1] / 24);
  const afterBytes = await read(gathering);
  const after = JSON.parse(afterBytes);
  assert.deepEqual(after.receipts, [...before.receipts, recovered]);
  assert.deepEqual(stock(after), { ...stock(before), [binding.item.id]: 1 });
  await openFrontierInventory(advanced);
  await verifyWinterReferenceGrouping();
  await closeHelp();
  assert.equal(await read(gathering), afterBytes);
  assert.equal(createHash('sha256').update(await halflightTerrain()).digest('hex'), proof.terrainSha256);
  proof.grouping = { originalReference: recovered, itemQuantity: 1, stockUnchangedByGrouping: true };
}

async function handcraftColdSampler(advanced) {
  report.stage = 'handcraft the original Cold Sampler from the three collected ingredients';
  const recipe = 'artifice:recipe:frontier-cold-sampler', itemId = 'artifice:tool:frontier-cold-sampler';
  const ingredients = ['artifice:material:clay-blank', 'artifice:material:frontier-wallrunner-pad-scale',
    'artifice:material:frontier-rime-needle-cluster'];
  const saved = JSON.parse(await read(gathering)), before = JSON.parse(saved.state).inventory.stock;
  assert.ok(ingredients.every(id => before[id] === 1));
  assert.equal(before[itemId], undefined);
  await menu();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  const inventory = page.locator('#frontierInventory');
  const button = inventory.getByRole('button', { name: 'Craft Cold Sampler', exact: true });
  assert.equal(await button.isEnabled(), true);
  await button.tap();
  const crafted = await receipt(gathering, row => row.request.source === recipe);
  assert.equal(crafted.revision, saved.revision + 1);
  assert.equal(JSON.parse(crafted.request.evidence).elapsedTicks, 29);
  assert.deepEqual(JSON.parse(crafted.outcome).outputs, [{ itemId, quantity: 1 }]);
  await inventory.getByText('1 × Cold Sampler', { exact: true }).waitFor();
  assert.equal(await button.isDisabled(), true);
  const exact = await read(gathering), after = JSON.parse(JSON.parse(exact).state).inventory.stock;
  const expected = { ...before, [itemId]: 1 };
  for (const id of ingredients) delete expected[id];
  assert.deepEqual(after, expected);
  await closeHelp();
  assert.equal(await read(gathering), exact);
  return { crafted, debits: ingredients.map(itemId => ({ itemId, quantity: 1 })), duplicateRefused: true };
}

async function verifyLightDustMarker() {
  const vial = await craftFieldVial();
  harvestRevision = vial.craft.revision;
  // Use two different original lichen patches and the original flint exposure.
  for (const witness of [shards[0], ...markPlan.lichen.slice(0, 2)]) await gather(witness);
  const dust = samples.find(({ id }) => id === 'veilreach:resource:cliff-light-dust');
  await place(dust.cells[0].stance);
  await selectSky('#skySetNight');
  await page.clock.fastForward(dust.phaseMs);
  await page.getByRole('button', { name: 'Collect Cliff Light Dust', exact: true }).tap();
  const sample = await receipt(gathering, row => row.request.source === 'harvest:foraging:cliff-light-dust');
  const site = markPlan.surveyPoints[0];
  await place(site.stance);
  const inventory = page.locator('#frontierInventory'), advanced = page.locator('#advancedMenu');
  const openInventory = async () => {
    await menu();
    if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  };
  report.stage = 'craft the original marker from live survey materials';
  await openInventory();
  await inventory.getByText('1 × Cliff Light Dust', { exact: true }).waitFor();
  for (const [name, id] of [
    ['Stone Grit','artifice:recipe:stone-grit'], ['Lichen Mordant','artifice:recipe:frontier-lichen-dye'],
    [lightDustMarker.name,lightDustMarkerRecipe.id],
  ]) {
    report.stage = 'craft ' + name + ' from the exact live ingredients';
    await inventory.getByRole('button', { name: 'Craft ' + name, exact: true }).tap();
    await inventory.getByText('Crafted ' + name + '.', { exact: true }).waitFor();
    await receipt(gathering, row => row.request.source === id);
  }
  const craft = await receipt(gathering, row => row.request.source === lightDustMarkerRecipe.id);
  const { ingredients, outputs } = JSON.parse(craft.outcome);
  assert.deepEqual(ingredients, lightDustMarkerRecipe.ingredients);
  assert.deepEqual(outputs, [{ itemId: lightDustMarker.id, quantity: 1 }]);
  await closeHelp();
  const tool = page.getByRole('button', { name: 'Mark survey point', exact: true });
  await place(site.stance);
  assert.equal(await tool.isVisible(), false);
  await openInventory();
  await inventory.getByRole('button', { name: 'Equip Light Dust Marker', exact: true }).tap();
  await closeHelp();
  await place(dust.cells[0].stance);
  assert.equal(await tool.isVisible(), false);
  await place(site.stance);
  const terrainKey = V8_STORAGE_PREFIX + worldSlotKey(seed), navKey = V8_STORAGE_PREFIX + 'mythwrought-navigation00-v1-' + seed;
  const local = key => page.evaluate(key => localStorage.getItem(key), key);
  const terrain = await local(terrainKey), inventoryBytes = await read(gathering);
  report.stage = 'mark the original survey point in the stock exploration map';
  await tool.tap();
  await page.getByRole('button', { name: 'Remove survey mark', exact: true }).waitFor();
  const nav = await local(navKey);
  const { id, label } = site.mark;
  assert.deepEqual(JSON.parse(nav).pins, [site.mark]);
  assert.equal(await local(terrainKey), terrain);

  report.stage = 'recover and remove the same mark offline';
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  assert.equal(await local(navKey), nav);
  assert.equal(await read(gathering), inventoryBytes);
  await page.locator('#miniMapButton').tap();
  const markers = page.locator('#navMarkerList');
  assert.equal(await markers.locator('option[value="' + id + '"]').textContent(), label);
  await markers.selectOption(id);
  await page.locator('#navMarkerRemove').tap();
  assert.deepEqual(JSON.parse(await local(navKey)).pins, []);
  assert.equal(await local(terrainKey), terrain);
  await page.locator('#closeExploration').tap();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  assert.deepEqual(JSON.parse(await local(navKey)).pins, []);
  assert.equal(await read(gathering), inventoryBytes);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), slot.key), slot.save);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, craft, vial: vial.craft, sample, mark: site.mark,
    unequippedRefused: true, outsideSurveyRefused: true, exactOfflineRecovery: true, stockRemoval: true,
    terrainBytesExact: true, digest: createHash('sha256').update(inventoryBytes).digest('hex') });
}

page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
try {
  await page.addInitScript(({ selection, key, save }) => {
    if (localStorage.getItem(selection) === null) {
      localStorage.setItem(selection, '179');
      localStorage.setItem(key, save);
    }
  }, { ...slot, selection: SELECTED_SEED_KEY });
  report.stage = 'start the original Frontier on a fresh stock seed';
  const profile = generator === WINDFOLD_FRAME_GENERATOR ? 'frontier-material=windfold-frame' :
    layout ? 'frontier-botany=' + layout : 'frontier-structure=' + ancient.id;
  await page.goto(new URL('?alpha-preview&' + profile, origin).toString(),
    { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  if (exactStage) assert.equal(report.build, exactStage.release);
  if (markPlan) await verifyLightDustMarker();
  else if (samples) await verifyAtmosphere();
  else if (dew) await verifyDew();
  else await verifyFrame();
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(() => ({ status: document.querySelector('#status')?.textContent,
    notice: document.querySelector('#notice')?.textContent, pose: window.__mythwroughtTest?.m5ObservedPose(),
    heightTarget: window.__mythwroughtTest?.heightTarget?.(), residency: window.__mythwroughtTest?.flightInfo()?.resident,
    targetBlock: document.querySelector('#scene')?.dataset.targetBlock, pendingChunks: document.querySelector('#scene')?.dataset.pendingChunks,
    nonblockTarget: document.querySelector('#scene')?.dataset.nonblockTarget })).catch(() => null);
  throw error;
} finally {
  try {
    await writeFile(process.env.FRONTIER_FRAME_REPORT, JSON.stringify(report, null, 2) + '\n', exactStage ? { flag: 'wx' } : {});
  } finally {
    await browser.close();
  }
}
