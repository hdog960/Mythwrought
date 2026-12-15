import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { GLEAMSTEP_RUSH_ID } from '../src/veilreach/flora.mjs';
import { TICKS_PER_SECOND } from '../src/duplicative-rpg/session.mjs';
import { aimStockVoxel, overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { readCheckpointLifecycle, verifyCheckpointLifecycle } from './helpers/duplicative-rpg-checkpoint-lifecycle.mjs';
import { readRecordedQuestRows, readRecordedVoxelRows, readStockFrontierReceipts } from './helpers/duplicative-rpg-stock-receipts.mjs';
import { armRushCheckpointAbort, readRushCheckpointAbort, readStockRushCheckpoint } from './helpers/duplicative-rpg-stock-rush-recovery.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_STOCK_REPORT: output, DUPLICATIVE_STOCK_PROFILE: directory,
  DUPLICATIVE_STOCK_INSTALLED_RELEASE: expectedInstalledRelease,
  DUPLICATIVE_STOCK_MODE: mode = 'duplicative-rpg', DUPLICATIVE_STOCK_SEED: seedText = '1775983142',
  DUPLICATIVE_STOCK_DAMAGE_FIXTURE: damageFixture, DUPLICATIVE_STOCK_GROUND: groundFile,
  DUPLICATIVE_STOCK_UPPER: upperFile, DUPLICATIVE_STOCK_RESUME: resumeFile,
  DUPLICATIVE_STOCK_BUILD: verifyBuild, DUPLICATIVE_STOCK_ABORT_ACTION: abortAction,
  DUPLICATIVE_STOCK_BUILD_REPLAY: buildReplay,
  DUPLICATIVE_STOCK_HEALTH_CHECK: verifyHealth, DUPLICATIVE_STOCK_WINDCUT: verifyWindcut,
  DUPLICATIVE_STOCK_HOLLOW: hollowFile, DUPLICATIVE_STOCK_HOLLOW_REPLAY: hollowReplayFile,
  DUPLICATIVE_STOCK_RETURN_REPLAY: returnReplayFile, DUPLICATIVE_STOCK_CREW_REPLAY: crewReplayFile,
  DUPLICATIVE_STOCK_CREW_GROUND: crewGroundFile, DUPLICATIVE_STOCK_CHAPTER_RESUME: chapterResumeFile,
  DUPLICATIVE_STOCK_WEDGE_GROUND: wedgeGroundFile, DUPLICATIVE_STOCK_WEDGE_UPPER: wedgeUpperFile,
  DUPLICATIVE_STOCK_WEDGE_RESUME: wedgeResumeFile, DUPLICATIVE_STOCK_CHECKPOINT_LIFECYCLE: checkpointLifecycle,
  DUPLICATIVE_STOCK_RUSH_GOAL: rushGoal, DUPLICATIVE_STOCK_RUSH_RESUME: rushResumeFile,
  DUPLICATIVE_STOCK_WIND_RIDE: verifyWindRide, DUPLICATIVE_STOCK_WIND_RELEASE: windRideRelease,
  DUPLICATIVE_STOCK_WIND_MANIFEST: windRideManifest } = process.env;
