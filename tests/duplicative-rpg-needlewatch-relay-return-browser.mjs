import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {walkStockStopBatch} from './helpers/aetherwilds-stock-walk.mjs';
import {readRecordedQuestRows, readStockFrontierReceipts} from './helpers/duplicative-rpg-stock-receipts.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {needlewatchMysteryQuests} from '../src/veilreach-expansion/frontier-quests.mjs';

const routePath = new URL('../docs/developer-checkpoints/evidence/2026-12-14/duplicative-rpg-v93-original-bearing-relay-route.json', import.meta.url);
const routeBytes = await readFile(routePath);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const {seed, generator, originalCraftStance, originalRelaySighting, route} = JSON.parse(routeBytes);
assert.deepEqual([seed, generator, route.length], [27206, 'mythwrought-world-ascension-v93-windfold-needlewalk', 19]);
assert.deepEqual(route[0].map((coordinate, index) => coordinate + (index === 1 ? 0 : .5)), [209.5, 147, 277.5]);
assert.deepEqual(route.at(-1), originalRelaySighting);
const profileName = 'windfold-needlewalk';
const {id: questId, name: title} = needlewatchMysteryQuests[3];
const bearing = 'artifice:material:frontier-spirit-level-bearing';
const spar = 'artifice:material:frontier-needlewalk-vein-spar', grit = 'artifice:material:stone-grit';
const recipe = 'artifice:recipe:frontier-lap-spar-bearing';
const routeSha256 = digest(routeBytes);
if (process.argv.includes('--preflight')) {
  console.log(JSON.stringify({seed, generator, routeSha256, questId, routePoints: route.length,
    fixture: 'native exact Duplicative movement in both directions', installedProfileRequired: true}));
  process.exit(0);
}
const {VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_NEEDLEWATCH_PROFILE: directory, DUPLICATIVE_NEEDLEWATCH_REPORT: output,
  DUPLICATIVE_NEEDLEWATCH_RELEASE: release, DUPLICATIVE_NEEDLEWATCH_MANIFEST: manifestSha256} = process.env;
assert.match(origin ?? '', /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/);
assert.ok(directory && output && release, 'Use a dedicated copy of the genuinely earned stock checkpoint');
assert.match(manifestSha256 ?? '', /^[a-f0-9]{64}$/);
const manifest = await fetch(new URL('nonblock-stage-assets.json', origin), {signal: AbortSignal.timeout(15000)});
assert.ok(manifest.ok);
assert.equal(digest(Buffer.from(await manifest.arrayBuffer())), manifestSha256);
const report = {seed, generator, release, manifestSha256, routeSha256, errors: [], pass: false,
  scope: 'stock v93 prequalified checkpoint, live bearing craft, complete final leg in both directions, Journal and offline recovery',
  stage: 'open the previously qualified stock checkpoint offline'};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const {chromium} = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, {executablePath, viewport: {width: 844, height: 390},
  isMobile: true, hasTouch: true, offline: true});
