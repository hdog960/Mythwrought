import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { WINDFOLD_FRAME_GENERATOR } from '../src/veilreach-expansion/frontier-structure-catalog.mjs';
import { frontierAtmosphereBindings, lightDustMarker, lightDustMarkerRecipe } from '../src/veilreach-expansion/frontier-field-vial.mjs';
import { SKY_DAY_MS } from '../src/world-clock.mjs';
import { collectPadScale, witnessRetreat } from './frontier-wallrunner-stock.mjs';

const coldSampler = process.argv.includes('--cloudwell-cold-sampler');
const native = JSON.parse(await readFile(process.env.FRONTIER_FRAME_PLAN, 'utf8'));
const { twig, shards, fiber } = JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v664-bound-wedge-quartz-native-course.json', import.meta.url), 'utf8'));
const { seed, ancient } = native;
const halflightSlatPath = process.env.HALFLIGHT_SLAT_PLAN;
const halflightSlat = halflightSlatPath ? JSON.parse(await readFile(halflightSlatPath, 'utf8')) : null;
const dew = process.env.FRONTIER_DEW_PLAN ? JSON.parse(await readFile(process.env.FRONTIER_DEW_PLAN, 'utf8')) : null;
const layout = process.env.FRONTIER_ATMOSPHERE_LAYOUT;
const atmosphericPlan = layout ? JSON.parse(await readFile(process.env.FRONTIER_ATMOSPHERE_PLAN, 'utf8')) : null;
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
const slot = { key: worldSlotKey(179), save: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const context = await browser.newContext({ viewport: { width: 932, height: 430 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
await page.clock.install({ time: new Date('2026-12-12T18:00:00Z') });
const report = { seed, generator, ancientCell: ancient.target, errors: [] };
const gathering = 'frontier-survival-v1', achievements = 'adventure:frontier-achievements';
const award = 'veilreach:achievement:from-the-original-frame';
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
async function gather(witness) {
  report.stage = 'gather original cell ' + witness.cell.join(',');
  await position(witness);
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
  const generations = hasAward ? [gathering, achievements] : [gathering];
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
  if (coldSampler) {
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
  const currentSamples = coldSampler ? samples.filter(({ id }) => id === 'veilreach:resource:rime-needle-cluster') : samples;
  if (coldSampler) assert.equal(currentSamples.length, 1);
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
  await page.goto((process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4327/') + '?alpha-preview&' + profile,
    { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  if (markPlan) await verifyLightDustMarker();
  else if (samples) await verifyAtmosphere();
  else if (dew) await verifyDew();
  else await verifyFrame();
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(() => ({ status: document.querySelector('#status')?.textContent,
    notice: document.querySelector('#notice')?.textContent, pose: window.__mythwroughtTest?.m5ObservedPose() })).catch(() => null);
  throw error;
} finally {
  await writeFile(process.env.FRONTIER_FRAME_REPORT, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