const seed = Number(seedText);
assert.ok(directory && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
assert.ok(['freeplay', 'rpg', 'duplicative-rpg'].includes(mode) && seed === (seed | 0));
assert.equal(Boolean(groundFile), Boolean(upperFile));
assert.ok(!verifyBuild || verifyBuild === '1' && mode === 'duplicative-rpg' && !groundFile && (!damageFixture || buildReplay));
assert.ok(!abortAction || abortAction === '1' && verifyBuild === '1');
assert.ok(!buildReplay || buildReplay === '1' && verifyBuild === '1' && damageFixture === 'goblin' && !abortAction);
assert.ok(!verifyHealth || verifyHealth === '1' && mode === 'duplicative-rpg' && !groundFile && !verifyBuild && damageFixture === 'goblin');
assert.ok(!verifyWindcut || verifyWindcut === '1' && groundFile && (hollowFile || damageFixture === 'goblin'));
assert.ok(!hollowFile || verifyWindcut && !resumeFile && !damageFixture);
const replayChapters = [
  { file: hollowReplayFile, name: 'Under the Crown', suffix: 'hollow-record', completed: 'completedHollow',
    receipts: 'hollowReceipts', archive: 'archivedHollow', recovered: 'recoveredHollow', receiptCount: 4 },
  { file: returnReplayFile, name: 'Return Route', suffix: 'return-route', completed: 'completedReturn',
    receipts: 'returnReceipts', archive: 'archivedReturn', recovered: 'recoveredReturn', receiptCount: 4,
    priorStages: ['stock Return Route resumed at the original south landing and recovered offline',
      'stock Return Route completed on both original crossings and recovered offline'] },
  { file: crewReplayFile, name: 'Crew Cordage', suffix: 'crew-cordage', archive: 'archivedCrew', recovered: 'recoveredCrew',
    receiptCount: 6, itemId: 'artifice:material:cordage' },
].filter(({ file }) => file);
assert.ok(replayChapters.length <= 1);
const [replayChapter] = replayChapters;
const replayFile = replayChapter?.file;
assert.ok(!replayFile || !groundFile && !resumeFile && !hollowFile && mode === 'duplicative-rpg' && damageFixture === 'goblin');
assert.ok(!chapterResumeFile || replayFile);
assert.equal(Boolean(crewReplayFile && !chapterResumeFile), Boolean(crewGroundFile));
assert.equal(Boolean(wedgeGroundFile), Boolean(wedgeUpperFile));
assert.ok(!wedgeGroundFile || mode === 'duplicative-rpg' && !replayFile && !groundFile && !resumeFile && damageFixture === 'goblin');
assert.ok(!wedgeResumeFile || wedgeGroundFile);
assert.ok(!rushGoal || ['approach', 'acquire', 'recover'].includes(rushGoal) && mode === 'duplicative-rpg' && groundFile &&
  !resumeFile && !hollowFile && !replayFile && !wedgeGroundFile && !damageFixture && !verifyBuild && !verifyWindcut);
assert.ok(!rushResumeFile || ['acquire', 'recover'].includes(rushGoal) && !expectedInstalledRelease);
const journey = groundFile && await Promise.all([groundFile, upperFile].map(async file => JSON.parse(await readFile(file))));
let windRideEnvironment;
if (verifyWindRide) {
  assert.ok(verifyWindRide==='1' && mode==='duplicative-rpg' && seed===1775983142 && journey && windRideRelease &&
    !expectedInstalledRelease && !damageFixture && !verifyWindcut && !resumeFile && !hollowFile && !wedgeGroundFile && !replayFile &&
    !rushGoal && !verifyBuild && !verifyHealth && !checkpointLifecycle,'Use the original fresh v56 stock wind-ride mode alone');
  assert.match(windRideManifest??'',/^[a-f0-9]{64}$/,'Pin the exact installed wind-ride manifest');
  assert.ok(journey.every(stage=>stage.generator==='mythwrought-world-ascension-v56'));
  assert.deepEqual(journey[1].lift,{x:272.5,z:251.3,upper:145.12,lower:6});
  const reply=await fetch(new URL('nonblock-stage-assets.json',origin),{signal:AbortSignal.timeout(15000)});
  assert.ok(reply.ok);
  const bytes=Buffer.from(await reply.arrayBuffer());
  assert.equal(createHash('sha256').update(bytes).digest('hex'),windRideManifest);
  windRideEnvironment={manifest:JSON.parse(bytes).version,manifestSha256:windRideManifest,origin,node:process.version};
}
const resume = resumeFile && JSON.parse(await readFile(resumeFile));
const hollow = hollowFile && JSON.parse(await readFile(hollowFile));
const chapterReplay = replayFile && JSON.parse(await readFile(replayFile));
const chapterResume = chapterResumeFile && JSON.parse(await readFile(chapterResumeFile));
const crewGround = crewGroundFile && JSON.parse(await readFile(crewGroundFile));
const wedge = wedgeGroundFile && await Promise.all([wedgeGroundFile, wedgeUpperFile].map(async file => JSON.parse(await readFile(file))));
const wedgeResume = wedgeResumeFile && JSON.parse(await readFile(wedgeResumeFile));
const rushResume = rushResumeFile && JSON.parse(await readFile(rushResumeFile));
const rushRoute = rushGoal && { generator: journey[1].generator, cell: journey[1].resource,
  routes: journey.map(({ routeSha256 }) => routeSha256) };
assert.ok(!checkpointLifecycle || checkpointLifecycle === '1' && mode === 'duplicative-rpg' &&
  !resume && !chapterReplay && !wedge && !journey && !damageFixture && !verifyBuild);
const stockUrl = origin + '?alpha-preview' + (hollow || chapterReplay ? '&frontier-qualification=hollow-lanterncap' : '') +
  (wedge ? '&frontier-botany=windfold-chain' : '');
if (resume) {
  assert.ok(journey && resume.seed === seed && resume.mode === mode);
  if (verifyWindcut) {
    assert.equal(resume.stage, 'replay the first lifetime quest in the new stock life');
    assert.ok(resume.archivedQuest?.length === 4 && resume.afterDeath.temporal.player.id === 2);
  } else assert.ok(resume.firstGather);
  assert.deepEqual(resume.errors, []);
}
if (journey) {
  assert.equal(mode, 'duplicative-rpg');
  for (const stage of [...journey, ...(hollow?.tracks ?? [])]) {
    assert.equal(stage.seed, seed);
    assert.equal(createHash('sha256').update(JSON.stringify(stage.route)).digest('hex'), stage.routeSha256);
    assert.ok(stage.forward.ok && stage.reverse.ok);
    if (hollow) assert.equal(stage.generator, hollow.generator);
  }
}
if (rushResume) {
  assert.equal(rushResume.mode, mode);
  assert.equal(rushResume.seed, seed);
  assert.deepEqual(rushResume.rushRoute, rushRoute);
  assert.ok(rushResume.rushApproach?.revision > 0);
  assert.deepEqual(rushResume.errors, []);
}

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
const previousTabs = context.pages();
const page = await context.newPage();
await Promise.all(previousTabs.map(tab => tab.close()));
page.setDefaultTimeout(180000);
const report = { stage: 'install exact Alpha package', mode, seed, errors: [], confirmations: [] };
if (windRideEnvironment) {
  const protocol=await context.newCDPSession(page);
  report.windRideEnvironment={...windRideEnvironment,chromium:await protocol.send('Browser.getVersion')};
  await protocol.detach();
}
const historical = JSON.stringify({ schema: 1, seed: 179, edits: [] });
const occupied = [180, -743, 19, -88, 27051, 27193].filter(value => value !== seed).map(value =>
  [worldSlotKey(value), JSON.stringify({ schema: 1, seed: value, edits: [] })]);
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (test, arg, timeout = 240000) => page.waitForFunction(test, arg, { timeout, polling: 90 }).then(handle => handle.jsonValue());
const modeReady = () => wait(mode => {
  const game = window.__mythwroughtTest;
  const pose = game?.m5ObservedPose();
  const selected = document.querySelector('#scene')?.dataset.gameMode;
  const profile = game?.fourBiomeProfile();
  return selected === mode && pose?.onGround && profile && { pose, profile, mode: selected, flight: game.flightInfo(),
    temporal: game.duplicativeStatus() };
}, mode);
const historicalBytes = () => page.evaluate(key => localStorage.getItem(key), worldSlotKey(179));
page.on('pageerror', error => report.errors.push(error.message));
page.on('crash', () => report.errors.push('Browser renderer crashed'));
page.on('dialog', dialog => {
  report.confirmations.push(dialog.message());
  void dialog.accept();
});

const plantFiber = 'artifice:material:plant-fiber';
async function walkToResource(index) {
  const field = index === 1 ? 'firstWalk' : 'secondWalk';
  report.stage = `stock walk and original updraft for lifetime ${index}`;
  await walkToRush(field, index === 1);
  report.stage = `gather through the canonical owner in lifetime ${index}`;
  return gatherRush();
}

async function walkToRush(field, waitForReplayOrder = false) {
  const [ground, upper] = journey;
  report[field] = [];
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  if (waitForReplayOrder) await wait(() => window.__mythwroughtTest.duplicativeStatus().statistics.currentTime >= 25000000);
  await save();
  const recordStop = async point => {
    report[field].push({ point, reached: await walkStockStop(page, point, -1.15) });
    if (report[field].length % 20 === 0) await save();
  };
  for (const point of overlandStops(ground.route, [])) await recordStop(point);
  const { x, z, lower, upper: crown } = upper.lift;
  await recordStop([x, lower, z]);
  await page.evaluate(() => window.__mythwroughtTest.setOrientation(0, -.22));
  await page.keyboard.press('Space');
  await wait(crown => window.__mythwroughtTest.m5ObservedPose().feet >= crown - .04, crown);
  await recordStop(upper.exit);
  for (const point of overlandStops(upper.route, [])) await recordStop(point);
}

const readRushBlock = () => page.evaluate(cell => window.__mythwroughtTest.block(...cell), journey[1].resource);

async function gatherRush(verifiedAim = false) {
  assert.equal(await readRushBlock(), GLEAMSTEP_RUSH_ID);
  if (!verifiedAim) await aimStockVoxel(page, journey[1].resource, .32);
  await save();
  await page.locator('#dig').tap();
  return wait(item => {
    const game = window.__mythwroughtTest;
    const state = game.duplicativeStatus();
    const actor = game.duplicativeActor(state.player.id);
    return actor?.inventory[item]?.count === 1 && state.inventory[item] === 1 && state;
  }, plantFiber, verifiedAim ? 30000 : undefined);
}

async function acceptedRush(lifetime) {
  const receipts = await readStockFrontierReceipts(page, seed, lifetime);
  const witness = receipts.find(row => row.source === 'harvest:foraging:gleamstep-rush');
  assert.ok(witness);
  assert.equal(witness.revision, 1);
  assert.equal(witness.outcome.kind, 'harvest-collected');
  assert.equal(witness.outcome.itemId, plantFiber);
  assert.equal(witness.outcome.quantity, 1);
  assert.deepEqual(witness.outcome.cell, journey[1].resource);
  return witness;
}

async function verifySingleRush() {
  report.rushRoute = rushRoute;
  assert.equal((rushResume ? report.resumedRush : report.created).profile.generator, rushRoute.generator);
  if (!rushResume) {
    report.stage = 'walk the verified stock route to the original Gleamstep rush';
    await walkToRush('rushWalk');
    assert.equal(await readRushBlock(), GLEAMSTEP_RUSH_ID);
    report.rushApproach = await saveActiveLifetime();
  } else report.rushApproach = rushResume.rushApproach;
  assert.equal(report.rushApproach.player.id, 1);
  assert.equal(report.rushApproach.inventory[plantFiber] ?? 0, 0);
  assert.equal(await historicalBytes(), historical);
  assert.equal(await readRushBlock(), GLEAMSTEP_RUSH_ID);
  report.stage = 'stock original rush approach saved without gathering';
  await save();
  if (rushGoal === 'approach') return;

  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  report.rushAim = await page.evaluate(async ({seed, cell, rushId}) => {
    const [{prefixedStorage}, {openM2World, planM2WorldChoice}] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/manual-biomes/m2-runtime-bridge.mjs'),
    ]);
    const raw = prefixedStorage(localStorage, `mythwrought-duplicative-rpg-source-v1:${seed}:`);
    const original = openM2World(raw, planM2WorldChoice(String(seed)));
    if (original.source !== 'primary' || original.recovered) throw Error('Original stock rush source did not reopen directly');
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose(), support = [cell[0], cell[1] - 1, cell[2]];
    const expectedSupport = original.world.get(...support), actualSupport = game.block(...support);
    const attempts = [];
    if (actualSupport !== expectedSupport) return {support, expectedSupport, actualSupport, attempts};
    // A trusted movement stop permits more than one stance. The thin authored
    // rush can fall outside the center ray from the eastern edge of that stop.
    for (const offset of [[.5, .32, .5], [.375, .44, .5], [.5, .44, .625]]) {
      const dx = cell[0] + offset[0] - pose.x, dz = cell[2] + offset[2] - pose.z;
      const yaw = Math.atan2(dx, dz), pitch = Math.atan2(cell[1] + offset[1] - pose.feet - 1.55, Math.hypot(dx, dz));
      game.setOrientation(yaw, pitch);
      const {hit, block} = game.heightTarget();
      attempts.push({offset, hit, block});
      if (block === rushId && hit?.every((value, axis) => value === cell[axis]))
        return {support, expectedSupport, actualSupport, attempts, accepted: offset};
    }
    return {support, expectedSupport, actualSupport, attempts};
  }, {seed, cell: rushRoute.cell, rushId: GLEAMSTEP_RUSH_ID});
  assert.equal(report.rushAim.actualSupport, report.rushAim.expectedSupport, 'Original authored rush support must be intact');
  assert.ok(report.rushAim.accepted, 'The stock ray must hit the exact rush before mining');
  if (rushGoal === 'recover') return verifyRushPendingRecovery();

  report.stage = 'gather the original Gleamstep rush once through the stock control';
  const acquisition = await gatherRush(true);
  assert.equal(await readRushBlock(), 0);
  assert.ok(acquisition.revision > report.rushApproach.revision);
  const owner = await acceptedRush(1);
  const recorded = await recordedStockRush(owner);
  report.rushAcquired = { acquisition, owner, recorded };
  report.saved = await saveActiveLifetime();
  report.stage = 'reopen the exact stock rush outcome entirely offline';
  await save();

  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), report.release);
  report.reopened = await modeReady();
  assert.equal(report.reopened.temporal.revision, report.saved.revision);
  assert.deepEqual(report.reopened.temporal.original, report.saved.original);
  report.rushRecovered = await wait(item => {
    const game = window.__mythwroughtTest, state = game?.duplicativeStatus();
    return state?.inventory[item] === 1 && game.duplicativeActor(state.player.id)?.inventory[item]?.count === 1 && state;
  }, plantFiber);
  assert.equal(await readRushBlock(), 0);
  assert.deepEqual(await acceptedRush(1), owner);
  assert.deepEqual(await readRecordedVoxelRows(page, seed, rushRoute.cell), [recorded]);
  assert.equal(await historicalBytes(), historical);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
}

