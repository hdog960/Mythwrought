import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { frontierEncounterGeneration } from '../src/age-of-integration/frontier-encounter-settlement.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { frontierEncounters } from '../src/veilreach-expansion/frontier-encounters.mjs';
import { frontierProgressAchievements } from '../src/veilreach-expansion/frontier-progress-achievements.mjs';

const surveys = JSON.parse(await readFile(process.env.FRONTIER_ARENA_PLAN, 'utf8'));
const layout = process.env.FRONTIER_ARENA_LAYOUT;
const plan = surveys.find(row => row.layout === layout)?.candidates.find(row =>
  row.encounters?.every(encounter => encounter.actorClear && encounter.activation && encounter.dodge));
assert.ok(plan, 'A native pair of original arenas must pass the physical survey');
const { seed, generator, encounters } = plan;
const award = frontierProgressAchievements.find(row => row.requires.length === 2 &&
  row.requires.every(({ kind, source }) => kind === 'frontier-encounter-defeated' && encounters.some(({ id }) => id === source)));
const achievements = 'adventure:frontier-achievements';
const prior = { key: worldSlotKey(179), save: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const context = await browser.newContext({ viewport: { width: 932, height: 430 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const report = { seed, generator, layout, fought: [], errors: [] };
const wait = (predicate, arg, timeout = 85000) => page.waitForFunction(predicate, arg, { timeout, polling: 80 });
const ready = () => wait(expected => window.__mythwroughtTest?.fourBiomeProfile()?.generator === expected &&
  document.querySelector('#scene')?.dataset.mobWriter === 'active', generator);
const relic = page.getByRole('button', { name: 'Recover Frontier relic', exact: true });
const title = id => id.split(':').at(-1).split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');

const records = generation => page.evaluate(({ database, store, key }) => new Promise((resolve, reject) => {
  const open = indexedDB.open(database);
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    if (!db.objectStoreNames.contains(store)) { db.close(); resolve(null); return; }
    const transaction = db.transaction(store), get = transaction.objectStore(store).get(key);
    transaction.oncomplete = () => { db.close(); resolve(get.result ?? null); };
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  };
}), { database: V8_STORAGE_PREFIX + GAMEPLAY_DB, store: GAMEPLAY_STORE,
  key: JSON.stringify(['world:' + seed, generator, generation]) });

async function waitReceipt(generation, claim) {
  const until = Date.now() + 35000;
  do {
    const found = JSON.parse(await records(generation))?.receipts.find(row => row.claim === claim);
    if (found) return found;
    await page.waitForTimeout(120);
  } while (Date.now() < until);
  assert.fail('Missing canonical encounter record for ' + claim);
}

async function position(at) {
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z),
    { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), at);
  await wait(([x, y, z]) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    return pose.onGround && !pose.creative && game.flightInfo().resident &&
      Math.hypot(pose.x - x, pose.feet - y, pose.z - z) < .06;
  }, at);
}

async function walkTo([x, feet, z]) {
  await page.evaluate(({ x, z }) => {
    const game = window.__mythwroughtTest, at = game.m5ObservedPose();
    game.setOrientation(Math.atan2(x - at.x, z - at.z), 0);
  }, { x, z });
  await page.keyboard.down('w');
  try {
    const observed = await page.waitForFunction(({ x, z, feet }) => {
      const at = window.__mythwroughtTest.m5ObservedPose();
      return at.onGround && Math.hypot(at.x - x, at.z - z) < .10 && Math.abs(at.feet - feet) < .045 ? at : null;
    }, { x, z, feet }, { timeout: 6500, polling: 'raf' });
    return observed.jsonValue();
  } finally { await page.keyboard.up('w'); }
}

const encounterStatus = () => page.evaluate(() => window.__mythwroughtTest.frontierArenaStatus());

