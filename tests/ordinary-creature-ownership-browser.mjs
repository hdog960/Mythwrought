import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { mobSaveKey } from '../src/mobs/live-game.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const output = process.env.ALPHA_NATURAL_CREATURE_REPORT;
assert.ok(output, 'Set ALPHA_NATURAL_CREATURE_REPORT');
const seed = 30248;
const generator = 'mythwrought-world-ascension-v48';
const historical = { select: SELECTED_SEED_KEY, key: worldSlotKey(179),
  raw: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
const context = await browser.newContext({ viewport: { width: 820, height: 400 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
const report = { seed, generator, errors: [], stage: 'install' };
const wait = (fn, arg, timeout = 90000) => page.waitForFunction(fn, arg, { timeout, polling: 75 });
const key = V8_STORAGE_PREFIX + mobSaveKey(seed);
const rawRoster = () => page.evaluate(name => localStorage.getItem(name), key);
const roster = async () => JSON.parse(JSON.parse(await rawRoster()).payload);
const menu = () => page.locator('#menu').tap();
const stockActive = () => wait(({ seed, generator }) => {
  const profile = window.__mythwroughtTest?.fourBiomeProfile();
  return profile?.seed === seed && profile.generator === generator &&
    document.querySelector('#scene').dataset.mobWriter === 'active';
}, { seed, generator }, 150000);
const seal = () => page.evaluate(({ key, historical }) =>
  ({ roster: localStorage.getItem(key), old: localStorage.getItem(historical.key) }), { key, historical });
const advanced = async () => {
  const section = page.locator('#advancedMenu');
  if (!(await section.evaluate(node => node.open))) await section.locator(':scope > summary').tap();
};
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());

try {
  await page.addInitScript(({ select, key, raw }) => {
    if (localStorage.getItem(select) === null) {
      localStorage.setItem(select, '179');
      localStorage.setItem(key, raw);
    }
  }, historical);
  await page.goto((process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4331/') + '?alpha-preview');
  await wait(() => Boolean(window.__mythwroughtTest));
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await menu();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await stockActive();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  report.release = await page.locator('meta[data-mw-release]').getAttribute('content');
  report.stage = 'wait for a real ordinary-world grazing animal';
  const target = await (await wait(() => {
    const game = window.__mythwroughtTest;
    const player = game.m5ObservedPose();
    return game.mobRoster().find(mob => ['horse', 'cow'].includes(mob.species) &&
      Math.hypot(player.x-mob.position[0],player.feet-mob.position[1],player.z-mob.position[2]) <= 16);
  }, undefined, 85000)).jsonValue();
  const habitat = await page.evaluate(id => {
    const actor = window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked;
    return actor && { homeChunk:actor.homeChunk, origin:actor.origin };
  }, target.id);
  assert.match(habitat?.homeChunk ?? '', /^-?\d+,-?\d+,-?\d+$/);
  assert.ok(habitat.origin.every(Number.isFinite));
  report.naturalActor = { ...target, ...habitat };
  console.log('Native animal', JSON.stringify(target));
  report.stage = 'approach the same ordinary animal in Survival';
  const positions = await page.evaluate(id => {
    const g = window.__mythwroughtTest;
    const animal = g.mobRoster().find(mob => mob.id === id);
    if (!animal) return null;
    const [px, feet, pz] = animal.position;
    const x = Math.floor(px), y = Math.round(feet), z = Math.floor(pz);
    const clear = (px, pz) => g.block(px,y-1,pz)>0 && g.block(px,y,pz)===0 && g.block(px,y+1,pz)===0;
    for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      if (clear(x+2*dx,z+2*dz) && clear(x+dx,z+dz)) return {
        start:[x+2*dx,y,z+2*dz], end:[x+dx,y,z+dz], direction:Math.atan2(-dx,-dz)
      };
    }
    return null;
  }, target.id);
  assert.ok(positions,'No supported player approach beside the native animal');
  report.approach = positions;
  await page.evaluate(({start,direction}) => {
    document.activeElement?.blur();
    window.__mythwroughtTest.teleportCave(...start);
    window.__mythwroughtTest.setOrientation(direction,0);
  }, positions);
  await wait(([x,y,z]) => {
    const game = window.__mythwroughtTest, player = game.m5ObservedPose();
    return player.onGround && game.flightInfo().resident &&
      Math.hypot(player.x-x-.5,player.feet-y,player.z-z-.5)<.12;
  }, positions.start);
  await page.keyboard.down('w');
  try {
    await wait(([x,y,z]) => {
      const player = window.__mythwroughtTest.m5ObservedPose();
      return player.onGround && !player.creative && Math.abs(player.feet-y)<.07 &&
        Math.hypot(x+.5-player.x,z+.5-player.z)<.30;
    }, positions.end, 7000);
  } finally {
    await page.keyboard.up('w');
  }
  await menu();
  await advanced();
  report.stage = 'tame and order the existing animal with stock controls';
  await page.locator('#mobInteract').tap();
  const tameMessage = await page.locator('#mobInfo').textContent();
  assert.match(tameMessage, /(?:Cow|Horse) tamed/);
  assert.ok((await roster()).tamed.some(([id,owner])=>id===target.id&&owner==='player'));
  await page.locator('#mobStay').tap();
  assert.match(await page.locator('#mobInfo').textContent(), /ordered to stay/);
  assert.ok((await roster()).stayingTames.includes(target.id));
  const before = await seal();
  assert.equal(before.old, historical.raw);
  report.stage = 'reject a failed save without acknowledging the opposite order';
  await page.evaluate(key => {
    let rejectedWrites = 0;
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (this === localStorage && name === key) {
        rejectedWrites++;
        throw new DOMException('Injected verified creature roster failure', 'QuotaExceededError');
      }
      write.call(this, name, value);
    };
    window.creatureRosterRejectedWrites = () => rejectedWrites;
  }, key);
  await page.locator('#mobFollow').tap();
  assert.equal(await page.locator('#mobInfo').textContent(), 'Creature order could not be saved');
  assert.equal(await page.evaluate(() => window.creatureRosterRejectedWrites()), 1);
  assert.deepEqual(await seal(), before);
  report.rejectedOrderRun = true;
  report.stage = 'cold offline reopen the last verified ownership and stay order';
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await stockActive();
  const recovered = await seal();
  assert.deepEqual(recovered, before);
  assert.ok((await roster()).stayingTames.includes(target.id));
  assert.deepEqual(report.errors, []);
  report.pass = true;
  report.originDisconnected = await page.evaluate(() => !navigator.onLine);
  report.sameActorRecovered = true;
  report.historicalPreserved = true;
  report.stage = 'complete';
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    return { pose:game?.m5ObservedPose(),roster:game?.mobRoster(),target:document.querySelector('#mobInfo')?.textContent };
  }).catch(()=>null);
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