async function recordedStockRush(owner) {
  const rows = await readRecordedVoxelRows(page, seed, rushRoute.cell);
  assert.equal(rows.length, 1);
  const [recorded] = rows;
  assert.deepEqual(recorded.receipt.outcome, {cell: rushRoute.cell, before: GLEAMSTEP_RUSH_ID, after: 0});
  assert.deepEqual(recorded.receipt.inventory, [[plantFiber, {count: 1}]]);
  const {source, claim, revision} = recorded.receipt.provenance;
  assert.deepEqual({source, claim, revision}, {source: owner.source, claim: owner.claim, revision: owner.revision});
  return recorded;
}

async function verifyRushPendingRecovery() {
  report.stage = 'interrupt only the final temporal save after the original rush owner accepts';
  await save();
  await armRushCheckpointAbort(page, seed, rushRoute.cell, report.rushApproach.revision);
  await page.locator('#dig').tap();
  await wait(() => window.__stockRushCheckpointAbort?.aborted === true, null, 30000);
  await page.getByText(/gathering could not be saved/).waitFor({timeout: 30000});
  const abort = await readRushCheckpointAbort(page);
  const staged = await readStockRushCheckpoint(page, seed);
  const owner = await acceptedRush(1);
  const ownerRows = () => readStockFrontierReceipts(page, seed, 1, undefined, true);
  const exactOwner = await ownerRows();
  const live = await page.evaluate(() => window.__mythwroughtTest.duplicativeStatus());
  report.rushInterrupted = {abort, staged, owner: exactOwner, live};
  await save();
  assert.equal(exactOwner.length, 1);
  assert.deepEqual(staged.pending.request, exactOwner[0].request);
  assert.deepEqual(staged.pending, abort.pending);
  assert.equal(staged.clock, staged.pending.at);
  assert.equal(staged.revision, abort.stagedRevision);
  assert.deepEqual(staged.active, abort.stagedActive);
  assert.equal(staged.activeSha256, abort.stagedSha256);
  assert.equal(abort.attemptedActive.count, staged.active.count + 1);
  assert.deepEqual(await readRecordedVoxelRows(page, seed, rushRoute.cell), []);
  assert.equal(live.paused, true);
  assert.equal(await historicalBytes(), historical);

  async function reopenPendingRush() {
    assert.ok((await page.reload({waitUntil: 'domcontentloaded'}))?.fromServiceWorker());
    assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), report.release);
    const status = await wait(({revision, item}) => {
      const game = window.__mythwroughtTest, state = game?.duplicativeStatus();
      return state?.revision === revision && !state.paused && state.inventory[item] === 1 &&
        game.duplicativeActor(state.player.id)?.inventory[item]?.count === 1 && state;
    }, {revision: abort.attemptedRevision, item: plantFiber}, 60000);
    const checkpoint = await readStockRushCheckpoint(page, seed);
    assert.equal(checkpoint.revision, abort.attemptedRevision);
    assert.equal(checkpoint.pending, null);
    assert.deepEqual(checkpoint.original, staged.original);
    assert.equal(checkpoint.clock, staged.clock);
    assert.deepEqual(checkpoint.active, abort.attemptedActive);
    assert.equal(checkpoint.activeSha256, abort.attemptedSha256);
    const recorded = await recordedStockRush(owner);
    assert.equal(recorded.at, staged.clock);
    assert.deepEqual(await ownerRows(), exactOwner);
    assert.equal(await readRushBlock(), 0);
    assert.equal(await historicalBytes(), historical);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    return {status, checkpoint, recorded};
  }
  report.stage = 'recover the original pending rush receipt through the disconnected stock worker';
  await save();
  report.rushRecovered = await reopenPendingRush();
  report.stage = 'verify a second disconnected boot makes no duplicate rush write';
  await save();
  report.rushReopenedAgain = await reopenPendingRush();
  assert.deepEqual(report.rushReopenedAgain.checkpoint, report.rushRecovered.checkpoint);
}

async function combatDeath() {
  report.stage = 'die through stock creature combat';
  const navigation = page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 240000 })
    .then(response => ({ response }), error => ({ error }));
  if (damageFixture === 'goblin') {
    if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
    report.hostile = await page.evaluate(species => window.__mythwroughtTest.mobAcceptanceFixture(species, { freeze: false }), damageFixture);
    await save();
    await page.locator('#closeHelp').tap();
  }
  report.healthBeforeReset = await wait(() => {
    const health = Number(document.querySelector('#scene').dataset.mobHealth);
    return health > 0 && health < 100 && health;
  });
  await save();
  const { response, error } = await navigation;
  if (error) throw error;
  assert.ok(response?.fromServiceWorker());
  report.afterDeath = await modeReady();
  const next = report.afterDeath.temporal;
  assert.deepEqual(next.original, report.created.temporal.original);
  assert.equal(next.statistics.lifetime, 2);
  assert.equal(next.statistics.historicalLives, 1);
  assert.equal(next.statistics.materializedColumns, 9);
  await wait(() => document.querySelector('#scene')?.dataset.mobHealth === '100');
  assert.ok(await page.evaluate(() => Boolean(window.__mythwroughtTest.duplicativeActor(1))));
  assert.equal(await page.evaluate(() => navigator.onLine), false);
}

async function returnFromNorthLift(course, label, walkField, landingField) {
  assert.equal(course.seed, seed);
  assert.equal(course.generator, report.created.profile.generator);
  assert.ok(course.unchanged);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  report.stage = 'walk the original ' + label + ' route back to the north landing for combat';
  report[walkField] = [];
  await save();
  for (const { route, routeSha256, reverse } of course.legs.toReversed()) {
    assert.equal(createHash('sha256').update(JSON.stringify(route)).digest('hex'), routeSha256);
    assert.ok(reverse.ok);
    for (const point of overlandStops(route.toReversed(), [])) {
      report[walkField].push({ point, reached: await walkStockStop(page, point, -.22) });
    }
  }
  const { x, z, lower, upper } = course.vent;
  await page.evaluate(({ x, z }) => {
    document.activeElement?.blur();
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    game.setOrientation(Math.atan2(x - pose.x, z - pose.z), -.22);
  }, { x, z });
  await page.keyboard.down('w');
  try {
    const rim = await page.evaluate(({ x, z, upper }) => new Promise(resolve => {
      const until = performance.now() + 45000;
      function watch() {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        const arrived = Math.hypot(pose.x - x, pose.z - z) < .16 && Math.abs(pose.feet - upper) < .4;
        if (arrived || performance.now() > until) {
          document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true }));
          if (arrived) {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
            document.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true }));
          }
          resolve({ arrived, pose });
          return;
        }
        requestAnimationFrame(watch);
      }
      requestAnimationFrame(watch);
    }), { x, z, upper });
    assert.ok(rim.arrived, JSON.stringify(rim));
  } finally { await page.keyboard.up('w'); }
  report[landingField] = await wait(({ x, z, lower }) => {
    const pose = window.__mythwroughtTest.m5ObservedPose();
    return pose.onGround && Math.abs(pose.feet - lower) < .03 && Math.hypot(pose.x - x, pose.z - z) < .32 && pose;
  }, { x, z, lower });
  await save();
}

async function saveActiveLifetime() {
  await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', { exact: true }).waitFor();
  return page.evaluate(() => window.__mythwroughtTest.duplicativeStatus());
}

