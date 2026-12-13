import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { DUNGEON_DEFEAT_SOURCE } from '../src/age-of-integration/dungeon-defeat-settlement.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { pack2StorageKey } from '../src/pack2-world.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';

const { VEILREACH_ORIGIN: origin, KEEPER_NATIVE_COURSE: coursePath, KEEPER_REPORT: output } = process.env;
assert.ok(origin && coursePath && output);
assert.ok(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const { seed, generator, identity, original, inbound, passes, preparedSource, encounter, reward, rewardRoute } =
  JSON.parse(await readFile(coursePath, 'utf8'));
assert.deepEqual([seed, generator, original.graph, reward.sourceRef, reward.roomId],
  [27051, 'mythwrought-world-ascension-v47', 'fd1:45e73d4cd889a3fc', 'fd:miniboss:vault-keeper', 'r0.7']);
assert.ok([inbound, ...passes, rewardRoute].every(section => section.forward.ok && section.reverse.ok));
const dirk = 'artifice:equipment:flint-dirk';
const actorId = [original.id, original.graph, encounter.members[0].id].join('/');
const receiptKey = JSON.stringify(['world:' + seed, generator, identity.sourceVersion]);
const legacyKey = worldSlotKey(179);
const legacy = JSON.stringify({ schema:1, seed:179, edits:[[42,64,-42,3]] });
const worldKeys = [worldSlotKey(seed), pack2StorageKey(seed)].map(key => V8_STORAGE_PREFIX + key);
const report = { seed, generator, original, browser:null, errors:[], stage:'install', route:[], strikes:[] };
async function saveReport() {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
}
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH });
report.browser = browser.version();
const context = await browser.newContext({ viewport:{ width:932, height:430 }, isMobile:true, hasTouch:true });
const page = await context.newPage();
page.on('pageerror', error => report.errors.push(String(error)));
page.on('console', value => { if (value.type() === 'error' && !value.text().includes('net::ERR_INTERNET_DISCONNECTED')) report.errors.push(value.text()); });
page.on('dialog', async dialog => {
  report.worldDialog = dialog.message();
  await dialog.accept();
});
const wait = (fn, arg, timeout = 45000) => page.waitForFunction(fn, arg, { polling:85, timeout });
const ready = () => wait(({seed,generator}) => {
  const game = window.__mythwroughtTest;
  return game?.fourBiomeProfile()?.seed === seed && game.fourBiomeProfile().generator === generator &&
    document.querySelector('#notice').hidden && document.querySelector('#scene').dataset.mobWriter === 'active';
}, {seed,generator}, 150000);
const storage = keys => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), keys);
const readDungeon = () => page.evaluate(({ name,store,key }) => new Promise((resolve,reject) => {
  const open = indexedDB.open(name);
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    if (!db.objectStoreNames.contains(store)) { db.close(); resolve(null); return; }
    const tx = db.transaction(store);
    const query = tx.objectStore(store).get(key);
    tx.oncomplete = () => { db.close(); resolve(query.result ?? null); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  };
}), { name:V8_STORAGE_PREFIX + GAMEPLAY_DB, store:GAMEPLAY_STORE, key:receiptKey });
async function awaitingReceipt(attemptId, source) {
  const until = Date.now() + 30000;
  while (Date.now() < until) {
    const raw = await readDungeon();
    const value = JSON.parse(raw);
    const receipt = value?.receipts.find(entry => entry.request.attemptId === attemptId &&
      (source === undefined || entry.request.source === source));
    if (receipt) return { raw, value, receipt };
    await page.waitForTimeout(120);
  }
  assert.fail('Missing original receipt ' + attemptId);
}
const observation = () => page.evaluate(id => {
  const game = window.__mythwroughtTest;
  return { keeper:game.forgottenDepthsLiveEncounter(id), pose:game.m5ObservedPose(),
    health:game.mobStatus().health, status:document.querySelector('#status').textContent };
}, actorId);
const rewardButton = page.getByRole('button', { name:'Take dungeon reward', exact:true });
async function walkCourse(section) {
  const stops = [];
  for (const target of overlandStops(section.route, [])) stops.push(await walkStockStop(page,target));
  report.route.push({ passage:section.id ?? null, cells:section.route.length, stops });
  await saveReport();
}
async function reachLiveKeeper() {
  const first = await observation();
  const within = value => value.keeper?.actor?.grounded && Math.hypot(
    value.pose.x-value.keeper.actor.position[0], value.pose.z-value.keeper.actor.position[2]) < 2.03;
  if (within(first)) return first;
  assert.ok(first.keeper?.actor && first.health > 0, JSON.stringify(first));
  await page.evaluate(([x,,z]) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    game.setOrientation(Math.atan2(x-pose.x,z-pose.z),0);
  },first.keeper.actor.position);
  await page.keyboard.down('w');
  try {
    await wait(id => {
      const game = window.__mythwroughtTest;
      const keeper = game.forgottenDepthsLiveEncounter(id)?.actor;
      const pose = game.m5ObservedPose();
      if (!keeper?.grounded || !pose.onGround || pose.creative) return false;
      const [x,,z] = keeper.position;
      if (Math.hypot(x-pose.x,z-pose.z) < 2.03) {
        document.dispatchEvent(new KeyboardEvent('keyup',{ key:'w', code:'KeyW', bubbles:true }));
        return true;
      }
      if (game.mobStatus().health <= 0) return true;
      game.setOrientation(Math.atan2(x-pose.x,z-pose.z),0);
      return false;
    },actorId,9000);
  } finally { await page.keyboard.up('w'); }
  const reached = await observation();
  assert.ok(within(reached) && reached.health > 0, JSON.stringify(reached));
  return reached;
}
try {
  await page.addInitScript(({ select,key,raw }) => {
    if (!/^https?:$/.test(location.protocol) || localStorage.getItem(select) !== null) return;
    localStorage.setItem(select,'179');
    localStorage.setItem(key,raw);
  }, { select:SELECTED_SEED_KEY, key:legacyKey, raw:legacy });
  const launch = new URL(origin);
  launch.searchParams.set('alpha-preview','');
  await page.goto(launch.href,{ waitUntil:'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }),true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.release = await page.locator('meta[data-mw-release]').getAttribute('content');
  await context.setOffline(true);
  report.stage = 'create the original ordinary world offline';
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  assert.match(report.worldDialog,new RegExp(`unused seed ${seed}\\?`));
  await saveReport();
  await ready();
  assert.equal(await page.evaluate(() => navigator.onLine),false);
  assert.deepEqual(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource()),original);
  const settings = page.locator('#advancedMenu');
  await page.locator('#menu').tap();
  if (await settings.getAttribute('open') === null) await settings.locator('summary').tap();
  await page.locator('#save').tap();
  await page.locator('#closeHelp').tap();
  const beforeTerrain = await storage(worldKeys);
  assert.deepEqual(await storage([legacyKey]),[legacy]);
  assert.deepEqual(JSON.parse(await readDungeon())?.receipts ?? [],[]);
  report.ordinarySpawn = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  report.stage = 'stand at the prepared original connector and enter on foot';
  await page.evaluate(cell => window.__mythwroughtTest.teleportCave(...cell),preparedSource);
  await wait(([x,feet,z]) => {
    const game=window.__mythwroughtTest, pose=game.m5ObservedPose();
    return pose.onGround && !pose.creative && game.flightInfo().resident &&
      Math.hypot(pose.x-x-.5,pose.feet-feet,pose.z-z-.5) < .09;
  },preparedSource);
  report.preparedConnector = (await observation()).pose;
  await walkCourse(inbound);
  const entrance = await awaitingReceipt('r0.0');
  report.roomReceipts = [entrance.receipt];
  for (const passage of passes) {
    report.stage = 'walk original ' + passage.id + ' to ' + passage.to;
    await walkCourse(passage);
    const { receipt } = await awaitingReceipt(passage.to);
    const { fromRoom,edgeId } = JSON.parse(receipt.outcome);
    assert.deepEqual([fromRoom,edgeId],[passage.from,passage.id]);
    report.roomReceipts.push(receipt);
  }
  report.stage = 'fight the original Vault Keeper in Survival';
  await wait(id => {
    const keeper = window.__mythwroughtTest.forgottenDepthsLiveEncounter(id);
    return keeper?.visible && keeper.actor?.grounded;
  }, actorId,15000);
  report.keeper = await observation();
  const mine = await page.locator('#dig').boundingBox();
  assert.ok(mine && mine.height > 0 && mine.width > 0);
  for (let attempt = 0; attempt < 30; attempt++) {
    const current = await observation();
    if (!current.keeper?.actor || current.keeper.actor.health === 0) break;
    const aimed = await reachLiveKeeper();
    await page.evaluate(id => {
      const game=window.__mythwroughtTest, {position:[x,y,z],height}=game.forgottenDepthsLiveEncounter(id).actor;
      game.aimAtStagedPoint(x,y+height*.58,z);
    },actorId);
    await page.touchscreen.tap(mine.x+mine.width/2,mine.y+mine.height/2);
    const after = await observation();
    const healthAfter = after.keeper?.actor?.health ?? 0;
    report.strikes.push({ aimed, after });
    await saveReport();
    assert.ok(after.health > 0, 'The original Keeper downed the player');
    if (healthAfter >= aimed.keeper.actor.health) await page.waitForTimeout(120);
  }
  const defeated = await awaitingReceipt(encounter.id,DUNGEON_DEFEAT_SOURCE);
  const outcome = JSON.parse(defeated.receipt.outcome);
  assert.deepEqual([outcome.kind,outcome.receipt.actorIds],['dungeon-defeat',[actorId]]);
  assert.ok(report.strikes.some(({aimed,after}) => (after.keeper?.actor?.health ?? 0) < aimed.keeper.actor.health));
  report.defeat = defeated.receipt;
  report.stage = 'walk to the original Flint Dirk award';
  await walkStockStop(page,rewardRoute.route[0].map((value,index) => index === 1 ? value : value+.5));
  await walkCourse(rewardRoute);
  await rewardButton.tap();
  const granted = await awaitingReceipt(reward.id,'artifice:loot:dungeon-site');
  const grant = JSON.parse(granted.receipt.outcome);
  assert.deepEqual([grant.kind,grant.receipt.claimId,grant.receipt.fullKey,grant.awards],
    ['dungeon-reward-taken',reward.claimId,reward.fullKey,[{itemId:dirk,quantity:1}]]);
  await rewardButton.waitFor({state:'hidden'});
  assert.deepEqual(JSON.parse(granted.value.state).inventory.stock,{[dirk]:1});
  report.claim = granted.receipt;
  report.stage = 'equip the one original Flint Dirk';
  await page.locator('#menu').tap();
  if (await settings.getAttribute('open') === null) await settings.locator('summary').tap();
  const equip = page.getByRole('button',{name:'Equip Flint Dirk',exact:true});
  const equipped = page.getByRole('button',{name:'Unequip Flint Dirk',exact:true});
  await equip.tap();
  await equipped.waitFor({state:'visible'});
  const exact = await readDungeon();
  assert.deepEqual([JSON.parse(JSON.parse(exact).state).equipment, JSON.parse(JSON.parse(exact).state).inventory.stock],
    [dirk,{[dirk]:1}]);
  assert.deepEqual(await storage(worldKeys),beforeTerrain);
  report.equipped = { item:dirk, receipts:JSON.parse(exact).receipts };
  report.stage = 'cold recover the terminal Keeper and exact Flint Dirk offline';
  const response = await page.reload({waitUntil:'domcontentloaded'});
  assert.ok(response.fromServiceWorker());
  await ready();
  await wait(({id,encounterId,dirk}) => {
    const game = window.__mythwroughtTest;
    return game.forgottenDepthsEncounterTerminal(id,encounterId) === true &&
      game.forgottenDepthsDiscovery()?.equipment === dirk;
  },{id:actorId,encounterId:encounter.id,dirk});
  assert.equal(await readDungeon(),exact);
  assert.equal(await page.evaluate(() => navigator.onLine),false);
  assert.deepEqual(await storage(worldKeys),beforeTerrain);
  assert.deepEqual(await storage([legacyKey]),[legacy]);
  assert.equal(await page.locator('#scene').evaluate(canvas => canvas.getContext('webgl2').getError()),0);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{ stage:'complete', offline:true, exactTerrainAndPack2:true, exactLegacy:true, terminal:true, pass:true });
} catch (error) {
  report.failure = String(error);
  report.lastObservation = await observation().catch(() => null);
  report.worldAtFailure = await page.evaluate(() => ({
    profile:window.__mythwroughtTest?.fourBiomeProfile(),
    notice:document.querySelector('#notice')?.textContent,
    status:document.querySelector('#status')?.textContent,
    writer:document.querySelector('#scene')?.dataset.mobWriter,
  })).catch(() => null);
  throw error;
} finally {
  await saveReport();
  await browser.close();
}
console.log(JSON.stringify({ seed,generator,pass:report.pass, strikes:report.strikes.length,
  claim:report.claim.claim, revision:report.equipped.receipts.length }));
