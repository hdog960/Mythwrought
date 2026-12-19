import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { review } from '../assets/civilization/negative1247-v55-eastern-desert-town/review.mjs';
import { easternDesertTownHomes } from '../assets/civilization/negative1247-v55-eastern-desert-town/residents.mjs';
import { guardWorkday } from '../assets/civilization/negative1247-v55-eastern-desert-town/guard-workday.mjs';
import { tavernWorkday } from '../assets/civilization/negative1247-v55-eastern-desert-town/saffroncup-workday.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const origin = process.env.MW_GUARD_ORIGIN;
const reportPath = process.env.MW_GUARD_REPORT;
assert.ok(origin && reportPath);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: 720, height: 360 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
page.setDefaultTimeout(90000);
const report = { scope: review.scope, chromium: browser.version(), errors: [] };
const history = { selection: SELECTED_SEED_KEY, key: worldSlotKey(179), value: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const residents = easternDesertTownHomes.map(({ id }) => id).sort();
const workdayKey = V8_STORAGE_PREFIX + 'mythwrought-civ-' + guardWorkday.residentId + ':saffroncup-street-watch-workday-v1:' + review.scope.seed;
const closeHelp = page.locator('#closeHelp');
const advanced = page.locator('#advancedMenu');
const wait = (fn, arg, timeout = 480000) => page.waitForFunction(fn, arg, { timeout, polling: 200 });
const read = key => page.evaluate(key => localStorage.getItem(key), key);
const menu = async () => { if (!await closeHelp.isVisible()) await page.locator('#menu').tap(); };
async function select(seed) {
  await menu();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
}
async function arrive(point) {
  await menu();
  // Enter above the cobble surface and let normal gravity settle at its fractional height.
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), Math.ceil(y), Math.floor(z),
    { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), point);
  await closeHelp.tap();
  await wait(([x, y, z]) => {
    const p = window.__mythwroughtTest.m5ObservedPose();
    return p.onGround && !p.creative && Math.abs(p.feet - y) < .04 && Math.hypot(p.x - x, p.z - z) < .2;
  }, point);
}
async function ready() {
  await wait(({ seed, generator }) => window.__mythwroughtTest?.fourBiomeProfile()?.generator === generator &&
    window.__mythwroughtTest?.m5ObservedPose()?.seed === seed, review.scope);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: 480000 });
  const ids = await wait(count => {
    const rows = window.__mythwroughtTest.stockEasternDesertTownResidents();
    return rows.length === count ? rows.map(({ id }) => id).sort() : null;
  }, residents.length).then(result => result.jsonValue());
  assert.deepEqual(ids, residents);
}
const readTown = () => page.evaluate(async scope => {
  const [{ readReviewedSettlementReceipts }, { readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
    import('/src/civilization/reviewed-settlement-startup.mjs'), import('/src/civilization/placement-save-repair.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  return { town: await readReviewedSettlementReceipts({ ...scope, indexedDB, verifyCurrent: () => true }),
    save: readVillagePlacementSave(mountainV8Storage(localStorage), scope.seed, { includePack3: false }) };
}, review.scope);
const waitGuard = (intent, restored, observer = null) => wait(({ id, intent, restored, observer }) => {
  if (observer) {
    const player = window.__mythwroughtTest.m5ObservedPose();
    if (!player.onGround || Math.hypot(player.x - observer[0], player.z - observer[2]) >= .2) return null;
  }
  const guard = window.__mythwroughtTest.stockEasternDesertTownResidents().find(row => row.id === id);
  const expectedDuty = guard?.intent === intent || (intent === 'watch-west' &&
    guard?.intent === 'watch-threat' && guard.alert?.post === intent);
  return guard?.actor?.grounded && ['active', 'idle'].includes(guard.actor.state) &&
    expectedDuty && guard.restored === restored ? guard : null;
}, { id: guardWorkday.residentId, intent, restored, observer }, 600000).then(result => result.jsonValue());

page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
try {
  report.stage = 'install the release and commission the original town offline';
  await page.addInitScript(({ selection, key, value }) => {
    if (localStorage.getItem(selection) !== null) return;
    localStorage.setItem(selection, '179');
    localStorage.setItem(key, value);
  }, history);
  await page.goto(origin + '?alpha-preview&frontier-qualification=cloudwell-tube', { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  await select(27206);
  await wait(() => window.__mythwroughtTest?.fourBiomeProfile()?.generator === 'mythwrought-world-ascension-v73' &&
    Boolean(navigator.serviceWorker.controller));
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  assert.ok((await page.goto(origin + '?alpha-preview&civ-qualification=reviewed-eastern-desert-town', { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await wait(() => Boolean(window.__mythwroughtTest));
  await select(review.scope.seed);
  await ready();
  const original = await readTown();
  assert.deepEqual(JSON.parse(original.town.placement.outcome).placements, review.selection);
  assert.deepEqual([original.town.placement.revision, original.town.paving.revision], [1, 2]);

  report.stage = 'follow the existing resident from the west bedroom to the paved station';
  await arrive(guardWorkday.route[0]);
  report.departure = await waitGuard('patrol-west', false);
  const [x, y, z] = guardWorkday.station;
  const observer = [x + 1, y, z];
  await arrive(observer);
  report.staffed = await waitGuard('watch-west', false, observer);
  assert.ok(Math.hypot(...report.staffed.actor.position.map((value, axis) => value - guardWorkday.station[axis])) < .2);
  assert.equal(report.staffed.placementRevision, 1);
  assert.ok(residents.includes(tavernWorkday.residentId));
  assert.equal(await page.getByRole('button', { name: 'Trade', exact: true }).isVisible(), false);
  report.stage = 'save the active guard at the original station';
  await menu();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  report.beforeSave = await waitGuard('watch-west', false, observer);
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  const preserved = await read(workdayKey);
  assert.ok(preserved, 'The active guard workday was missing after saving the staffed station');
  const workday = JSON.parse(JSON.parse(preserved).payload);
  assert.equal(workday.id, guardWorkday.residentId);
  assert.equal(workday.placement, review.placementSha256);
  assert.ok(Math.hypot(...workday.movement.position.map((value, axis) => value - guardWorkday.station[axis])) < .2);

  report.stage = 'recover the same original guard, placement and paving offline';
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready();
  assert.equal(await read(workdayKey), preserved);
  assert.equal(await read(history.key), history.value);
  assert.deepEqual(await readTown(), original);
  await arrive(observer);
  report.restored = await waitGuard('watch-west', true, observer);
  assert.ok(Math.hypot(...report.restored.actor.position.map((value, axis) => value - guardWorkday.station[axis])) < .2);
  report.stage = 'warn the nearby player about an in-game goblin from the original watch station';
  const hostile = await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    game.setOrientation(Math.PI / 2, 0);
    return game.mobAcceptanceFixture('goblin', { freeze: false, preserveCitizens: true });
  });
  report.alert = await wait(({ guardId, hostileId }) => {
    const guard = window.__mythwroughtTest.stockEasternDesertTownResidents().find(row => row.id === guardId);
    return guard?.intent === 'watch-threat' && guard.alert?.id === hostileId ? guard.alert : null;
  }, { guardId: guardWorkday.residentId, hostileId: hostile.entityId }, 90000).then(result => result.jsonValue());
  assert.equal(report.alert.species, 'goblin');
  assert.equal(report.alert.post, 'watch-west');
  await wait(() => document.querySelector('#status').textContent === 'Town guard spotted Goblin', null, 90000);
  assert.deepEqual(await readTown(), original);
  assert.deepEqual(report.errors, []);
  report.residents = residents.length;
  report.placements = review.selection.length;
  report.exactColdWorkdayAndTown = true;
  report.pass = true;
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(id => ({ pose: window.__mythwroughtTest?.m5ObservedPose?.(),
    status: document.querySelector('#status')?.textContent, currentHealth: document.querySelector('#health')?.textContent,
    guard: window.__mythwroughtTest?.stockEasternDesertTownResidents?.()?.find(row => row.id === id) }), guardWorkday.residentId).catch(() => null);
  throw error;
} finally {
  await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