async function verifyColdWindRide() {
  const [ground, upper] = journey;
  const {x,z,lower,upper:crown} = upper.lift;
  const result = report.windRide = { vent: upper.lift, routeDigests: journey.map(stage=>stage.routeSha256),
    controls: 'stock movement, Save and cold checkpoint recovery', walk: [], legs: [] };
  assert.equal(report.created.profile.generator, upper.generator);
  async function readCheckpoint() {
    return page.evaluate(async seed => {
      const {openCheckpointStore} = await import('/src/duplicative-rpg/checkpoint-store.mjs');
      const store = await openCheckpointStore(indexedDB,'mythwrought-duplicative-rpg-checkpoints-v1',{existingOnly:true});
      try {
        const {revision,state,runtime} = await store.load(String(seed));
        const bytes = await crypto.subtle.digest('SHA-256',state.active.data);
        return {revision,clock:state.clock,lives:state.lives,identity:state.identity,runtime,
          activeRecordingSha256:Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('')};
      } finally { store.close(); }
    },seed);
  }
  const heightGate = (above,below) => wait(({above,below,x,z})=>{
    const observed = window.__mythwroughtTest?.m5ObservedPose();
    return observed && Math.abs(observed.x-x)<.2 && Math.abs(observed.z-z)<.2 && !observed.onGround &&
      observed.feet>=above && observed.feet<=below && observed;
  },{above,below,x,z});
  const openControls = async () => {
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  };

  report.stage = 'walk from ordinary v56 spawn to the original Windcut lift';
  await openControls();
  for (const point of [...overlandStops(ground.route,[]),[x,lower,z]]) {
    result.walk.push({point,reached:await walkStockStop(page,point,-.22)});
    if (result.walk.length%20===0) await save();
  }
  await page.evaluate(()=>window.__mythwroughtTest.setOrientation(0,-.22));
  for (const [direction,name] of [[1,'ascent'],[-1,'descent']]) {
    const leg = {direction};
    result.legs.push(leg);
    if (direction<0) await heightGate(lower+36,crown-12);
    report.stage = 'save during the original Windcut '+name;
    await page.keyboard.press('Space');
    leg.beforeMenu = await heightGate(lower+14,direction>0?lower+28:lower+34);
    leg.beforeReload = await saveActiveLifetime();
    leg.checkpoint = await readCheckpoint();
    assert.deepEqual(leg.checkpoint.runtime.windRide,{direction,x,z,lower,upper:crown});
    assert.equal(leg.checkpoint.revision,leg.beforeReload.revision);
    assert.equal(leg.checkpoint.clock,leg.beforeReload.statistics.currentTime);
    assert.deepEqual([leg.checkpoint.lives,leg.beforeReload.player.id,leg.checkpoint.runtime.pending],[0,1,null]);
    assert.equal(leg.checkpoint.runtime.movement.onGround,false);
    assert.equal(leg.checkpoint.runtime.movement.vY,8*direction);
    const { pose } = leg.beforeReload.player;
    assert.ok(pose.y>lower+6&&pose.y<crown-6);
    await save();

    report.stage = 'resume the original Windcut '+name+' through a disconnected cold launch';
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'),windRideRelease);
    await wait(({revision,seed,source})=>{
      const game = window.__mythwroughtTest, status = game?.duplicativeStatus(), profile = game?.fourBiomeProfile();
      return profile?.seed===seed&&profile.generator===source&&status?.revision===revision&&status.player.id===1;
    },{revision:leg.checkpoint.revision,seed,source:upper.generator});
    assert.deepEqual(await readCheckpoint(),leg.checkpoint);
    await openControls();
    leg.firstColdMotion = await wait(({revision,minimumClock})=>{
      const game = window.__mythwroughtTest, temporal = game?.duplicativeStatus(), player = game?.m5ObservedPose();
      return temporal?.revision===revision&&player&&!player.onGround&&temporal.statistics.currentTime>=minimumClock ?
        {clock:temporal.statistics.currentTime,pose:temporal.player.pose,observed:player,stats:temporal.statistics} : null;
    },{revision:leg.checkpoint.revision,minimumClock:leg.checkpoint.clock+.12*TICKS_PER_SECOND},30000);
    const advance = (leg.firstColdMotion.clock-leg.checkpoint.clock)/TICKS_PER_SECOND;
    const expectedFeet = pose.y+direction*8*advance;
    assert.ok(expectedFeet>lower&&expectedFeet<crown);
    assert.ok(Math.abs(leg.firstColdMotion.pose.y-expectedFeet)<.002,JSON.stringify({expectedFeet,actual:leg.firstColdMotion.pose.y,advance}));
    assert.deepEqual([leg.firstColdMotion.pose.x,leg.firstColdMotion.pose.z],[pose.x,pose.z]);
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    assert.equal(await historicalBytes(),historical);
    leg.checkpointExactAfterCold=true;
    leg.resumedWithoutJump=true;
    await save();
  }
}

async function verifyPhysicalColumns() {
  return page.evaluate(async seed => {
    const [{ prefixedStorage }, { openM2World, planM2WorldChoice }, { PHYSICAL_MIN_Y, PHYSICAL_MAX_Y }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/manual-biomes/m2-runtime-bridge.mjs'),
      import('/src/world-height.mjs'),
    ]);
    const game = window.__mythwroughtTest, temporal = game.duplicativeStatus();
    const template = prefixedStorage(localStorage, `mythwrought-duplicative-rpg-source-v1:${seed}:`);
    const native = openM2World(template, planM2WorldChoice(String(seed)));
    if (native.source !== 'primary' || temporal.statistics.materializedColumns !== 9 ||
        native.base.generationProfile.generator !== temporal.original.generator) throw Error('Pinned stock spawn is unavailable');
    const centerX = Math.floor(temporal.original.spawn.x), centerZ = Math.floor(temporal.original.spawn.z);
    let admitted = 0, outside = 0;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      const x = centerX + dx, z = centerZ + dz, contains = Math.abs(dx) <= 1 && Math.abs(dz) <= 1;
      for (let y = PHYSICAL_MIN_Y; y <= PHYSICAL_MAX_Y; y++) {
        const expected = contains ? native.world.get(x, y, z) : 0;
        if (game.block(x, y, z) !== expected) throw Error(`Physical column differs at ${x},${y},${z}`);
        if (contains) admitted++;
        else outside++;
      }
    }
    if (game.duplicativeStatus().statistics.materializedColumns !== 9) throw Error('Block reads admitted terrain');
    return { minY: PHYSICAL_MIN_Y, maxY: PHYSICAL_MAX_Y, admitted, outside };
  }, seed);
}

