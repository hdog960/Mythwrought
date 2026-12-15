import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp, lstat, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve, sep} from 'node:path';
import {worldSlotKey} from '../src/seeds.mjs';
import {needlewalkRegisterLedger} from '../src/duplicative-rpg/needlewalk-register-projection.mjs';
import {overlandStops, walkStockStopBatch} from './helpers/aetherwilds-stock-walk.mjs';
import {readOriginalNeedlewatchCourse} from './helpers/duplicative-rpg-v93-needlewatch-course.mjs';
import {readStockFrontierReceipts} from './helpers/duplicative-rpg-stock-receipts.mjs';

const [mode, input, end = '6'] = process.argv.slice(2);
const recoverCrew = mode === '--recover-crew';
assert.ok(mode === '--preflight' && !input || mode === '--resume' && input && /^[1-7]$/.test(end) || recoverCrew && input && end === '4');
const through = Number(end);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const course = await readOriginalNeedlewatchCourse();
const {seed, generator, original, phases, vent, gleamstep, crown, ground, branch, groundJunction,
  ravineApproach, crew, marker, reader, relay, hollowAim, vestibule, vault, panelBlocks, register} = course;
const provenance = {seed, generator, chapters: phases.map(({name}) => name), gleamstep,
  sourceHarvests: [crew.length, marker.twig.length + marker.flintAndFiber.length + marker.slate.length,
    reader.lichen.length + reader.twigShelf.length + reader.twigOutlier.length + reader.glass.length]};
const {VEILREACH_ORIGIN: origin, DUPLICATIVE_KITE_MANIFEST: manifestSha256, DUPLICATIVE_KITE_RELEASE: release,
  DUPLICATIVE_KITE_BUILD: build, DUPLICATIVE_READING_SOURCE_PROFILE: sourceDirectory,
  DUPLICATIVE_READING_PROFILE: directory, DUPLICATIVE_READING_REPORT: output, CHROMIUM_EXECUTABLE_PATH: executablePath} = process.env;
