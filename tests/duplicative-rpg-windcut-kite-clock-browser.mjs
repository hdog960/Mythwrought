import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {SELECTED_SEED_KEY, worldSlotKey} from '../src/seeds.mjs';
import {frontierMaterial} from '../src/veilreach-expansion/frontier-recipes.mjs';
import {WINDCUT_KITE_MOLT_FLIGHT_HEIGHT} from '../src/veilreach-expansion/mounted-windcut-kite.mjs';
import {SKY_DAY_MS} from '../src/world-clock.mjs';
import {overlandStops, walkStockStopBatch} from './helpers/aetherwilds-stock-walk.mjs';

const [operation, input] = process.argv.slice(2);
assert.ok(operation === undefined || operation === '--preflight' && input === undefined || operation === '--cold-from' && input);
assert.ok(process.argv.length <= 4);
const preflight = operation === '--preflight';
const coldFrom = operation === '--cold-from' ? input : null;
const seed = 27206, generator = 'mythwrought-world-ascension-v93-windfold-needlewalk';
const source = 'harvest:foraging:windcut-kite-molt', item = frontierMaterial('molted-kite-quill');
const currentScope = 'frontier-survival-v1';
const legacySaves = [179, 180, -743, 19, -88, 27051, 27193].map(seed =>
  [worldSlotKey(seed), JSON.stringify({schema: 1, seed, edits: []})]);
const movementBudgetMs = 15 * 60 * 1000;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const routeHash = route => digest(JSON.stringify(route));
const readFixture = async file => JSON.parse(await readFile(new URL('../docs/developer-checkpoints/evidence/' + file, import.meta.url)));
const [ground, branch, crest, original] = await Promise.all([
  '2026-12-14/duplicative-rpg-bound-wedge-v1082-native-ground.json',
  '2026-12-14/duplicative-rpg-v93-original-lower-windcut-branch.json',
  '2026-12-14/duplicative-rpg-original-windcut-upper-v1044-native.json',
  '2026-12-12/v688-native-windcut-kite.json',
].map(readFixture));
const {approach, origins, species} = original, {vent} = branch;
assert.deepEqual([ground.seed, branch.seed, original.seed, branch.generator], [seed, seed, seed, generator]);
assert.deepEqual(vent, {x: 272.5, z: 251.3, upper: 145.12, lower: 8});
assert.deepEqual(origins, [[272.5, 145, 257.5], [272.5, 145, 255.5]]);
assert.ok(ground.legs.every(({route, routeSha256, forward, reverse}) => routeHash(route) === routeSha256 && forward.ok && reverse.ok));
assert.ok(branch.forward.ok && branch.reverse.ok && branch.terrainAndPack2Exact && routeHash(branch.route) === branch.sha);
assert.equal(routeHash(crest.route), crest.routeSha256);
const junction = ground.legs[1].route.findIndex(point => point.join() === branch.start.join());
assert.ok(junction > 0);
const originalApproach = [...ground.legs[0].route, ...ground.legs[1].route.slice(1, junction + 1), ...branch.route.slice(1)];
const approachHash = routeHash(originalApproach);
assert.equal(approachHash, '458ac655b34622c7a3d1d26be3db0edafa3884927fd7e0725f5c913bab252084');
const crestPrefix = crest.route.slice(0, crest.route.findIndex(([, , z]) => z === Math.floor(approach[2])) + 1);
assert.equal(crestPrefix.length, 10);
assert.deepEqual(crestPrefix.at(-1).map((value, index) => value + (index === 1 ? 0 : .5)), approach);
const centers = points => points.map(([x, feet, z]) => [x + .5, feet, z + .5]);
const surfaceStops = [...overlandStops(originalApproach, [], true), [vent.x, vent.lower, vent.z]];
const habitatStops = [[0, -10], [-3, -10], [-3, 0], [0, 0], [3, 0], [3, -10], [0, -10], [0, 0]]
  .map(([dx, dz]) => [approach[0] + dx, approach[1], approach[2] + dz]);