async function verifyConstruction() {
  report.stage = 'place and remove a block with stock controls and cold reopens';
  await save();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const support = await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    const { x, feet, z } = game.m5ObservedPose();
    const y = Math.floor(feet - .1);
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [Math.floor(x) + dx, y, Math.floor(z) + dz])
      .find(([x, y, z]) => game.block(x, y, z) === 1 && game.block(x, y + 1, z) === 0);
  });
  assert.ok(support);
  const cell = [support[0], support[1] + 1, support[2]];
  const waitForSavedBlock = (block, previous) => wait(({ cell, block, previous }) => {
    const game = window.__mythwroughtTest;
    const state = game?.duplicativeStatus();
    return state?.revision > previous && !state.paused && game.block(...cell) === block && state.revision;
  }, { cell, block, previous });
  const block = () => page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell);
  if (buildReplay) await wait(() => window.__mythwroughtTest.duplicativeStatus().statistics.currentTime >= 25000000);
  await aimStockVoxel(page, support, .95);
  await page.locator('#place').tap();
  const placed = await waitForSavedBlock(3, report.created.temporal.revision);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  await modeReady();
  assert.equal(await block(), 3);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  if (buildReplay) await wait(() => window.__mythwroughtTest.duplicativeStatus().statistics.currentTime >= 35000000);
  await aimStockVoxel(page, cell);
  await page.locator('#dig').tap();
  const removed = await waitForSavedBlock(0, placed);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  await modeReady();
  assert.equal(await block(), 0);
  report.construction = { cell, support, placed, removed, offline: !await page.evaluate(() => navigator.onLine) };
  assert.equal(report.construction.offline, true);
  assert.equal(await historicalBytes(), historical);
  if (buildReplay) {
    const first = await readRecordedVoxelRows(page, seed, cell);
    assert.deepEqual(first.map(({ receipt }) => [receipt.domain, receipt.outcome.before, receipt.outcome.after]),
      [['construct', 0, 3], ['destroy', 3, 0]]);
    assert.ok(first[0].at >= 25000000 && first[1].at > first[0].at);
    await combatDeath();
    assert.equal(await block(), 0);
    assert.deepEqual(await readRecordedVoxelRows(page, seed, cell, true), first);
    report.stage = 'record two current edits before the original construction replays';
    await save();
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    await aimStockVoxel(page, support, .95);
    await page.locator('#place').tap();
    const currentPlacement = await waitForSavedBlock(3, report.afterDeath.temporal.revision);
    await aimStockVoxel(page, cell);
    await page.locator('#dig').tap();
    await waitForSavedBlock(0, currentPlacement);
    const current = await readRecordedVoxelRows(page, seed, cell);
    assert.deepEqual(current.map(({ receipt }) => receipt.outcome), first.map(({ receipt }) => receipt.outcome));
    assert.ok(current[1].at < first[0].at);
    const observeHistoricalBlock = (value, at) => wait(({ cell, value, at }) => {
      const game = window.__mythwroughtTest;
      const state = game.duplicativeStatus();
      return state.statistics.currentTime >= at && game.block(...cell) === value &&
        { clock: state.statistics.currentTime, value: game.block(...cell) };
    }, { cell, value, at });
    const historicalPlacement = await observeHistoricalBlock(3, first[0].at);
    assert.ok(historicalPlacement.clock < first[1].at);
    const historicalRemoval = await observeHistoricalBlock(0, first[1].at);
    const saved = await saveActiveLifetime();
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    const cold = await modeReady();
    assert.equal(cold.temporal.revision, saved.revision);
    assert.equal(await block(), 0);
    assert.deepEqual(await readRecordedVoxelRows(page, seed, cell, true), first);
    assert.deepEqual(await readRecordedVoxelRows(page, seed, cell), current);
    assert.equal(await historicalBytes(), historical);
    report.constructionReplay = { first, current, historicalPlacement, historicalRemoval, cold: cold.temporal, offline: !await page.evaluate(() => navigator.onLine) };
    assert.equal(report.constructionReplay.offline, true);
  }
  if (!abortAction) return;

  report.stage = 'recover from an interrupted stock construction checkpoint';
  await save();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      const request = put.call(this, value, key);
      if (this.name === 'heads' && this.transaction.db.name === 'mythwrought-duplicative-rpg-checkpoints-v1') {
        IDBObjectStore.prototype.put = put;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
  });
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await aimStockVoxel(page, support, .95);
  await page.locator('#place').tap();
  await page.getByText(/^Lifetime edit recovery needed:/).waitFor();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  const recovered = await modeReady();
  assert.equal(recovered.temporal.revision, removed);
  assert.equal(await block(), 0);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await aimStockVoxel(page, support, .95);
  await page.locator('#place').tap();
  const retried = await waitForSavedBlock(3, removed);
  assert.equal(retried, removed + 1);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  await modeReady();
  assert.equal(await block(), 3);
  assert.equal(await historicalBytes(), historical);
  report.interruptedConstruction = { previousRevision: removed, recoveredRevision: recovered.temporal.revision,
    retriedRevision: retried, offline: !await page.evaluate(() => navigator.onLine) };
  assert.equal(report.interruptedConstruction.offline, true);
}

async function verifyDurableHealth() {
  report.stage = 'recover accepted creature damage and end the wounded life through stock combat';
  await save();
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceFixture('goblin', { freeze: false }));
  await page.locator('#closeHelp').tap();
  await wait(() => {
    const state = window.__mythwroughtTest.duplicativeStatus();
    return state.health > 0 && state.health < 100 && !state.paused;
  });
  await page.locator('#menu').tap();
  report.wounded = await wait(() => {
    const state = window.__mythwroughtTest.duplicativeStatus();
    const observation = Number(document.querySelector('#scene').dataset.mobHealth);
    return state.health === observation && observation > 0 && observation < 100 && !state.paused && state;
  });
  assert.ok(report.wounded.revision > report.created.temporal.revision);
  await save();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  report.recoveredWound = await wait(expected => {
    const state = window.__mythwroughtTest?.duplicativeStatus();
    const observation = Number(document.querySelector('#scene')?.dataset.mobHealth);
    return state?.revision === expected.revision && state.health === expected.health && state.health === observation && state;
  }, { health: report.wounded.health, revision: report.wounded.revision });
  assert.deepEqual(report.recoveredWound.original, report.wounded.original);
  await combatDeath();
  assert.equal(report.afterDeath.temporal.health, 100);
  report.archivedDamage = await page.evaluate(async seed => {
    const [{ openCheckpointStore }, { LifetimeRecording }] = await Promise.all([
      import('/src/duplicative-rpg/checkpoint-store.mjs'), import('/src/duplicative-rpg/recording.mjs'),
    ]);
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
    try {
      const saved = await store.load(String(seed));
      const cursor = new LifetimeRecording(saved.recordings[0], true).cursor();
      const damage = [];
      let death;
      for (let row; (row = cursor.read());) {
        if (row.kind === 'action' && row.receipt.operation === 'stock-health')
          damage.push({ at: row.at, ...row.receipt.outcome });
        if (row.kind === 'death') death = row;
      }
      return { revision: saved.revision, damage, death };
    } finally { store.close(); }
  }, seed);
  const { revision, damage, death } = report.archivedDamage;
  assert.equal(revision, report.afterDeath.temporal.revision);
  assert.equal(damage[0].before, 100);
  assert.ok(damage.some(hit => hit.after === report.wounded.health));
  for (const [index, hit] of damage.entries()) {
    if (index) assert.equal(hit.before, damage[index - 1].after);
    assert.equal(hit.after, Math.max(0, hit.before - hit.amount));
  }
  assert.equal(damage.at(-1).after, 0);
  assert.deepEqual(death, { at: damage.at(-1).at, kind: 'death', cause: 'combat' });
  assert.equal(await historicalBytes(), historical);
}

async function verifyWindcutQuest() {
  const [ground, upper] = journey;
  const questId = 'discovery:quest:frontier-survey-first-ascent';
  const title = 'The First Ascent';
  const journal = page.getByRole('dialog', {name: /The First Ascent|Adventure Journal/});
  const openJournal = () => page.getByRole('button', {name: 'Adventure Journal', exact: true}).tap();
  const closeJournal = () => journal.getByRole('button', {name: 'Close', exact: true}).tap();
  const quest = (id, status, stage, timeout) => wait(({id, questId, status, stage}) => {
    const actor = window.__mythwroughtTest?.duplicativeActor(id);
    const progress = actor?.quests?.[questId];
    return progress?.status === status && progress.stage === stage && progress;
  }, {id, questId, status, stage}, timeout);
  const {x, z, lower, upper: crown} = upper.lift;
  if (!resume) {
    report.stage = 'accept the original Windcut quest at the stock spawn';
    await save();
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    await openJournal();
    await journal.getByRole('button', {name: 'Begin ' + title, exact: true}).tap();
    await quest(1, 'active', 0);
    await closeJournal();

    report.stage = 'walk to the original Windcut launch and climb to the gate';
    report.questWalk = [];
    await save();
    const walk = async point => {
      report.questWalk.push({point, reached: await walkStockStop(page, point, -1.15)});
      if (report.questWalk.length % 20 === 0) await save();
    };
    for (const point of overlandStops(ground.route, [])) await walk(point);
    await walk([x, lower, z]);
    await quest(1, 'active', 1);
    await page.evaluate(() => window.__mythwroughtTest.setOrientation(0, -.22));
    await page.keyboard.press('Space');
    await wait(height => window.__mythwroughtTest.m5ObservedPose().feet >= height - .04, crown);
    await walk(upper.exit);
    for (const point of overlandStops(upper.route, [])) await walk(point);
    await quest(1, 'ready', 1);
    await openJournal();
    await journal.getByRole('button', {name: 'Complete ' + title, exact: true}).tap();
    report.completedQuest = await quest(1, 'completed', 1);
    assert.equal(report.completedQuest.completionClaim, questId + ':complete');
    await closeJournal();
    report.questSaved = await saveActiveLifetime();
    assert.ok((await page.reload({waitUntil: 'domcontentloaded'})).fromServiceWorker());
    assert.deepEqual(await quest(1, 'completed', 1), report.completedQuest);
    if (hollow) return verifyUnderCrown();
    await combatDeath();
  }
  await verifyWindcutReplay(quest, x, z, lower);
}