async function fight(arena) {
  const { id, entry, dodge, moves, origin } = arena;
  const proposal = frontierEncounters.find(row => row.id === id);
  report.stage = 'see the original model and warning for ' + id;
  await position(entry);
  await relic.waitFor({ state: 'hidden' });
  const warning = await wait(({ id, first }) => {
    const game = window.__mythwroughtTest, live = game.frontierArenaStatus();
    if (live?.encounter !== id || live.mode !== 'warning' || live.ability !== first.id || live.cells < 1) return null;
    const mesh = game.mobAcceptanceSnapshot(live.id);
    return mesh.tracked && mesh.drawn && mesh.glError === 0 && !mesh.contextLost ? live : null;
  }, { id, first: moves[0] }).then(handle => handle.jsonValue());
  assert.ok(warning.cells <= moves[0].hazard);
  const walk = await walkTo(dodge.stance);
  const strike = await wait(id => {
    const row = window.__mythwroughtTest.frontierArenaStatus();
    return row?.encounter === id && row.lastStrike?.cells && row.mode === 'recovering' ? row.lastStrike : null;
  }, id, 7000).then(handle => handle.jsonValue());
  assert.equal(strike.ability, warning.ability);
  assert.ok(strike.cells <= warning.cells);
  assert.equal(strike.hit, false);
  await walkTo(entry);

  report.stage = 'defeat and recover the original relic for ' + id;
  const aimed = [origin[0], origin[1] + proposal.body.height * .58, origin[2]];
  const attacks = [];
  for (let index = 0; index < Math.ceil(warning.health / 8) + 4; index++) {
    await page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(...point), aimed);
    const before = await encounterStatus();
    if (before?.state === 'downed') break;
    assert.ok(before?.health > 0, 'The stock player should still be inside the original arena');
    await page.locator('#dig').tap();
    const after = await wait(({ id, health }) => {
      const current = window.__mythwroughtTest.frontierArenaStatus();
      return current?.encounter === id && current.health < health ? current : null;
    }, { id, health: before.health }, 5000).then(handle => handle.jsonValue());
    attacks.push(after.health);
  }
  assert.equal((await encounterStatus())?.state, 'downed');
  await relic.tap();
  const receipt = await waitReceipt(frontierEncounterGeneration, id);
  assert.deepEqual(JSON.parse(receipt.outcome), { encounter: id, actorId: warning.id, point: arena.activation.point,
    artifact: arena.artifact, sourceVersion: plan.source });
  await relic.waitFor({ state: 'hidden' });
  return { id, warning, walk, strike, attacks, receipt };
}

async function reloadOffline() {
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  await ready();
}

async function verifyRelicAndNoRespawn(arena) {
  await position(arena.entry);
  await page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
  await page.getByRole('heading', { name: title(arena.artifact), exact: true }).waitFor();
  await page.getByRole('button', { name: 'Close', exact: true }).tap();
  assert.equal(await encounterStatus(), null);
}

page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
try {
  await page.addInitScript(({ selection, key, save }) => {
    if (localStorage.getItem(selection) !== null) return;
    localStorage.setItem(selection, '179');
    localStorage.setItem(key, save);
  }, { ...prior, selection: SELECTED_SEED_KEY });
  report.stage = 'start the installed original ' + layout + ' arena profile';
  await page.goto((process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4330/') + '?alpha-preview&frontier-encounter=' + layout,
    { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await ready();
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  report.fought.push(await fight(encounters[0]));
  const first = await records(frontierEncounterGeneration);
  assert.equal(JSON.parse(first).receipts.length, 1);
  if (encounters.length > 1) {
    report.stage = 'reopen the first original relic before continuing offline';
    await reloadOffline();
    assert.equal(await records(frontierEncounterGeneration), first);
    await verifyRelicAndNoRespawn(encounters[0]);
    for (const encounter of encounters.slice(1)) report.fought.push(await fight(encounter));
  }
  const won = award ? await waitReceipt(achievements, award.id) : null;
  if (won) assert.deepEqual(JSON.parse(won.outcome).encounters.map(({ source }) => source), award.requires.map(({ source }) => source));
  const scopes = award ? [frontierEncounterGeneration, achievements] : [frontierEncounterGeneration];
  const saved = await Promise.all(scopes.map(records));
  report.stage = 'reopen the complete original relic register offline';
  await reloadOffline();
  await verifyRelicAndNoRespawn(encounters.at(-1));
  await page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
  if (award) await page.getByRole('heading', { name: award.name, exact: true }).waitFor();
  for (const { artifact } of encounters) await page.getByRole('heading', { name: title(artifact), exact: true }).waitFor();
  assert.deepEqual(await Promise.all(scopes.map(records)), saved);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), prior.key), prior.save);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, noRespawn: true, award: won, exactOfflineRecovery: true,
    digest: saved.map(raw => createHash('sha256').update(raw).digest('hex')) });
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(() => ({ notice: document.querySelector('#notice')?.textContent,
    status: document.querySelector('#status')?.textContent, pose: window.__mythwroughtTest?.m5ObservedPose(),
    arena: window.__mythwroughtTest?.frontierArenaStatus(), writer: document.querySelector('#scene')?.dataset.mobWriter,
  })).catch(() => null);
  throw error;
} finally {
  await writeFile(process.env.FRONTIER_ARENA_REPORT, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