if (mode === '--preflight' && !origin) {
  console.log(JSON.stringify(provenance));
  process.exit(0);
}
assert.match(origin ?? '', /^http:\/\/(127\.0\.0\.1|localhost):\d+\/$/);
assert.match(manifestSha256 ?? '', /^[a-f0-9]{64}$/);
assert.ok(release && build);
async function fetchBytes(file) {
  const response = await fetch(new URL(file, origin), {signal: AbortSignal.timeout(15000)});
  assert.ok(response.ok, `${file}: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}
const manifestBytes = await fetchBytes('nonblock-stage-assets.json');
assert.equal(digest(manifestBytes), manifestSha256);
const manifest = JSON.parse(manifestBytes);
assert.equal(manifest.version, build);
const checkedAssets = ['./src/main.mjs', './src/duplicative-rpg/stock-world.mjs', './src/duplicative-rpg/checkpoint-store.mjs',
  './src/veilreach-expansion/frontier-quests.mjs', './src/age-of-integration/windcut-survey-adventure.mjs',
  './src/veilreach-expansion/gleamstep-harvest.mjs', './src/veilreach-expansion/windcut-lift.mjs',
  './src/age-of-integration/needlewalk-register.mjs', './src/duplicative-rpg/needlewalk-register-projection.mjs',
  './src/age-of-integration/needlewalk-vault-traps.mjs'];
await Promise.all(checkedAssets.map(async file => assert.equal(digest(await fetchBytes(file)), manifest.assets[file], file)));
const [shell, worker] = await Promise.all(['index.html', 'sw-m5.js'].map(fetchBytes));
assert.ok(shell.toString().includes(`name="mythwrought-release" data-mw-release="${release}" content="${release}"`));
assert.ok(worker.toString().includes(`const CACHE_NAME=CACHE_PREFIX+'${release}'`));
if (mode === '--preflight') {
  console.log(JSON.stringify({...provenance, origin, release, build, manifestSha256, checkedAssets}));
  process.exit(0);
}

assert.ok(sourceDirectory && directory && output, 'Supply a closed prior profile, fresh profile path and fresh report path');
const priorBytes = await readFile(input), upstream = JSON.parse(priorBytes);
if (upstream.continuation) {
  assert.ok(upstream.pass && upstream.stage === 'same-origin Needlewatch upgrade and independent offline recovery verified');
  assert.deepEqual(upstream.coldRestart, upstream.before.state);
  assert.deepEqual(upstream.upgrade.state, upstream.before.state);
}
const previous = upstream.continuation ?? upstream;
assert.ok(previous.saved);
if (recoverCrew) {
  assert.ok(!previous.pass && previous.stage === phases[3].name && previous.failure && previous.pose?.onGround);
  assert.equal(previous.completed.length, 3);
} else {
  assert.ok(previous.pass && previous.recovered);
  assert.deepEqual(previous.saved, previous.recovered);
}
assert.deepEqual([previous.seed, previous.generator, previous.origin, previous.release, previous.build, previous.manifestSha256],
  [seed, generator, origin, release, build, manifestSha256]);
const from = previous.completed?.length ?? 0;
assert.ok(from < through && from >= 0);
if (from === 0) {
  assert.equal(previous.saved.head.revision, 7);
  assert.equal(previous.saved.head.lives, 0);
  assert.equal(previous.saved.recorded.length, 2);
  assert.deepEqual(previous.saved.edits, []);
  assert.deepEqual(JSON.parse(previous.saved.ledger).receipts.map(row => row.request.source),
    Array(2).fill('harvest:foraging:windcut-kite-molt'));
}
const sourcePath = resolve(sourceDirectory), targetPath = resolve(directory), reportPath = resolve(output);
assert.ok(sourcePath.toLowerCase() !== targetPath.toLowerCase() &&
  !targetPath.toLowerCase().startsWith(sourcePath.toLowerCase() + sep) &&
  !reportPath.toLowerCase().startsWith(sourcePath.toLowerCase() + sep));
assert.ok((await lstat(sourcePath)).isDirectory());
await assert.rejects(lstat(targetPath), {code: 'ENOENT'}, 'Never overwrite a previous profile');
const report = {...provenance, origin, release, build, manifestSha256, checkedAssets, from, through,
  resumedFromSha256: digest(priorBytes), completed: previous.completed ?? [], errors: [], confirmations: [],
  stage: 'copy the closed same-origin stock profile', pass: false, steps: [], movementMs: 0, ...(recoverCrew && {recoverCrew})};
const save = (flag = 'w') => writeFile(output, JSON.stringify(report, null, 2) + '\n', {flag});
await save('wx');
await cp(sourcePath, targetPath, {recursive: true, errorOnExist: true, force: false});

const {chromium} = createRequire(import.meta.url)('playwright');
const started = performance.now();
const movementBudget = 35 * 60 * 1000;
const url = new URL('?alpha-preview&frontier-botany=windfold-needlewalk', origin).href;
const legacySlots = [179, 180, -743, 19, -88, 27051, 27193].map(seed =>
  [worldSlotKey(seed), JSON.stringify({schema: 1, seed, edits: []})]);
let context, page;
const interrupt = signal => {
  report.failure ??= 'Interrupted by ' + signal;
  void context?.close().catch(() => {});
};
process.once('SIGINT', interrupt);
process.once('SIGTERM', interrupt);
const wait = (predicate, arg, timeout = 120000) => page.waitForFunction(predicate, arg, {timeout, polling: 100})
  .then(handle => handle.jsonValue());
const pose = () => page.evaluate(() => window.__mythwroughtTest?.m5ObservedPose());
const ready = () => wait(({seed, generator}) => {
  const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile(), temporal = game?.duplicativeStatus();
  const actor = game?.duplicativeActor(1), pose = game?.m5ObservedPose();
  return !navigator.onLine && document.querySelector('#scene')?.dataset.gameMode === 'duplicative-rpg' &&
    profile?.seed === seed && profile.generator === generator && temporal?.player.id === 1 && !temporal.paused &&
    !temporal.replayBacklog && pose?.onGround && !pose.creative && {temporal, actor, pose};
}, {seed, generator});
const legacy = () => page.evaluate(keys => keys.map(key => [key, localStorage.getItem(key)]), legacySlots.map(([key]) => key));
const journal = () => page.getByRole('dialog', {name: /^(?:The First Ascent|Adventure Journal)$/});
async function openJournal() {
  const closeSettings = page.locator('#closeHelp');
  if (await closeSettings.isVisible()) await closeSettings.tap();
  await page.getByRole('button', {name: 'Adventure Journal', exact: true}).tap();
  await journal().waitFor();
}
const closeJournal = () => journal().getByRole('button', {name: 'Close', exact: true}).tap();
const progress = (phase, status, stage) => wait(({id, status, stage}) => {
  const game = window.__mythwroughtTest, value = game?.duplicativeActor(1)?.quests[id];
  return value?.status === status && value.stage === stage && !game.duplicativeStatus().replayBacklog && value;
}, {id: phase.id, status, stage});
const journalButton = (verb, title) => journal().getByRole('button', {name: `${verb} ${title}`, exact: true});
const journalStatus = (phase, status) => journal().getByRole('article')
  .filter({has: page.getByRole('heading', {name: phase.name, exact: true})})
  .getByText(status, {exact: true}).waitFor();
const inventory = () => page.locator('#frontierInventory');
const gatherRows = () => rows('frontier-survival-v1');
const rows = scope => readStockFrontierReceipts(page, seed, 1, scope, true);
async function openBrowser() {
  assert.ok(!report.failure, report.failure);
  context = await chromium.launchPersistentContext(targetPath, {executablePath, offline: true,
    viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true});
  assert.ok(!report.failure, report.failure);
  page = context.pages()[0] ?? await context.newPage();
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.setDefaultTimeout(120000);
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Browser renderer crashed'));
  page.on('console', message => {
    if (message.type() === 'error' && /webgl/i.test(message.text())) report.errors.push(message.text());
  });
  page.on('dialog', dialog => {
    report.confirmations.push(dialog.message());
    void dialog.dismiss();
  });
  const cdp = await context.newCDPSession(page);
  const version = await cdp.send('Browser.getVersion');
  await cdp.detach();
  const response = await page.goto(url, {waitUntil: 'domcontentloaded'});
  assert.ok(response?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  assert.ok(await page.evaluate(name => caches.has(name), 'mythwrought-m5-shell-' + release));
  await ready();
  return version;
}
async function openAdvanced() {
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
}
async function saveLife() {
  await openAdvanced();
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', {exact: true}).waitFor();
  return ready();
}
async function begin(phase, alreadyCrafted = false) {
  await openJournal();
  await journalButton('Begin', phase.name).tap();
  await journalStatus(phase, 'active');
  const [accepted] = await rows(phase.scope);
  assert.deepEqual([accepted.source, accepted.claim, accepted.revision], ['adventure:quest:accept', phase.id, 1]);
  await closeJournal();
  return progress(phase, 'active', alreadyCrafted ? 1 : 0);
}
async function complete(phase) {
  await progress(phase, 'ready', phase.stage);
  await openJournal();
  await journalButton('Complete', phase.name).tap();
  await journalStatus(phase, 'completed');
  await closeJournal();
  return progress(phase, 'completed', phase.stage);
}
const centers = route => route.map(([x, feet, z]) => [x + .5, feet, z + .5]);
const point = ({x, lower, z}) => [x, lower, z];
const groundStops = route => overlandStops(route, [], true);
async function walk(name, targets) {
  const step = {name, stops: []};
  report.steps.push(step);
  for (let index = 0; index < targets.length; index += 24) {
    const expected = targets.slice(index, index + 24), last = performance.now();
    assert.ok(report.movementMs < movementBudget, 'Installed route exceeded its movement budget');
    const batch = await walkStockStopBatch(page, expected, -.22, movementBudget - report.movementMs);
    report.movementMs += performance.now() - last;
    step.stops.push(...batch.completed);
    if (batch.blocked) step.refusal = batch.blocked;
    await save();
    assert.ok(!batch.blocked && batch.completed.length === expected.length, JSON.stringify(batch.blocked));
  }
}
const airInput = yaw => page.evaluate(yaw => {
  document.activeElement?.blur();
  window.__mythwroughtTest.setOrientation(yaw, -.22);
}, yaw);
async function rise(from, yaw = 0) {
  await airInput(yaw);
  await page.keyboard.press('Space');
  return wait(({x, z, upper}) => {
    const pose = window.__mythwroughtTest.m5ObservedPose();
    return pose.feet >= upper - .002 && Math.hypot(pose.x - x, pose.z - z) < .32 && pose;
  }, from);
}
async function descend(to, atOppositeRim = false) {
  const current = await pose();
  await airInput(Math.atan2(to.x - current.x, to.z - current.z));
  await page.keyboard.down('w');
  let arrival;
  try {
    arrival = await page.evaluate(({to: {x, z, upper}, atOppositeRim}) => new Promise(resolve => {
      const game = window.__mythwroughtTest, start = performance.now();
      const deadline = start + (atOppositeRim ? 150000 : 30000);
      let closest = Infinity, lastProgress = start;
      function observe() {
        const p = game.m5ObservedPose(), dx = x - p.x, dz = z - p.z, range = Math.hypot(dx, dz);
        const arrived = range < .16, now = performance.now();
        let refusal;
        if (!atOppositeRim) {
          if (range < closest - .01) {
            closest = range;
            lastProgress = now;
          }
          if (!arrived && p.feet < upper - 1.25 && range > .32) refusal = 'left the original vent rim';
          if (!arrived && now - lastProgress > 4000) refusal ??= 'did not converge on the original vent';
          if (!arrived && !refusal) game.setOrientation(Math.atan2(dx, dz), -.22);
        }
        if (!arrived && !refusal && now < deadline) return requestAnimationFrame(observe);
        document.dispatchEvent(new KeyboardEvent('keyup', {key: 'w', code: 'KeyW', bubbles: true}));
        const atRim = arrived && Math.abs(p.feet - upper) < .4;
        if (atOppositeRim && atRim) {
          // Crossing evidence requires the stock Space input on the frame that reaches the opposite lip.
          for (const type of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(type, {key: ' ', code: 'Space', bubbles: true}));
        }
        resolve({arrived, atRim, pose: p, ...(!atOppositeRim && {closest, refusal: arrived ? null : refusal ?? 'vent approach timed out'})});
      }
      requestAnimationFrame(observe);
    }), {to, atOppositeRim});
  } finally { await page.keyboard.up('w'); }
  const step = {name: 'descend original updraft', to, arrival, attempts: []};
  report.steps.push(step);
  await save();
  assert.ok(arrival.arrived && (!atOppositeRim || arrival.atRim), JSON.stringify(step));
  if (!atOppositeRim) {
    if ((await pose()).feet < to.upper - .4) {
      await page.keyboard.press('Space');
      await wait(upper => window.__mythwroughtTest.m5ObservedPose().feet > upper - .04, to.upper);
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.keyboard.press('Space');
      try {
        step.attempts.push(await wait(upper => {
          const p = window.__mythwroughtTest.m5ObservedPose();
          return p.feet < upper - .5 && p;
        }, to.upper, 12000));
        break;
      } catch (error) {
        step.attempts.push({refusal: error.message, pose: await pose()});
        await save();
        if (error.name !== 'TimeoutError' || attempt === 2) throw error;
      }
    }
  }
  step.landing = await wait(({x, lower, z}) => {
    const p = window.__mythwroughtTest.m5ObservedPose();
    return p.onGround && !p.creative && Math.abs(p.feet - lower) < .03 && Math.hypot(p.x - x, p.z - z) < .32 && p;
  }, to);
  await save();
}
async function aim(aim) {
  await page.evaluate(([x, y, z]) => {
    const game = window.__mythwroughtTest, p = game.m5ObservedPose(), dx = x - p.x, dz = z - p.z;
    game.setOrientation(Math.atan2(dx, dz), Math.atan2(y - p.feet - 1.55, Math.hypot(dx, dz)));
  }, aim);
}
async function gather(legs) {
  for (const {route, cell, aim: target} of legs) {
    await walk('approach original gathering target ' + cell.join(','), centers(route));
    const before = await gatherRows();
    await aim(target);
    await wait(cell => document.querySelector('#scene').dataset.targetBlock === cell.join(','), cell);
    await page.locator('#dig').tap();
    await wait(cell => window.__mythwroughtTest.block(...cell) === 0 &&
      !window.__mythwroughtTest.duplicativeStatus().replayBacklog, cell);
    const after = await gatherRows();
    assert.deepEqual(after.slice(0, -1), before);
    const receipt = after.at(-1);
    assert.deepEqual(receipt.outcome.cell, cell);
    assert.equal(receipt.revision, before.length + 1);
    report.steps.push({name: 'gather original material', receipt});
    await save();
  }
}
async function craft(recipe, label) {
  const before = await gatherRows();
  await openAdvanced();
  await inventory().getByRole('button', {name: 'Craft ' + label, exact: true}).tap();
  await inventory().getByText('Crafted ' + label + '.', {exact: true}).waitFor();
  await page.locator('#closeHelp').tap();
  await ready();
  const after = await gatherRows(), receipt = after.at(-1);
  assert.deepEqual(after.slice(0, -1), before);
  assert.equal(receipt.source, 'artifice:recipe:' + recipe);
  assert.equal(receipt.revision, before.length + 1);
  report.steps.push({name: 'stock handcraft', receipt});
  await save();
  return receipt;
}
const north = gleamstep[0], sill = [272.5, 145, 272.5], spur = [219.5, 145, 272.5];
const hollow = [sill, [272.5, 145, 265.35], [287.35, 145, 265.35], [287.35, 145, 272.35],
  [289.5, 145, 272.35], [289.5, 145, 275.5]];
const expectedOriginal = (key, live, extraRevisions = 0) => {
  assert.equal(live.source, key.request.source);
  assert.equal(live.revision, key.revision + extraRevisions);
  assert.equal(JSON.parse(live.request.evidence).elapsedTicks, JSON.parse(key.request.evidence).elapsedTicks);
  assert.deepEqual(live.outcome, {...JSON.parse(key.outcome), inventoryRevision: live.revision});
};
function expectedCrewReceipts(before, cordage) {
  const expected = structuredClone(original.crewCordage.receipts);
  expected[0].outcome.before += before;
  for (const row of expected.slice(1, 5)) row.outcome.revision += before;
  expected[4].claim = expected[4].outcome.claim = cordage.claim;
  return expected.map(({claim, outcome}) => [claim, outcome]);
}
async function returnToWindcut() {
  await descend(north);
  await walk('reverse the original lower Gleamstep and Windcut approach', groundStops(ravineApproach.toReversed()));
  await walk('stand in the original Windcut launch', [point(vent)]);
  await rise(vent);
  await walk('cross the Windcut crown', centers(crown));
}
async function lowerTwig() {
  await descend(vent);
  await walk('reverse the original lower Windcut branch', groundStops(branch.toReversed()));
  await walk('return to the original lower twig shelf', groundStops(ground[1].slice(0, groundJunction + 1).toReversed()));
}
async function riseFromTwig() {
  await walk('walk from the lower twig shelf to north Gleamstep', [...groundStops(ground[1]), point(north)]);
  await rise(north);
}
async function reverseLegs(name, legs) {
  for (const {route} of legs.toReversed()) await walk(name, centers(route.toReversed().slice(1)));
}
const panelState = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), vault.hiddenPanel);
const registerState = () => page.evaluate(() => window.__mythwroughtTest.needlewalkRegisterState());
const trapWitness = (phase, cycle) => wait(({phase, cycle}) => {
  const value = window.__mythwroughtTest.needlewalkTrapStatus();
  return value?.id === 'trap:counterweight-crossing' && value.phase === phase && value.cycle === cycle && value;
}, {phase, cycle}, 8000);
const registerOutcome = ({request, claim, revision, outcome}) =>
  ({source: request.source, claim, revision, outcome: typeof outcome === 'string' ? JSON.parse(outcome) : outcome});
const phaseRuns = [
  async phase => {
    await begin(phase);
    await descend(vent);
    await progress(phase, 'active', 1);
    await rise(vent);
    await walk('stand at the original Windcut sill', centers(crown));
    return original.firstAscent.receipts;
  },
  async phase => {
    await begin(phase);
    await walk('enter the original Crown passage', hollow.slice(0, 4));
    await progress(phase, 'active', 1);
    await walk('approach the original Hollow Lanterncap', hollow.slice(4));
    await aim(hollowAim);
    await page.getByRole('button', {name: 'Examine Hollow Lanterncap', exact: true}).tap();
    return original.underCrown.receipts;
  },
  async phase => {
    await begin(phase);
    await walk('leave the original Hollow passage', hollow.toReversed());
    await walk('return across the crown', centers(crown.toReversed()));
    await descend(vent);
    await walk('walk the original surface between Windcut and Gleamstep', [...groundStops(ravineApproach), point(north)]);
    for (const [index, from] of gleamstep.entries()) {
      await rise(from, index === 0 ? 0 : Math.PI);
      await descend(gleamstep[1 - index], true);
      await progress(phase, index === 0 ? 'active' : 'ready', 1);
    }
    return original.returnRoute.receipts;
  },
  async phase => {
    await begin(phase);
    const before = (await gatherRows()).length;
    assert.equal(before, 2);
    await rise(north);
    await gather(crew);
    const cordage = await craft('cordage', 'Cordage');
    return expectedCrewReceipts(before, cordage);
  },
  async phase => {
    await begin(phase);
    await reverseLegs('reverse the original crew gathering trail', crew);
    await returnToWindcut();
    await walk('enter the original Needlewatch spur and sighting line', [spur, ...centers(relay)]);
    await progress(phase, 'active', 1);
    const before = (await gatherRows()).length;
    await walk('return from the original sighting line to the crown', [...centers(relay.toReversed()), spur, sill, ...centers(crown.toReversed())]);
    await lowerTwig();
    await gather(marker.twig);
    await riseFromTwig();
    await gather(marker.flintAndFiber);
    await craft('bound-wedge', 'Bound Wedge');
    await openAdvanced();
    await inventory().getByRole('button', {name: 'Equip Bound Wedge', exact: true}).tap();
    await inventory().getByRole('button', {name: 'Unequip Bound Wedge', exact: true}).waitFor();
    await page.locator('#closeHelp').tap();
    await craft('flint-flake', 'Flint Flake');
    await walk('return to the original Gleamstep upper exit', centers(marker.upperExit.route));
    await returnToWindcut();
    await gather(marker.slate);
    const plates = await craft('frontier-split-slate-marks', 'Survey Marker Plates');
    expectedOriginal(original.returnMark.sourceReceipt, plates, 2);
    const expected = original.returnMark.receipts.map(({claim, outcome}) => [claim, JSON.parse(outcome)]);
    assert.equal(before, expected[1][1].before + 2);
    expected[1][1].before = before;
    Object.assign(expected[2][1], {claim: plates.claim, revision: plates.revision});
    return expected;
  },
  async phase => {
    const quill = 'artifice:material:frontier-molted-kite-quill';
    assert.equal((await ready()).actor.inventory[quill]?.count, 2);
    await reverseLegs('reverse the exact slate courses', marker.slate);
    await gather(reader.lichen);
    await reverseLegs('return from original lichen', reader.lichen);
    await walk('return to the upper Windcut column', [centers(crown)[0]]);
    await lowerTwig();
    await gather(reader.twigShelf);
    await reverseLegs('return to the lower twig shelf', reader.twigShelf);
    await walk('return to the original overworld spawn', groundStops(ground[0].toReversed()));
    await gather(reader.twigOutlier);
    await reverseLegs('return from the original thorn scrub', reader.twigOutlier);
    await walk('pass the original lower twig shelf', groundStops(ground[0]));
    await riseFromTwig();
    await gather(reader.glass);
    for (const [recipe, label] of [['wooden-peg', 'Wooden Peg'], ['frontier-kite-vane', 'Vane Fletching'],
      ['stone-grit', 'Stone Grit'], ['frontier-cut-wind-window', 'Rime Sight Window'], ['frontier-lichen-dye', 'Lichen Mordant'],
      ['splitwood-slat', 'Splitwood Slat']]) await craft(recipe, label);
    const windReader = await craft('frontier-wind-reader', 'Wind Reader');
    expectedOriginal(original.readingNeedle.originalReader, windReader);
    await begin(phase, true);
    await walk('return to the original Gleamstep upper exit', centers(reader.upperExit.route));
    await returnToWindcut();
    const [x, feet, z] = vestibule;
    await walk('descend the original Survey Vault stair', [spur, [x + .5, feet, z + .6]]);
    const expected = original.readingNeedle.receipts.map(({claim, outcome}) => [claim, JSON.parse(outcome)]);
    Object.assign(expected[1][1], {claim: windReader.claim, revision: windReader.revision});
    return expected;
  },
  async phase => {
    await begin(phase);
    assert.deepEqual(await panelState(), panelBlocks);
    const [vaultX, , vaultZ] = vestibule;
    const [, firstFeet, firstZ] = JSON.parse(register[0].request.evidence).body;
    await walk('enter the original Wind Register gallery', [[vaultX + .5, firstFeet, firstZ]]);
    for (const row of register.slice(0, 6)) {
      const {body, station} = JSON.parse(row.request.evidence);
      const index = vault.puzzle.stations.findIndex(({id}) => id === station);
      assert.ok(index >= 0);
      await walk('approach original register dial ' + station, [body]);
      await page.getByRole('button', {name: `Turn ${station} dial · ${vault.puzzle.clues[index]}`, exact: true}).tap();
      await wait(revision => window.__mythwroughtTest.needlewalkRegisterState()?.progress.revision === revision, row.revision);
    }
    assert.deepEqual((await registerState()).progress.dials, vault.puzzle.target);
    await page.getByRole('button', {name: 'Inspect Wind Register', exact: true}).tap();
    await progress(phase, 'active', 1);
    const [doorX, doorFeet, doorZ] = vault.hiddenDoor;
    const left = [doorX + 2.5, doorFeet, doorZ - .5];
    await walk('approach the original counterweight from the safe side', [[vaultX + .5, doorFeet, (await pose()).z],
      [vaultX + .5, doorFeet, vaultZ + .5], [doorX + 2.5, doorFeet, vaultZ + .5], left]);
    const ready = await trapWitness('ready', 0);
    await walk('cross the authenticated trap warning edge', [[doorX + 1.83, doorFeet, doorZ - .5]]);
    const warning = await trapWitness('warning', 1);
    await walk('step clear before the counterweight drops', [left]);
    const cooldown = await trapWitness('cooldown', 1);
    report.trap = {ready, warning, cooldown};
    await walk('reach the original sealed panel control', [[doorX + .5, doorFeet, doorZ - .5]]);
    assert.deepEqual(await panelState(), panelBlocks);
    await page.getByRole('button', {name: 'Open concealed stone panel', exact: true}).tap();
    await wait(cells => cells.every(cell => window.__mythwroughtTest.block(...cell) === 0), vault.hiddenPanel);
    const actual = await rows(vault.sourceVersion);
    assert.deepEqual(actual.map(registerOutcome), register.map(registerOutcome));
    const expected = original.sealedRegister.receipts.map(({claim, outcome}) => [claim, JSON.parse(outcome)]);
    await walk('enter the original False Sounding chamber', centers([expected[2][1].point]));
    return expected;
  },
];

async function checkpointProof(prefixClock) {
  return page.evaluate(async ({seed, quests, registerLedger, prefixClock}) => {
    const [{openCheckpointStore}, {LifetimeRecording, LifetimeWriter}] = await Promise.all([
      import('/src/duplicative-rpg/checkpoint-store.mjs'), import('/src/duplicative-rpg/recording.mjs'),
    ]);
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1', {existingOnly: true});
    let data;
    try { data = await store.load(String(seed)); }
    finally { store.close(); }
    const {revision, state, runtime} = data;
    const questRows = {}, edits = [], gathering = [], register = [];
    const prefix = prefixClock === undefined ? null : new LifetimeWriter(state.active.id);
    const boundaryPrefixes = [];
    const cursor = new LifetimeRecording(state.active, false).cursor();
    for (let row; (row = cursor.read());) {
      if (prefix) {
        if (row.at >= prefixClock && !boundaryPrefixes.length) boundaryPrefixes.push(prefix.snapshot().data);
        if (row.at <= prefixClock) prefix.append(row);
        if (row.at === prefixClock) boundaryPrefixes.push(prefix.snapshot().data);
      }
      if (quests.includes(row.receipt?.outcome?.questId)) (questRows[row.receipt.outcome.questId] ??= []).push(row);
      if (row.receipt?.operation === 'base-voxel') edits.push(row);
      if (row.receipt?.provenance?.ledger === 'gi2:frontier-gathering') gathering.push(row);
      if (row.receipt?.provenance?.ledger === registerLedger) register.push(row);
    }
    if (prefix && !boundaryPrefixes.length) boundaryPrefixes.push(prefix.snapshot().data);
    const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    return {head: {revision, identity: state.identity, clock: state.clock, lives: state.lives, runtime, sha: await digest(state.active.data)},
      questRows, edits, gatheringRecording: gathering, ...(register.length && {registerRecording: register}),
      ...(prefix && {prefixShas: await Promise.all(boundaryPrefixes.map(digest))})};
  }, {seed, quests: phases.map(({id}) => id), registerLedger: needlewalkRegisterLedger, prefixClock});
}
const provenanceTuple = ({source, claim, revision}) => [source, claim, revision];
async function verifyStorage(count) {
  const {actor: {quests, inventory, equipment}, temporal} = await ready(), proof = await checkpointProof();
  assert.deepEqual([proof.head.revision, proof.head.identity, proof.head.lives, proof.head.runtime.pending],
    [temporal.revision, temporal.original, 0, null]);
  assert.equal(proof.head.runtime.health, 100);
  assert.deepEqual(await legacy(), legacySlots);
  const gathering = await gatherRows(), journal = {};
  assert.deepEqual(proof.gatheringRecording.map(row => provenanceTuple(row.receipt.provenance)), gathering.map(provenanceTuple));
  assert.deepEqual(proof.edits.map(row => row.receipt.outcome.cell), gathering.flatMap(({outcome}) => outcome.cell ? [outcome.cell] : []));
  for (const phase of phases.slice(0, count)) {
    journal[phase.id] = await rows(phase.scope);
    assert.deepEqual(proof.questRows[phase.id].map(row => provenanceTuple(row.receipt.provenance)), journal[phase.id].map(provenanceTuple));
    assert.ok(proof.questRows[phase.id].every(row => row.receipt.provenance.ledger === 'gi2:' + phase.scope));
    assert.deepEqual(quests[phase.id], report.completed.find(({id}) => id === phase.id)?.quest);
  }
  let panel;
  if (count === 7) {
    const receipts = await rows(vault.sourceVersion), cells = await panelState();
    assert.deepEqual(receipts.map(registerOutcome), register.map(registerOutcome));
    assert.deepEqual(proof.registerRecording.map(row => provenanceTuple(row.receipt.provenance)), receipts.map(provenanceTuple));
    assert.deepEqual(proof.registerRecording.map(row => row.receipt.outcome), receipts.map(row => row.outcome));
    assert.deepEqual(cells, vault.hiddenPanel.map(() => 0));
    panel = {receipts, cells};
  }
  return {...proof, gathering, quests, inventory, equipment, journal, schema1: legacySlots, ...(panel && {panel})};
}
async function verifyEarnedCrew(phase) {
  const prior = previous.saved, expectedBefore = prior.gathering;
  assert.equal(expectedBefore.length, 2);
  const earned = previous.steps.filter(step => step.receipt).map(({receipt}) => receipt);
  assert.equal(earned.length, 4);
  assert.deepEqual(earned.slice(0, 3).map(row => [row.source, row.revision, row.outcome.cell]),
    crew.map(({cell}, index) => ['harvest:foraging:gleamstep-rush', index + 3, cell]));
  const cordage = earned[3];
  assert.equal(cordage.source, 'artifice:recipe:cordage');
  assert.equal(cordage.revision, 6);
  assert.deepEqual(cordage.outcome.outputs, [{itemId: 'artifice:material:cordage', quantity: 1}]);
  const expected = expectedCrewReceipts(expectedBefore.length, cordage);
  const state = await ready();
  assert.ok(Math.hypot(...['x', 'feet', 'z'].map(axis => state.pose[axis] - previous.pose[axis])) < .09);
  await progress(phase, 'ready', phase.stage);
  const prefix = await checkpointProof(prior.head.clock);
  assert.ok(prefix.prefixShas.includes(prior.head.sha), 'The earlier Return Route recording bytes differ');
  assert.ok(prefix.head.revision > prior.head.revision);
  assert.deepEqual(prefix.head.identity, prior.head.identity);
  const current = await verifyStorage(3);
  assert.deepEqual(current.journal, prior.journal);
  for (const {id} of phases.slice(0, 3)) assert.deepEqual(current.questRows[id], prior.questRows[id]);
  assert.deepEqual(current.gatheringRecording.slice(0, expectedBefore.length), prior.gatheringRecording);
  assert.deepEqual(current.gathering, [...expectedBefore, ...earned]);
  assert.deepEqual(current.inventory['artifice:material:cordage'], {count: 1});
  const readyRows = await rows(phase.scope);
  assert.deepEqual(readyRows.map(({claim, outcome}) => [claim, outcome]), expected.slice(0, -1));
  assert.deepEqual(current.questRows[phase.id].map(row => provenanceTuple(row.receipt.provenance)), readyRows.map(provenanceTuple));
  report.earnedCrew = {priorChapterSha: prior.head.sha, ready: current, pose: state.pose, ownerReceipts: readyRows};
  await save();
  return expected;
}
try {
  report.stage = 'recover the exact prior cold checkpoint in an isolated profile copy';
  report.startedChromium = await openBrowser();
  assert.deepEqual(await legacy(), legacySlots);
  if (!recoverCrew) {
    const anchor = await checkpointProof();
    assert.deepEqual(anchor.head, previous.saved.head);
    if (from) assert.deepEqual(await verifyStorage(from), previous.saved);
    else {
      assert.deepEqual(anchor.gatheringRecording, previous.saved.recorded);
      assert.deepEqual(anchor.edits, previous.saved.edits);
      assert.deepEqual(anchor.questRows, {});
      const archived = JSON.parse(previous.saved.ledger).receipts;
      assert.deepEqual(await gatherRows(), archived.map(({claim, revision, request, outcome}) =>
        ({claim, revision, request, outcome: JSON.parse(outcome), source: request.source})));
    }
  }
  for (let index = from; index < through; index++) {
    const phase = phases[index];
    report.stage = phase.name;
    await save();
    const expected = recoverCrew ? await verifyEarnedCrew(phase) : await phaseRuns[index](phase);
    const quest = await complete(phase);
    assert.deepEqual((await rows(phase.scope)).map(({claim, outcome}) => [claim, outcome]), expected);
    report.completed.push({id: phase.id, name: phase.name, quest});
    const state = await saveLife();
    report.saved = await verifyStorage(index + 1);
    report.savedPose = state.pose;
    await save();
  }
  if (through >= 6) {
    const next = through === 6 ? 'The Sealed Register' : 'Where the Needle Settles';
    await openJournal();
    await journalButton('Begin', next).waitFor();
    report.nextOriginalActionAvailable = 'Begin ' + next;
    await closeJournal();
  }
  await context.close();
  context = null;
  report.stage = 'cold recover the accepted stock Journal and Gathering receipts';
  await save();
  report.coldChromium = await openBrowser();
  report.recovered = await verifyStorage(through);
  report.coldPose = await pose();
  assert.deepEqual(report.recovered, report.saved);
  assert.ok(Math.hypot(...['x', 'feet', 'z'].map(axis => report.coldPose[axis] - report.savedPose[axis])) < .09);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.confirmations, []);
  report.pass = true;
} catch (error) {
  report.failure ??= error.stack;
  report.pose = await pose().catch(() => null);
  throw error;
} finally {
  report.elapsedMs = performance.now() - started;
  await context?.close().catch(() => {});
  await save();
}