async function verifyUnderCrown() {
  const questId = 'discovery:quest:frontier-survey-hollow-record';
  const progress = (status, stage) => wait(({questId, status, stage}) => {
    const game = window.__mythwroughtTest;
    const actor = game?.duplicativeActor(1), value = actor?.quests?.[questId];
    return value?.status === status && value.stage === stage && value;
  }, {questId, status, stage});
  const journal = page.getByRole('dialog', {name: 'Adventure Journal'});
  const open = () => page.getByRole('button', {name: 'Adventure Journal', exact: true}).tap();
  const close = () => journal.getByRole('button', {name: 'Close', exact: true}).tap();
  report.stage = 'accept Under the Crown and walk to the original rooted Lanterncap';
  await save();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await open();
  await journal.getByRole('button', {name: 'Begin Under the Crown', exact: true}).tap();
  await progress('active', 0);
  await close();
  report.hollowWalk = [];
  for (const [index, track] of hollow.tracks.entries()) {
    for (const point of overlandStops(track.route, [])) {
      report.hollowWalk.push({point, reached: await walkStockStop(page, point, -1.15)});
    }
    if (index === 0) await progress('active', 1);
    await save();
  }
  await aimStockVoxel(page, hollow.cap, hollow.aimHeight);
  await page.getByRole('button', {name: 'Examine Hollow Lanterncap', exact: true}).tap();
  await progress('ready', 1);
  await open();
  await journal.getByRole('button', {name: 'Complete Under the Crown', exact: true}).tap();
  report.completedHollow = await progress('completed', 1);
  await close();
  report.saved = await saveActiveLifetime();
  assert.ok((await page.reload({waitUntil: 'domcontentloaded'})).fromServiceWorker());
  report.reopened = await modeReady();
  assert.equal(report.reopened.temporal.revision, report.saved.revision);
  assert.equal(report.reopened.profile.generator, hollow.generator);
  assert.deepEqual(await progress('completed', 1), report.completedHollow);
  report.hollowReceipts = (await readRecordedQuestRows(page, seed, questId)).map(row => row.receipt);
  assert.deepEqual(report.hollowReceipts.map(row => row.provenance.source),
    ['adventure:quest:accept', 'frontier-site-visited', 'frontier-plant-examined', 'adventure:quest:complete']);
  assert.ok(report.hollowReceipts.every(row => row.provenance.ledger === 'gi2:adventure:windcut-under-crown'));
  assert.deepEqual(report.hollowReceipts[2].outcome.evidence.point, hollow.cap);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await historicalBytes(), historical);
}

async function verifyWindcutReplay(quest, x, z, lower) {
  const archive = await page.evaluate(async seed => {
    const [{openCheckpointStore}, {LifetimeRecording}] = await Promise.all([
      import('/src/duplicative-rpg/checkpoint-store.mjs'), import('/src/duplicative-rpg/recording.mjs'),
    ]);
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
    try {
      const saved = await store.load(String(seed));
      const cursor = new LifetimeRecording(saved.recordings[0], true).cursor();
      const rows = [];
      for (let row; (row = cursor.read());) if (row.receipt?.operation === 'quest-progress') rows.push(row);
      return rows;
    } finally { store.close(); }
  }, seed);
  assert.deepEqual(archive.map(row => row.receipt.provenance.source),
    ['adventure:quest:accept', 'frontier-site-visited', 'frontier-site-visited', 'adventure:quest:complete']);
  assert.deepEqual(archive.map(row => row.receipt.provenance.revision), [1, 2, 3, 4]);
  assert.ok(archive.every(row => row.receipt.provenance.ledger === 'gi2:adventure:windcut-first-ascent'));
  assert.deepEqual(archive[1].receipt.outcome.evidence.point, [Math.floor(x), lower, Math.floor(z)]);
  assert.deepEqual(archive[2].receipt.outcome.evidence.point, [272, 145, 272]);
  if (resume) assert.deepEqual(archive, resume.archivedQuest);
  report.archivedQuest = archive;
  report.stage = 'replay the first lifetime quest in the new stock life';
  await save();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  assert.deepEqual(await quest(1, 'completed', 1, 600000), report.completedQuest);
  assert.equal(await page.evaluate(() => window.__mythwroughtTest.duplicativeActor(2).quests ?? null), null);
  report.saved = await saveActiveLifetime();
  assert.ok((await page.reload({waitUntil: 'domcontentloaded'})).fromServiceWorker());
  report.reopened = await modeReady();
  assert.equal(report.reopened.temporal.revision, report.saved.revision);
  assert.deepEqual(await quest(1, 'completed', 1), report.completedQuest);
  assert.equal(await page.evaluate(() => window.__mythwroughtTest.duplicativeActor(2).quests ?? null), null);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await historicalBytes(), historical);
}