try {
  const page = context.pages()[0] ?? await context.newPage();
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.on('pageerror', error => report.errors.push(error.message));
  const version = await context.newCDPSession(page);
  report.chromium = await version.send('Browser.getVersion');
  await version.detach();
  const url = new URL('?alpha-preview&frontier-botany=' + profileName, origin).href;
  const started = await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 120000});
  assert.ok(started?.fromServiceWorker(), 'The checkpoint profile must already have the exact installed worker');
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  const wait = (test, input) => page.waitForFunction(test, input, {polling: 90, timeout: 90000}).then(handle => handle.jsonValue());
  const ready = () => wait(({seed, generator}) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile(), motion = game?.m5ObservedPose();
    const state = game?.duplicativeStatus();
    return !navigator.onLine && profile?.seed === seed && profile.generator === generator && motion?.onGround &&
      !motion.creative && document.querySelector('#scene')?.dataset.gameMode === 'duplicative-rpg' && state &&
      !state.paused && !state.replayBacklog && {lifetime: state.player.id, motion, revision: state.revision, original: state.original};
  }, {seed, generator});
  const original = await ready();
  report.initial = original;
  const {lifetime} = original;
  const currentActor = () => page.evaluate(life => window.__mythwroughtTest.duplicativeActor(life), lifetime);
  const questProgress = (status, stage) => wait(({lifetime, questId, status, stage}) => {
    const game = window.__mythwroughtTest;
    const progress = game?.duplicativeActor(lifetime)?.quests?.[questId];
    return game?.duplicativeStatus()?.player.id === lifetime && progress?.status === status && progress.stage === stage && progress;
  }, {lifetime, questId, status, stage});
  const assertStance = (pose, [x, feet, z]) => assert.ok(pose.onGround && !pose.creative &&
    Math.abs(pose.feet - feet) < .04 && Math.hypot(pose.x - x, pose.z - z) < .15, JSON.stringify({pose, x, feet, z}));
  const legacy = () => page.evaluate(key => localStorage.getItem(key), worldSlotKey(179));
  const previousRpg = await legacy();
  assertStance(original.motion, originalCraftStance);
  await questProgress('active', 1);
  const before = (await currentActor()).inventory;
  assert.ok(before[spar]?.count >= 1 && before[grit]?.count >= 1);
  assert.equal(before[bearing], undefined);
  const priorGathering = await readStockFrontierReceipts(page, seed, lifetime);
  assert.ok(priorGathering.some(row => row.source === 'harvest:mining:needlewalk-vein-spar' &&
    JSON.stringify(row.outcome.cell) === JSON.stringify([208, 146, 277])));
  assert.ok(priorGathering.some(row => row.source === 'artifice:recipe:stone-grit'));
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();

  report.stage = 'craft the original bearing in the stock inventory';
  await save();
  const advanced = page.locator('#advancedMenu'), inventory = page.locator('#frontierInventory');
  await page.locator('#menu').tap();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await inventory.getByRole('button', {name: 'Craft Spirit Level Bearing', exact: true}).tap();
  await inventory.getByText('1 × Spirit Level Bearing', {exact: true}).waitFor();
  await page.locator('#closeHelp').tap();
  await questProgress('active', 2);
  const gathering = await readStockFrontierReceipts(page, seed, lifetime);
  assert.deepEqual(gathering.slice(0, -1), priorGathering);
  const craft = gathering.at(-1);
  assert.equal(craft.source, recipe);
  assert.deepEqual(craft.outcome.ingredients, [{itemId: spar, quantity: 1}, {itemId: grit, quantity: 1}]);
  assert.deepEqual(craft.outcome.outputs, [{itemId: bearing, quantity: 1}]);
  const after = (await currentActor()).inventory;
  assert.deepEqual(after[bearing], {count: 1});
  for (const item of [spar, grit]) assert.equal(after[item]?.count ?? 0, before[item].count - 1);
  const bearingProof = {id: recipe, claim: craft.claim, revision: craft.revision};
  report.craft = craft;

  const centers = coordinates => coordinates.map(([x, feet, z]) => [x + .5, feet, z + .5]);
  report.stage = 'walk from the original bearing craft stance to the Relay';
  await save();
  report.forward = await walkStockStopBatch(page, centers(route.slice(1)));
  assert.ok(!report.forward.blocked && report.forward.completed.length === route.length - 1, JSON.stringify(report.forward.blocked));
  await questProgress('ready', 2);
  const journal = page.getByRole('dialog', {name: /Adventure Journal|Where the Needle Settles/});
  await page.getByRole('button', {name: 'Adventure Journal', exact: true}).tap();
  await journal.getByRole('button', {name: 'Complete ' + title, exact: true}).tap();
  const completed = await questProgress('completed', 2);
  assert.equal(completed.completionClaim, questId + ':complete');
  await journal.getByRole('button', {name: 'Close', exact: true}).tap();
  const recorded = await readRecordedQuestRows(page, seed, questId);
  assert.equal(recorded.length, 5);
  assert.deepEqual(recorded[2].receipt.outcome.evidence, bearingProof);
  assert.deepEqual(recorded[3].receipt.outcome.evidence, {id: 'veilreach:needlewatch-relay', point: originalRelaySighting});
  report.recorded = recorded;

  report.stage = 'walk back through the same original route and save';
  await save();
  report.reverse = await walkStockStopBatch(page, centers(route.toReversed().slice(1)));
  assert.ok(!report.reverse.blocked && report.reverse.completed.length === route.length - 1, JSON.stringify(report.reverse.blocked));
  await page.locator('#menu').tap();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', {exact: true}).waitFor();
  const saved = await ready();
  report.stage = 'cold recover the same stock life, route and original receipts';
  await save();
  assert.ok((await page.reload({waitUntil: 'domcontentloaded', timeout: 120000})).fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  const recovered = await ready();
  assert.equal(recovered.lifetime, lifetime);
  assert.equal(recovered.revision, saved.revision);
  assert.deepEqual(recovered.original, original.original);
  assertStance(recovered.motion, originalCraftStance);
  assert.deepEqual(await questProgress('completed', 2), completed);
  assert.deepEqual(await readRecordedQuestRows(page, seed, questId), recorded);
  assert.deepEqual(await readStockFrontierReceipts(page, seed, lifetime), gathering);
  assert.deepEqual((await currentActor()).inventory[bearing], {count: 1});
  assert.equal(await legacy(), previousRpg);
  assert.deepEqual(report.errors, []);
  report.recovered = recovered;
  report.legacyRpgBytesPresent = previousRpg !== null;
  report.stage = 'complete';
  report.pass = true;
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  try { await save(); }
  finally { await context.close(); }
}