const provenance = {seed, generator, approachHash, originalApproachPositions: originalApproach.length,
  surfaceStops: surfaceStops.length, crestStops: crestPrefix.length, habitatStops: habitatStops.length, origins};

const {VEILREACH_ORIGIN: origin, DUPLICATIVE_KITE_MANIFEST: manifestSha256, DUPLICATIVE_KITE_RELEASE: release,
  DUPLICATIVE_KITE_BUILD: build, DUPLICATIVE_KITE_PROFILE: directory, DUPLICATIVE_KITE_REPORT: output,
  CHROMIUM_EXECUTABLE_PATH: executablePath} = process.env;
if (preflight && !origin) {
  console.log(JSON.stringify(provenance));
  process.exit(0);
}
assert.match(origin ?? '', /^http:\/\/(127\.0\.0\.1|localhost):\d+\/$/);
assert.match(manifestSha256 ?? '', /^[a-f0-9]{64}$/);
assert.ok(release && build);
async function fetchBytes(file) {
  const reply = await fetch(new URL(file, origin), {signal: AbortSignal.timeout(15000)});
  assert.ok(reply.ok, `${file}: ${reply.status}`);
  return Buffer.from(await reply.arrayBuffer());
}
const manifestBytes = await fetchBytes('nonblock-stage-assets.json');
assert.equal(digest(manifestBytes), manifestSha256);
const manifest = JSON.parse(manifestBytes);
assert.equal(manifest.version, build);
const checkedAssets = ['./src/main.mjs', './src/duplicative-rpg/stock-world.mjs', './src/veilreach-expansion/mounted-windcut-kite.mjs',
  './src/veilreach-expansion/gleamstep-harvest.mjs'];
await Promise.all(checkedAssets.map(async file => assert.equal(digest(await fetchBytes(file)), manifest.assets[file], file)));
const [shell, worker] = await Promise.all(['index.html', 'sw-m5.js'].map(fetchBytes));
assert.ok(shell.toString().includes(`name="mythwrought-release" data-mw-release="${release}" content="${release}"`));
assert.ok(worker.toString().includes(`const CACHE_NAME=CACHE_PREFIX+'${release}'`));
if (preflight) {
  console.log(JSON.stringify({...provenance, origin, release, build, manifestSha256, checkedAssets}));
  process.exit(0);
}

assert.ok(directory && output, 'Use dedicated profile and fresh report paths');
if (!coldFrom) {
  await mkdir(directory, {recursive: true});
  assert.deepEqual(await readdir(directory), [], 'Install from an empty dedicated browser profile');
}
const report = {...provenance, origin, release, build, manifestSha256, checkedAssets,
  scope: 'stock offline v93 creation, normal approach, both original Kite molts and active cold recovery',
  stage: 'install exact worker', movementBudgetMs, movementMs: 0, errors: [], confirmations: [], pass: false};