async function verifyFrontierChapterReplay() {
  const { name, suffix, completed, receipts, archive, recovered, receiptCount, itemId, priorStages = [] } = replayChapter;
  const questId = 'discovery:quest:frontier-survey-' + suffix;
  const expectedQuest = completed ? chapterReplay[completed] : chapterReplay.saved.actor.quests[questId];
  const expectedReceipts = receipts ? chapterReplay[receipts] : chapterReplay.recorded.map(row => row.receipt);
  const qualifiedStages = [`stock ${name} progression and offline recovery verified`, ...priorStages];
  assert.ok(qualifiedStages.includes(chapterReplay.stage));
  assert.ok(expectedQuest?.status === 'completed' && expectedReceipts.length === receiptCount);
  assert.equal(chapterReplay.seed, seed);
  await context.setOffline(true);
  assert.ok((await page.goto(stockUrl, { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.release, chapterReplay.release);
  const opened = await modeReady();
  assert.deepEqual(opened.temporal.original, chapterReplay.reopened.temporal.original);
  const accounts = (expected, timeout) => wait(({ questId, expected, itemId }) => {
    const game = window.__mythwroughtTest, life = game?.duplicativeStatus()?.player.id;
    const prior = game?.duplicativeActor(1), current = game?.duplicativeActor(2);
    const quest = prior?.quests?.[questId];
    return life === expected && quest?.status === 'completed' && (expected === 1 || current) &&
      { historical: quest, current: current?.quests?.[questId] ?? null,
        ...(itemId && { historicalItem: prior.inventory?.[itemId] ?? null, currentItem: current?.inventory?.[itemId] ?? null }) };
  }, { questId, expected, itemId }, timeout);
  const accountsAfterDeath = { historical: expectedQuest, current: null,
    ...(itemId && { historicalItem: { count: 1 }, currentItem: null }) };
  if (chapterResume) {
    assert.equal(chapterResume.stage, `play the sealed original ${name} outcomes`);
    assert.deepEqual([chapterResume.release, chapterResume.seed, chapterResume.mode], [report.release, seed, mode]);
    assert.deepEqual(chapterResume.errors, []);
    assert.equal(opened.temporal.revision, chapterResume.afterDeath.temporal.revision);
    assert.equal(opened.temporal.player.id, 2);
    assert.equal(opened.temporal.statistics.historicalLives, 1);
    for (const field of ['created', 'hostile', 'healthBeforeReset', 'afterDeath', 'crewReturn', 'crewLanding']) {
      if (Object.hasOwn(chapterResume, field)) report[field] = chapterResume[field];
    }
    report.resumedChapter = opened;
  } else {
    report.created = opened;
    assert.equal(opened.temporal.revision, chapterReplay.reopened.temporal.revision);
    assert.deepEqual(await accounts(1), accountsAfterDeath);
    if (crewGround) await returnFromNorthLift(crewGround, 'Crew', 'crewReturn', 'crewLanding');
    await combatDeath();
  }
  report[archive] = await readRecordedQuestRows(page, seed, questId, true);
  assert.deepEqual(report[archive].map(row => row.receipt), expectedReceipts);
  if (chapterResume) assert.deepEqual(report[archive], chapterResume[archive]);
  report.stage = `play the sealed original ${name} outcomes`;
  await save();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const replayStarted = performance.now();
  assert.deepEqual(await accounts(2, 1200000), accountsAfterDeath);
  report.playbackMilliseconds = Math.round(performance.now() - replayStarted);
  report.saved = await saveActiveLifetime();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  report.reopened = await modeReady();
  assert.equal(report.reopened.temporal.revision, report.saved.revision);
  report[recovered] = await accounts(2);
  assert.deepEqual(report[recovered], accountsAfterDeath);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await historicalBytes(), historical);
}

async function verifyBoundWedge() {
  const [ground, upper] = wedge;
  for (const course of wedge) assert.deepEqual([course.seed, course.generator], [seed, report.created.profile.generator]);
  assert.ok(ground.terrainAndPack2Exact && upper.unchanged);
  report.wedgeWalk = wedgeResume?.wedgeWalk ?? [];
  async function walk({ route, routeSha256, forward, reverse }) {
    assert.ok(forward.ok && reverse.ok);
    assert.equal(createHash('sha256').update(JSON.stringify(route)).digest('hex'), routeSha256);
    for (const point of overlandStops(route, [])) report.wedgeWalk.push({ point, reached: await walkStockStop(page, point, -.22) });
    await save();
  }
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const twig = 'artifice:material:dry-twig', shard = 'artifice:material:flint-shard';
  const item = 'artifice:tool:bound-wedge', slot = 'frontier-tool';
  report.wedgeHarvests = wedgeResume?.wedgeHarvests ?? [];
  async function gather(cell, height, item, count) {
    report.stage = 'harvest original Bound Wedge material at ' + cell.join(',');
    await save();
    await aimStockVoxel(page, cell, height);
    await page.locator('#dig').tap();
    await wait(({ item, count }) => window.__mythwroughtTest.duplicativeStatus()?.inventory[item] === count, { item, count });
    const accepted = (await readStockFrontierReceipts(page, seed, 1)).at(-1);
    assert.deepEqual([accepted.outcome.cell, accepted.outcome.itemId, accepted.outcome.quantity], [cell, item, 1]);
    report.wedgeHarvests.push(accepted);
    await save();
  }
  if (wedgeResume) {
    assert.equal(report.wedgeHarvests.length, 5);
    assert.deepEqual(await readStockFrontierReceipts(page, seed, 1), report.wedgeHarvests);
    const { pose } = report.resumedWedge;
    const leg = upper.legs.at(-1);
    const positionIndex = leg.route.findIndex(([x, feet, z]) => Math.abs(pose.feet - feet) < .05 &&
      Math.hypot(pose.x - x - .5, pose.z - z - .5) < .15);
    assert.ok(positionIndex >= 0, JSON.stringify(pose));
    for (const point of overlandStops(leg.route.slice(positionIndex), []))
      report.wedgeWalk.push({ point, reached: await walkStockStop(page, point, -.22) });
    const [x, feet, z] = leg.route.at(-1);
    report.wedgeAlternate = await walkStockStop(page, [x + .5, feet, z + 1.5], -.22);
    report.wedgePlant = await page.evaluate(cell => window.__mythwroughtTest.block(...cell), leg.cell);
    assert.equal(report.wedgePlant, GLEAMSTEP_RUSH_ID);
    await gather(leg.cell, .32, plantFiber, 2);
    await walkStockStop(page, [x + .5, feet, z + .5], -.22);
  } else {
    report.stage = 'walk to the original fallen bough';
    await walk(ground.legs[0]);
    await gather([38, 9, 94], .32, twig, 1);
    report.stage = 'walk to the original Gleamstep north vent';
    await walk(ground.legs[1]);
    const { x, z, lower, upper: height } = upper.vent;
    await walkStockStop(page, [x, lower, z], -.22);
    await page.evaluate(() => window.__mythwroughtTest.setOrientation(0, -.22));
    await page.keyboard.press('Space');
    await wait(height => window.__mythwroughtTest.m5ObservedPose().feet >= height - .04, height);
    await walkStockStop(page, [upper.exit[0] + .5, upper.exit[1], upper.exit[2] + .5], -.22);
    for (const [index, leg] of upper.legs.entries()) {
      await walk(leg);
      await gather(leg.cell, leg.aim[1] - leg.cell[1], index < 3 ? shard : plantFiber, index < 3 ? index + 1 : index - 2);
    }
  }
  report.stage = 'craft and equip Bound Wedge through the stock inventory';
  await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  const inventory = page.locator('#frontierInventory');
  await inventory.getByRole('button', { name: 'Craft Bound Wedge', exact: true }).tap();
  await inventory.getByText('1 × Bound Wedge', { exact: true }).waitFor();
  await inventory.getByRole('button', { name: 'Equip Bound Wedge', exact: true }).tap();
  const equipped = (life, archived) => wait(({ life, archived, item, slot }) => {
    const game = window.__mythwroughtTest, state = game?.duplicativeStatus();
    const owner = game?.duplicativeActor(1), current = game?.duplicativeActor(2);
    return state?.player.id === life && owner?.inventory[item]?.count === 1 && owner.equipment[slot]?.itemId === item &&
      (!archived || current) && { owner: owner.equipment, stock: owner.inventory,
        current: current?.equipment ?? null, currentStock: current?.inventory ?? null, at: state.statistics.currentTime };
  }, { life, archived, item, slot }, 1200000);
  report.equipped = await equipped(1, false);
  assert.deepEqual(report.equipped.stock, { [item]: { count: 1 } });
  assert.equal((await readStockFrontierReceipts(page, seed, 1)).at(-1).source, 'artifice:recipe:bound-wedge');
  await page.locator('#closeHelp').tap();
  report.savedEquipped = await saveActiveLifetime();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  assert.equal((await modeReady()).temporal.revision, report.savedEquipped.revision);
  assert.deepEqual((await equipped(1, false)).owner, { [slot]: { itemId: item } });
  await returnFromNorthLift(upper, 'Bound Wedge', 'wedgeReturn', 'wedgeLanding');
  await combatDeath();
  report.stage = 'replay Bound Wedge equipment after the stock death';
  await save();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  report.replayedEquipment = await equipped(2, true);
  assert.deepEqual(report.replayedEquipment.owner, report.equipped.owner);
  assert.deepEqual(report.replayedEquipment.stock, report.equipped.stock);
  assert.deepEqual([report.replayedEquipment.current, report.replayedEquipment.currentStock], [{}, {}]);
  report.saved = await saveActiveLifetime();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
  report.reopened = await modeReady();
  assert.equal(report.reopened.temporal.revision, report.saved.revision);
  const recovered = await equipped(2, true);
  for (const field of ['owner', 'stock', 'current', 'currentStock']) assert.deepEqual(recovered[field], report.replayedEquipment[field]);
  report.recoveredEquipment = recovered;
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await historicalBytes(), historical);
}

try {
  if (rushResume) {
    await context.setOffline(true);
    assert.ok((await page.goto(stockUrl, { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
    assert.equal(report.release, rushResume.release);
    report.created = rushResume.created;
    report.resumedRush = await modeReady();
    assert.equal(report.resumedRush.temporal.revision, rushResume.rushApproach.revision);
    assert.deepEqual(report.resumedRush.temporal.original, rushResume.rushApproach.original);
    assert.deepEqual(report.resumedRush.temporal.player, rushResume.rushApproach.player);
  } else if (chapterReplay) {
    await verifyFrontierChapterReplay();
  } else if (wedgeResume) {
    assert.equal(wedgeResume.seed, seed);
    assert.deepEqual(wedgeResume.errors, []);
    await context.setOffline(true);
    assert.ok((await page.goto(stockUrl, { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
    assert.equal(report.release, wedgeResume.release);
    report.created = wedgeResume.created;
    report.resumedWedge = await modeReady();
    assert.deepEqual(report.resumedWedge.temporal.original, report.created.temporal.original);
    assert.equal(report.resumedWedge.temporal.player.id, 1);
  } else if (resume && verifyWindcut) {
    await context.setOffline(true);
    assert.ok((await page.goto(stockUrl, { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), resume.release);
    const { errors, failure, status, ...recorded } = resume;
    Object.assign(report, recorded);
    report.resumedQuest = await modeReady();
    assert.deepEqual(report.resumedQuest.temporal.original, resume.created.temporal.original);
    assert.equal(report.resumedQuest.temporal.player.id, 2);
    assert.equal(report.resumedQuest.temporal.revision, resume.afterDeath.temporal.revision);
    assert.equal(report.resumedQuest.temporal.statistics.historicalLives, 1);
  } else if (resume) {
    await context.setOffline(true);
    assert.ok((await page.goto(stockUrl, { waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), resume.release);
    Object.assign(report, { release: resume.release, created: resume.created, firstWalk: resume.firstWalk,
      firstGather: resume.firstGather, hostile: resume.hostile, healthBeforeReset: resume.healthBeforeReset,
      confirmations: resume.confirmations });
    const resumed = await modeReady();
    assert.deepEqual(resumed.temporal.original, report.created.temporal.original);
    if (resumed.temporal.statistics.lifetime === 1) {
      const recovered = await wait(item => {
        const state = window.__mythwroughtTest.duplicativeStatus();
        return state.inventory[item] === 1 && state;
      }, plantFiber);
      assert.equal(recovered.revision, report.firstGather.revision);
      assert.deepEqual(recovered.inventory, report.firstGather.inventory);
      const { x, y, z } = report.firstGather.player.pose;
      assert.ok(Math.hypot(resumed.pose.x - x, resumed.pose.feet - y, resumed.pose.z - z) < .15);
      const receipt = await acceptedRush(1);
      if (resume.acceptedReceipts) assert.deepEqual(receipt, resume.acceptedReceipts[0]);
      report.firstGatherCold = { recovered, receipt };
      await combatDeath();
    } else {
      assert.equal(resumed.temporal.statistics.lifetime, 2);
      assert.equal(resumed.temporal.statistics.historicalLives, 1);
      assert.ok(report.healthBeforeReset);
      assert.ok(await page.evaluate(() => Boolean(window.__mythwroughtTest.duplicativeActor(1))));
      report.afterDeath = resumed;
    }
  } else {
    await page.addInitScript(({ selection, oldSlot, historical, occupied, seed, cached }) => {
      if (localStorage.getItem(selection) === null) {
        localStorage.setItem(selection, '179');
        localStorage.setItem(oldSlot, historical);
        for (const [key, bytes] of occupied) localStorage.setItem(key, bytes);
      } else if (!cached) return;
      const draw = crypto.getRandomValues.bind(crypto);
      let sampled = false;
      crypto.getRandomValues = values => {
        if (sampled || !(values instanceof Int32Array) || values.length !== 1) return draw(values);
        sampled = true;
        values[0] = seed;
        return values;
      };
    }, { selection: SELECTED_SEED_KEY, oldSlot: worldSlotKey(179), historical, occupied, seed, cached: Boolean(expectedInstalledRelease) });
    if (expectedInstalledRelease) await context.setOffline(true);
    const response = await page.goto(stockUrl, { waitUntil: 'domcontentloaded' });
    await wait(() => Boolean(window.__mythwroughtTest));
    report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
    if (verifyWindRide) assert.equal(report.release,windRideRelease);
    if (expectedInstalledRelease) {
      assert.ok(response.fromServiceWorker());
      assert.equal(report.release, expectedInstalledRelease);
      assert.ok(await page.evaluate(key => localStorage.getItem(key) === null, worldSlotKey(seed)), 'Use an unused seed in the copied stock profile');
    } else {
      assert.equal(await page.evaluate(async () => {
        const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
        return (await ensureM5OfflineCache()).supported;
      }), true);
    }
    await wait(() => Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    assert.equal(await historicalBytes(), historical);
    if (checkpointLifecycle) {
      report.stage = 'verify real IndexedDB checkpoint refusal and late upgrade while offline';
      await save();
      report.checkpointLifecycle = await readCheckpointLifecycle(page, seed);
      verifyCheckpointLifecycle(report.checkpointLifecycle);
      assert.equal(await historicalBytes(), historical);
    }
    report.stage = 'create through the stock New World menu while offline';
    await save();
    await page.locator('#menu').tap();
    const selection = page.getByLabel('New world mode');
    assert.deepEqual(await selection.locator('option').allTextContents(), ['Freeplay', 'RPG', 'Duplicative RPG']);
    assert.equal(await selection.inputValue(), 'rpg');
    await selection.selectOption(mode);
    await page.locator('#newWorld').tap();
    report.created = await modeReady();
    assert.equal(report.created.profile.seed, seed);
    assert.equal(report.confirmations.length, 1);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    assert.equal(await historicalBytes(), historical);
    assert.equal(report.created.flight.creativeEnabled, mode === 'freeplay');
    assert.equal(report.created.flight.active, false);
    if (mode === 'duplicative-rpg' && !rushGoal) report.physicalColumns = await verifyPhysicalColumns();
  }

  if (rushGoal) {
    await verifySingleRush();
  } else if (chapterReplay) {
    assert.equal(report.reopened.temporal.player.id, 2);
  } else if (wedge) {
    await verifyBoundWedge();
  } else if (verifyWindcut) {
    await verifyWindcutQuest();
  } else if (verifyWindRide) {
    await verifyColdWindRide();
  } else if (journey) {
    if (!resume) {
      report.firstGather = await walkToResource(1);
      await combatDeath();
    }
    assert.ok(report.afterDeath.temporal.statistics.discoveredColumns >= report.firstGather.statistics.discoveredColumns);
    assert.deepEqual(report.afterDeath.temporal.inventory, {});
    report.secondGather = await walkToResource(2);
    assert.ok(report.secondGather.statistics.currentTime < report.firstGather.statistics.currentTime);
    const bothAcquisitions = () => wait(item => {
      const game = window.__mythwroughtTest;
      const past = game?.duplicativeActor(1), current = game?.duplicativeActor(2);
      return past?.inventory[item]?.count === 1 && current?.inventory[item]?.count === 1 && { past, current };
    }, plantFiber);
    report.both = await bothAcquisitions();
    report.acceptedReceipts = await Promise.all([1, 2].map(acceptedRush));
    report.stage = 'save and reopen both accepted original acquisitions';
    report.saved = await saveActiveLifetime();
    await save();
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.reopened = await modeReady();
    assert.equal(report.reopened.temporal.revision, report.saved.revision);
    assert.deepEqual(report.reopened.temporal.original, report.saved.original);
    report.recoveredAcquisitions = await bothAcquisitions();
    assert.deepEqual(await Promise.all([1, 2].map(acceptedRush)), report.acceptedReceipts);
    for (const actor of ['past','current'])
      assert.deepEqual(report.recoveredAcquisitions[actor].inventory, report.both[actor].inventory);
    assert.equal(await historicalBytes(), historical);
  } else if (verifyBuild) {
    await verifyConstruction();
  } else if (verifyHealth) {
    await verifyDurableHealth();
  } else if (mode === 'duplicative-rpg') {
    report.stage = 'verify stock temporal admission, movement and offline recovery';
    await save();
    const initial = report.created.temporal;
    assert.equal(initial.statistics.materializedColumns, 9);
    assert.equal(initial.statistics.historicalLives, 0);
    assert.equal(await page.evaluate(({ x, y, z }) => window.__mythwroughtTest.block(Math.floor(x) + 2, Math.floor(y) - 1, Math.floor(z)),
      initial.player.pose), 0);
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    await page.locator('#miniMapButton').tap();
    await page.getByText('DISCOVERED COLUMNS', { exact: true }).waitFor();
    await page.locator('#closeExploration').tap();
    await page.keyboard.down('w');
    try {
      await wait(x => window.__mythwroughtTest?.duplicativeStatus()?.statistics.materializedColumns > 9 &&
        window.__mythwroughtTest.m5ObservedPose().z < x -.75, initial.player.pose.z);
    } finally { await page.keyboard.up('w'); }
    report.saved = await saveActiveLifetime();
    assert.ok(report.saved.revision > initial.revision);
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.reopened = await modeReady();
    assert.equal(report.reopened.temporal.revision, report.saved.revision);
    assert.deepEqual(report.reopened.temporal.original, report.saved.original);
    assert.ok(report.reopened.temporal.statistics.discoveredColumns >= report.saved.statistics.discoveredColumns);
    assert.equal(await historicalBytes(), historical);
    if (damageFixture === 'goblin') {
      await combatDeath();
      assert.equal(report.afterDeath.temporal.statistics.discoveredColumns, report.saved.statistics.discoveredColumns);
    }
  } else {
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker());
    report.reopened = await modeReady();
    assert.equal(report.reopened.profile.seed, seed);
    assert.equal(report.reopened.flight.creativeEnabled, mode === 'freeplay');
    assert.equal(await historicalBytes(), historical);
  }
  assert.deepEqual(report.errors, []);
  report.stage = rushGoal === 'approach' ? 'stock original rush approach saved without gathering' :
    rushGoal === 'acquire' ? 'stock original rush acquisition, receipts and offline voxel recovery verified' :
    rushGoal === 'recover' ? 'stock original rush recovered its exact pending receipt once through two offline boots' :
    chapterReplay ? `stock ${replayChapter.name} historical outcomes and offline recovery verified` :
    wedge ? 'stock Bound Wedge gathering, equipment and historical recovery verified' :
    hollow ? 'stock Under the Crown progression and offline recovery verified' :
    verifyWindcut ? 'stock Windcut quest, historical quest progression and offline recovery verified' :
    verifyWindRide ? 'original stock Windcut ascent and descent recovered mid-ride offline' :
    journey ? 'stock original gathering, health death, duplicate owner outcomes and offline recovery verified' :
    abortAction ? 'interrupted construction checkpoint recovered and retried offline' :
      buildReplay ? 'stock current and historical construction and removal recovered offline' :
        verifyBuild ? 'stock construction and removal recovered offline' :
        verifyHealth ? 'stock damage and death recovered through the lifetime checkpoint offline' :
          'stock mode creation, installed cold reload and original save preservation verified';
} catch (error) {
  report.failure = error.message;
  report.status = await page.locator('#status').textContent({ timeout: 1000 }).catch(() => null);
  if (verifyWindcut || chapterReplay || wedge) report.replayDiagnostic = await page.evaluate(() => ({
    temporal: window.__mythwroughtTest?.duplicativeStatus(), historical: window.__mythwroughtTest?.duplicativeActor(1),
    menuOpen: Boolean(document.querySelector('#closeHelp')?.getClientRects().length),
  })).catch(() => null);
  throw error;
} finally {
  await save();
  await context.close();
}