let previous;
if (coldFrom) {
  const raw = await readFile(coldFrom);
  previous = JSON.parse(raw);
  assert.deepEqual([previous.seed, previous.generator, previous.origin, previous.release, previous.build, previous.manifestSha256],
    [seed, generator, origin, release, build, manifestSha256]);
  assert.ok(previous.saved?.head && previous.saved?.ledger && previous.saved?.recorded.length === 2);
  report.resumedFromSha256 = digest(raw);
}
await writeFile(output, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const {chromium} = createRequire(import.meta.url)('playwright');
const url = new URL('?alpha-preview&frontier-botany=windfold-needlewalk', origin).href;
const startedAt = performance.now();
let context, page;
const interrupt = signal => {
  report.failure = 'Interrupted by ' + signal;
  void context?.close().catch(() => {});
};
process.once('SIGINT', interrupt);
process.once('SIGTERM', interrupt);
const wait = (predicate, arg, timeout = 120000) => page.waitForFunction(predicate, arg, {timeout, polling: 100})
  .then(handle => handle.jsonValue());
async function openBrowser(offline) {
  assert.ok(!report.failure, report.failure);
  context = await chromium.launchPersistentContext(directory, {executablePath, offline,
    viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true});
  assert.ok(!report.failure, report.failure);
  page = offline ? await context.newPage() : context.pages()[0] ?? await context.newPage();
  await Promise.all(context.pages().filter(other => other !== page).map(other => other.close()));
  page.setDefaultTimeout(120000);
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Browser renderer crashed'));
  page.on('console', message => {
    if (message.type() === 'error' && /webgl/i.test(message.text())) report.errors.push(message.text());
  });
  page.on('dialog', dialog => {
    report.confirmations.push(dialog.message());
    void dialog.accept();
  });
  const cdp = await context.newCDPSession(page);
  try {
    const version = await cdp.send('Browser.getVersion');
    if (offline) {
      await context.setOffline(true);
      assert.equal(await page.evaluate(() => navigator.onLine), false);
      await cdp.send('Network.setBypassServiceWorker', {bypass: true});
      try {
        const probe = new URL('nonblock-stage-assets.json?cold-network-probe=1', origin).href;
        const transport = await cdp.send('Page.navigate', {url: probe});
        assert.equal(transport.errorText, 'net::ERR_INTERNET_DISCONNECTED');
        report.coldTransport = transport.errorText;
      } finally {
        await cdp.send('Network.setBypassServiceWorker', {bypass: false});
      }
      await save();
    }
    return version;
  } finally {
    await cdp.detach();
  }
}
async function started({offline}) {
  const response = await page.goto(url, {waitUntil: 'domcontentloaded'});
  if (offline) assert.ok(response?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  await wait(() => Boolean(window.__mythwroughtTest));
}
const ready = () => wait(() => {
  const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
  const temporal = game?.duplicativeStatus(), pose = game?.m5ObservedPose();
  return !navigator.onLine && document.querySelector('#scene')?.dataset.gameMode === 'duplicative-rpg' && profile &&
    temporal?.player.id === 1 && !temporal.paused &&
    !temporal.replayBacklog && pose?.onGround && !pose.creative && {temporal, pose, profile};
});
function verifySource({profile}) {
  assert.deepEqual([profile.seed, profile.generator], [seed, generator], 'The stock New World source profile differs');
}
const legacy = () => page.evaluate(keys => keys.map(key => [key, localStorage.getItem(key)]), legacySaves.map(([key]) => key));
const cache = () => page.evaluate(name => caches.has(name), 'mythwrought-m5-shell-' + release);
const collect = () => page.getByRole('button', {name: 'Collect molted quill', exact: true});
const countQuills = count => wait(({item, count}) => {
  const game = window.__mythwroughtTest, temporal = game?.duplicativeStatus();
  const actor = game?.duplicativeActor(1);
  return !temporal?.paused && !temporal?.replayBacklog && actor?.inventory[item]?.count === count && temporal.inventory[item] === count;
}, {item, count});
async function saveLife() {
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved', {exact: true}).waitFor();
  const snapshot = await ready();
  verifySource(snapshot);
  return snapshot;
}
const collectionState = () => page.evaluate(item => {
  const game = window.__mythwroughtTest, temporal = game?.duplicativeStatus(), actor = game?.duplicativeActor(1);
  return {clock: temporal?.statistics.currentTime, revision: temporal?.revision, paused: temporal?.paused,
    actorQuills: actor?.inventory[item]?.count ?? 0, ownerQuills: temporal?.inventory[item] ?? 0,
    status: document.getElementById('status')?.textContent, pose: game?.m5ObservedPose()};
}, item);
async function walk(key, targets) {
  const output = report[key] = [];
  for (let index = 0; index < targets.length; index += 24) {
    const batchTargets = targets.slice(index, index + 24);
    const remaining = movementBudgetMs - report.movementMs;
    assert.ok(remaining > 0, 'Installed movement exhausted its total time budget');
    const start = performance.now();
    const batch = await walkStockStopBatch(page, batchTargets, -.22, remaining);
    report.movementMs += performance.now() - start;
    output.push(...batch.completed);
    if (batch.blocked) report.movementRefusal = batch.blocked;
    await save();
    assert.ok(!batch.blocked && batch.completed.length === batchTargets.length, JSON.stringify(batch.blocked));
  }
}
function observeKites() {
  return page.evaluate(({species, origins, threshold}) => new Promise(resolve => {
    const game = window.__mythwroughtTest, trail = new Map(), deadline = performance.now() + 180000;
    function sample() {
      const actors = game.frontierWildlife(species);
      for (const {id, origin, position, grounded, motionMode} of actors) {
        const key = origin.join();
        if (!origins.some(expected => expected.join() === key)) continue;
        const current = trail.get(key) ?? {id, origin, rise: 0, groundedReturn: null};
        if (current.id === id && !grounded && motionMode === 'fly') current.rise = Math.max(current.rise, position[1] - origin[1]);
        if (current.id === id && grounded && current.rise > threshold && Math.hypot(...position.map((v, i) => v - origin[i])) < .16)
          current.groundedReturn = position;
        trail.set(key, current);
      }
      const found = [...trail.values()];
      if (found.length === origins.length && found.every(({groundedReturn}) => groundedReturn)) return resolve({found, pass: true});
      if (performance.now() >= deadline) return resolve({found, actors, pass: false});
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }), {species, origins, threshold: WINDCUT_KITE_MOLT_FLIGHT_HEIGHT});
}
function proof() {
  return page.evaluate(async ({seed, generator, source, scope}) => {
    const [{openCheckpointStore}, {LifetimeRecording}, {duplicativeLifePorts}, {GAMEPLAY_DB, GAMEPLAY_STORE}] = await Promise.all([
      import('/src/duplicative-rpg/checkpoint-store.mjs'), import('/src/duplicative-rpg/recording.mjs'),
      import('/src/duplicative-rpg/stock-world-slots.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    ]);
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1', {existingOnly: true});
    let data;
    try { data = await store.load(String(seed)); }
    finally { store.close(); }
    const {revision, state, runtime} = data;
    const recorded = [], edits = [];
    const cursor = new LifetimeRecording(state.active, false).cursor();
    for (let row; (row = cursor.read());) {
      if (row.receipt?.provenance?.source === source) recorded.push(row);
      if (row.receipt?.operation === 'base-voxel') edits.push(row);
    }
    const raw = duplicativeLifePorts(localStorage, indexedDB, seed, 1).indexedDB.open(GAMEPLAY_DB);
    const db = await new Promise((resolve, reject) => {
      raw.onupgradeneeded = () => raw.transaction.abort();
      raw.onerror = () => reject(raw.error);
      raw.onsuccess = () => resolve(raw.result);
    });
    let ledger;
    try {
      const tx = db.transaction(GAMEPLAY_STORE, 'readonly');
      const query = tx.objectStore(GAMEPLAY_STORE).get(JSON.stringify(['world:' + seed, generator, scope]));
      ledger = await new Promise((resolve, reject) => {
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => resolve(query.result);
      });
    } finally { db.close(); }
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', state.active.data)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    return {head: {revision, identity: state.identity, clock: state.clock, lives: state.lives, runtime, sha}, recorded, ledger, edits};
  }, {seed, generator, source, scope: currentScope});
}
function verifyProof({head, recorded, ledger, edits}, state) {
  assert.equal(head.revision, state.temporal.revision);
  assert.deepEqual(head.identity, state.temporal.original);
  assert.deepEqual([head.lives, head.runtime.pending, head.runtime.health], [0, null, 100]);
  assert.deepEqual(edits, []);
  const {receipts} = JSON.parse(ledger);
  assert.equal(receipts.length, 2);
  assert.equal(recorded.length, 2);
  for (const [index, row] of receipts.entries()) {
    const {origin, bird, landedAt, takenAt} = JSON.parse(row.request.evidence);
    assert.deepEqual(origin, origins[index]);
    assert.ok(Number.isSafeInteger(landedAt) && Number.isSafeInteger(takenAt) && landedAt <= takenAt);
    assert.equal(bird, report.flights.found.find(witness => witness.origin.join() === origin.join()).id);
    assert.equal(row.request.source, source);
    assert.equal(row.revision, index + 1);
    assert.equal(row.claim, 'kite-molt:' + origin.join(':') + ':1');
    assert.deepEqual(JSON.parse(row.outcome), {kind: 'harvest-collected', origin, itemId: item, quantity: 1, readyAt: takenAt + SKY_DAY_MS});
    const {at, receipt} = recorded[index];
    assert.equal(takenAt, Math.floor((head.identity.startTime + at) / 1000));
    assert.equal(receipt.operation, 'frontier-yield');
    assert.deepEqual(receipt.inventory, [[item, {count: index + 1}]]);
    assert.deepEqual(receipt.provenance, {ledger: 'gi2:frontier-gathering', revision: row.revision, actor: row.request.actorId,
      source, sourceRevision: row.request.sourceRevision, attempt: row.request.attemptId, claim: row.claim});
  }
}

try {
  if (previous) {
    report.flights = previous.flights;
    report.saved = previous.saved;
  } else {
    report.installChromium = await openBrowser(false);
    await page.addInitScript(({selection, saves, seed}) => {
      if (localStorage.getItem(selection) !== null) return;
      localStorage.setItem(selection, '179');
      for (const [key, value] of saves) localStorage.setItem(key, value);
      const draw = crypto.getRandomValues.bind(crypto);
      let used = false;
      crypto.getRandomValues = values => {
        if (used || !(values instanceof Int32Array) || values.length !== 1) return draw(values);
        used = true;
        values[0] = seed;
        return values;
      };
    }, {selection: SELECTED_SEED_KEY, saves: legacySaves, seed});
    await started({offline: false});
    assert.ok(await page.evaluate(async () => {
      const {ensureM5OfflineCache} = await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }));
    await wait(() => Boolean(navigator.serviceWorker.controller));
    assert.equal(await cache(), true);
    await context.setOffline(true);
    assert.deepEqual(await legacy(), legacySaves);
    report.stage = 'create the signed v93 Duplicative world in the stock offline menu';
    await save();
    if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
    const mode = page.getByLabel('New world mode');
    assert.deepEqual(await mode.locator('option').allTextContents(), ['Freeplay', 'RPG', 'Duplicative RPG']);
    await mode.selectOption('duplicative-rpg');
    await page.locator('#newWorld').tap();
    report.created = await ready();
    verifySource(report.created);
    const [x, feet, z] = centers(originalApproach.slice(0, 1))[0];
    const {spawn} = report.created.temporal.original, {pose} = report.created;
    assert.deepEqual([spawn.x, spawn.y, spawn.z], [x, feet, z]);
    assert.ok(Math.abs(pose.feet - feet) < .045 && Math.hypot(pose.x - x, pose.z - z) < .14);
    assert.equal(report.confirmations.length, 1);
    assert.deepEqual(await legacy(), legacySaves);
    await save();
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    report.stage = 'walk the verified ordinary Windcut approach and enter the original lift';
    await walk('surface', surfaceStops);
    await page.evaluate(() => window.__mythwroughtTest.setOrientation(0, -.22));
    await page.keyboard.press('Space');
    report.ascent = await wait(({x, z, upper}) => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return Math.hypot(pose.x - x, pose.z - z) < .18 && Math.abs(pose.feet - upper) < .035 && pose;
    }, vent);
    report.stage = 'walk the original Windcut crest and naturally visit the Kite habitat';
    await walk('crest', centers(crestPrefix));
    await walk('habitat', habitatStops);
    report.stage = 'preserve the actual reached habitat through stock Save';
    const approachSave = await saveLife();
    report.approachSave = {revision: approachSave.temporal.revision, pose: approachSave.pose};
    await page.locator('#closeHelp').tap();
    report.stage = 'observe both original natural flights and grounded perch returns';
    await save();
    report.flights = await observeKites();
    assert.ok(report.flights.pass, JSON.stringify(report.flights));
    report.stage = 'collect the original naturally shed quills through stock controls';
    report.collections = [];
    for (const [index, [x, feet, z]] of origins.entries()) {
      await walk('perch' + index, [[x, feet, z + .85]]);
      const collection = {origin: origins[index], before: await collectionState(), tapped: false};
      report.collections.push(collection);
      await collect().tap();
      collection.tapped = true;
      await save();
      try { await countQuills(index + 1); }
      finally { collection.after = await collectionState(); }
      await save();
    }
    await collect().waitFor({state: 'hidden'});
    assert.deepEqual(await legacy(), legacySaves);
    report.stage = 'save the two original receipts and their exact lifetime clock provenance';
    const after = await saveLife();
    report.saved = await proof();
    report.savedPose = after.pose;
    verifyProof(report.saved, after);
    await save();
    await context.close(); context = null;
  }

  report.stage = 'restart Chromium offline and reopen both original quills through the exact worker';
  await save();
  report.coldChromium = await openBrowser(true);
  await started({offline: true});
  assert.equal(await cache(), true);
  async function collectColdReadiness(label) {
    const snapshot = await page.evaluate(async () => {
      const game = window.__mythwroughtTest, state = game?.duplicativeStatus();
      const { held, pending } = await navigator.locks.query();
      return {
        online: navigator.onLine,
        gameMode: document.querySelector('#scene')?.dataset.gameMode,
        profile: game?.fourBiomeProfile(), pose: game?.m5ObservedPose(),
        lifetime: state && { playerId: state.player?.id, paused: state.paused,
          replayBacklog: state.replayBacklog, revision: state.revision, health: state.health },
        locks: { held: held.filter(row => row.name.startsWith('mythwrought-duplicative-rpg-play-v1:')),
          pending: pending.filter(row => row.name.startsWith('mythwrought-duplicative-rpg-play-v1:')) },
        visibility: document.visibilityState,
        gpuFaults: game?.gpuUploadFaults(),
      };
    }).catch(observation => ({ observationError: observation.message }));
    report.coldReadiness.push({ label, wallMs: Math.round(performance.now() - startedAt), ...snapshot });
    await save();
  }
  report.coldReadiness = [];
  await collectColdReadiness('exact worker and cache verified');
  const after = await ready().catch(async error => {
    await collectColdReadiness('existing 120-second readiness gate refused');
    throw error;
  });
  await collectColdReadiness('existing readiness gate passed');
  verifySource(after);
  await countQuills(2);
  report.recovered = await proof();
  assert.deepEqual(report.recovered, report.saved);
  verifyProof(report.recovered, after);
  const savedPose = previous?.savedPose ?? report.savedPose;
  assert.ok(after.pose.onGround && Math.hypot(after.pose.x - savedPose.x, after.pose.z - savedPose.z) < .14 &&
    Math.abs(after.pose.feet - savedPose.feet) < .045);
  assert.deepEqual(await legacy(), legacySaves);
  assert.deepEqual(report.errors, []);
  report.savedPose = savedPose;
  report.coldPose = after.pose;
  report.stage = 'complete';
  report.pass = true;
} catch (error) {
  report.failure ??= error.message;
  throw error;
} finally {
  process.removeListener('SIGINT', interrupt);
  process.removeListener('SIGTERM', interrupt);
  report.elapsedMs = performance.now() - startedAt;
  try { await save(); }
  finally { await context?.close(); }
}
