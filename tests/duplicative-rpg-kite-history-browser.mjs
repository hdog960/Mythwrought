import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp, lstat, readFile, realpath, stat, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
import {connect} from 'node:net';
import {spawn} from 'node:child_process';

const [mode] = process.argv.slice(2);
assert.ok(process.argv.length === 3 && ['--preflight', '--warm', '--cold'].includes(mode),
  'Use --preflight, --warm or --cold');
const {
  KITE_REPOSITORY, KITE_STAGE_DIRECTORY, KITE_ORIGINAL_PROFILE, KITE_RUN_DIRECTORY, CHROMIUM_EXECUTABLE_PATH,
} = process.env;
assert.ok(KITE_STAGE_DIRECTORY && KITE_ORIGINAL_PROFILE && CHROMIUM_EXECUTABLE_PATH);
const repository = KITE_REPOSITORY ? resolve(KITE_REPOSITORY) : fileURLToPath(new URL('..', import.meta.url));
const fixture = join(repository, 'docs/developer-checkpoints/evidence/2026-12-15/business-v1272-kite-exact-cold.json');
const preview = join(repository, 'tools/devkit/preview.mjs');
const [stage, originalProfile, executablePath] = await Promise.all(
  [KITE_STAGE_DIRECTORY, KITE_ORIGINAL_PROFILE, CHROMIUM_EXECUTABLE_PATH].map(path => realpath(path)));
assert.ok((await stat(executablePath)).isFile(), 'CHROMIUM_EXECUTABLE_PATH must identify the pinned Chrome');
const evidenceBytes = await readFile(fixture);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
assert.equal(sha(evidenceBytes), '9e24efafbe71921381346b27b6bc778c84c70ff7fed8f8256d101c92d700446f');
const evidence = JSON.parse(evidenceBytes);
const {seed, generator, origin, release, manifestSha256, saved: original} = evidence;
const source = 'harvest:foraging:windcut-kite-molt';
const item = 'artifice:material:frontier-molted-kite-quill';
const expectations = {source, seed, generator, item};
assert.deepEqual([seed, origin, release, manifestSha256, original.head.revision, original.head.sha],
  [27206, 'http://127.0.0.1:49259/', '20261214-construction-cells-and-kite-read-rc1',
    'dd076254f08ebdd54fce9b890c594f8c4374343f804a7260fb4f6e7be2f51669', 7,
    '323e6b6094924c3a4895c33b4e09f500aebd9fac004276ad7328aeec1e23b1b3']);
assert.deepEqual(original.recorded.map(row => [row.at, row.receipt.provenance.source, row.receipt.inventory]),
  [[176690000, source, [[item, {count: 1}]]], [177950000, source, [[item, {count: 2}]]]]);
assert.ok(evidence.pass && (await stat(originalProfile)).isDirectory());
const target = {release: '20261216-original-receiving-rc1', version: '20261216-v1303',
  manifestSha: '2740538fc58f11d2be9211ed7df3658e68796f3e8252d2006ac3af8e6b82c68c',
  workerSha: 'ca7298ca1e716aa08e859e11f7f29065c5f1a481e8c8ad1b8892db3fd4e55bed',
  shellSha: 'd54792e931458b42bba8d577d1d23e16a30f835acd7588391291c048b324c29a'};
const [manifest, worker, shell] = await Promise.all(
  ['nonblock-stage-assets.json', 'sw-m5.js', 'index.html'].map(name => readFile(join(stage, name))));
assert.deepEqual([sha(manifest), sha(worker), sha(shell)], [target.manifestSha, target.workerSha, target.shellSha]);
const candidate = JSON.parse(manifest);
assert.equal(candidate.version, target.version);
assert.equal(Object.keys(candidate.assets).length, 1514);
const owned = worker.toString().match(/const SOURCE_ASSETS=\[([\s\S]*?)\];/)[1];
const assets = Object.fromEntries([...owned.matchAll(/^\s*"([.]\/[^ "]*)",?$/gm)]
  .map(([, key]) => [key, candidate.assets[key]]));
assert.equal(Object.keys(assets).length, 1512);
assert.ok(Object.values(assets).every(hash => /^[0-9a-f]{64}$/.test(hash)));
assert.equal(assets['./index.html'], target.shellSha);
assert.equal(assets['./'], target.shellSha);
assert.ok(Number(process.versions.node.split('.')[0]) >= 24);
const require = createRequire(import.meta.url);
assert.equal(require('playwright/package.json').version, '1.58.2');
if (mode === '--preflight') {
  console.log(JSON.stringify({seed, release, manifestSha256, revision: original.head.revision,
    recording: original.head.sha, originalProfile, target, workerAssets: Object.keys(assets).length, actualDueSeconds: [176.69, 177.95], playwright: '1.58.2'}));
  process.exit(0);
}

assert.ok(KITE_RUN_DIRECTORY, 'Set KITE_RUN_DIRECTORY to a dedicated existing evidence directory');
const run = await realpath(KITE_RUN_DIRECTORY);
const fromOriginal = relative(originalProfile, run);
assert.ok(isAbsolute(fromOriginal) || fromOriginal === '..' || fromOriginal.startsWith('..' + sep),
  'The run directory must be outside the retained original profile');
const profile = join(run, 'profile');
const {chromium} = require('playwright');
const output = join(run, mode === '--warm' ? 'warm.json' : 'independent-cold.json');
const report = {seed, release, manifestSha256, origin, target, mode, stage: 'preflight', startedUtc: new Date().toISOString(),
  originalProfile, originalRecordingSha: original.head.sha, due: original.recorded.map(row => row.at),
  browserErrors: [], pass: false};
const started = performance.now();
const saveReport = opts => {
  report.wallMs = Math.round(performance.now() - started);
  if (oldWarm) report.warmThroughColdWallMs = Date.now() - Date.parse(oldWarm.startedUtc);
  return writeFile(output, JSON.stringify(report, null, 2) + '\n', opts);
};
let oldWarm;
await saveReport({flag: 'wx'});
let context, page, server;
const port = Number(new URL(origin).port);
async function step(label) {
  report.stage = label;
  console.log(label);
  await saveReport();
}
function originRefused() {
  return new Promise((resolve, reject) => {
    const socket = connect(port, '127.0.0.1');
    socket.setTimeout(2000, () => socket.destroy(Error('Loopback refusal check timed out')));
    socket.once('connect', () => { socket.destroy(); reject(Error('Loopback origin remains available')); });
    socket.once('error', error => error.code === 'ECONNREFUSED' ? resolve(error.code) : reject(error));
  });
}
async function stopPreview() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const exited = once(server, 'exit');
  server.kill();
  await exited;
}
const wait = (predicate, arg, timeout = 120000) => page.waitForFunction(predicate, arg, {timeout, polling: 100})
  .then(handle => handle.jsonValue());
const configurePage = () => {
  page.setDefaultTimeout(30000);
  page.on('pageerror', error => report.browserErrors.push(error.message));
  page.on('crash', () => report.browserErrors.push('Browser renderer crashed'));
  page.on('console', message => {
    if (message.type() === 'error' && /webgl/i.test(message.text())) report.browserErrors.push(message.text());
  });
};
async function open(expected) {
  assert.ok((await page.goto(new URL('?alpha-preview&frontier-botany=windfold-needlewalk', origin).href, {
    waitUntil: 'domcontentloaded', timeout: 90000
  }))?.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), expected);
  await verifyController(expected);
  assert.equal(await page.evaluate(expected => caches.has('mythwrought-m5-shell-' + expected), expected), true);
}
async function verifyController(expected) {
  await wait(async expected => {
    const controller = navigator.serviceWorker.controller;
    if (!controller) return false;
    const message = new MessageChannel();
    return new Promise(resolve => {
      const finish = value => { message.port1.close(); resolve(value); };
      const timer = setTimeout(() => finish(false), 1500);
      message.port1.onmessage = event => {
        clearTimeout(timer);
        finish(event.data === expected);
      };
      controller.postMessage('mythwrought-worker-release', [message.port2]);
    });
  }, expected, 240000);
}
async function verifyInstalledAssets() {
  return page.evaluate(async ({release, assets}) => {
    const cache = await caches.open('mythwrought-m5-shell-' + release);
    const rows = Object.entries(assets);
    if ((await cache.keys()).length !== rows.length) throw Error('Installed worker asset count changed');
    for (let offset = 0; offset < rows.length; offset += 24) {
      await Promise.all(rows.slice(offset, offset + 24).map(async ([path, expected]) => {
        const response = await cache.match(new URL(path, location.origin + '/'));
        if (!response) throw Error('Installed asset missing: ' + path);
        const hash = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
        if (Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, '0')).join('') !== expected)
          throw Error('Installed asset digest changed: ' + path);
      }));
    }
    return rows.length;
  }, {release: target.release, assets});
}
async function upgrade() {
  await step('serve sealed v1303 privately for the stock Settings update');
  assert.equal(await originRefused(), 'ECONNREFUSED');
  server = spawn(process.execPath, [preview, String(port)], {cwd: stage, stdio: ['ignore', 'pipe', 'inherit']});
  const [ready] = await once(server.stdout, 'data', {signal: AbortSignal.timeout(15000)});
  assert.ok(ready.toString().includes(origin), ready.toString());
  const [servedManifest, servedWorker, servedShell] = await Promise.all(
    ['nonblock-stage-assets.json', 'sw-m5.js', 'index.html'].map(async file => {
      const response = await fetch(new URL(file, origin), {signal: AbortSignal.timeout(15000)});
      assert.equal(response.status, 200, file);
      return sha(Buffer.from(await response.arrayBuffer()));
    }));
  assert.deepEqual([servedManifest, servedWorker, servedShell], [target.manifestSha, target.workerSha, target.shellSha]);
  await context.setOffline(false);
  await step('install exact v1303 via Settings Check for Game Update');
  await showAdvanced();
  const refreshed = page.waitForURL(url => url.searchParams.has('mw-refresh'), {waitUntil: 'domcontentloaded', timeout: 240000});
  await page.locator('#checkGameUpdate').tap();
  await refreshed;
  const token = new URL(page.url()).searchParams.get('mw-refresh');
  const shell = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.deepEqual([token, shell], [target.release, target.release]);
  report.upgrade = {token, shell, servedManifest, servedWorker, servedShell};
  await step('await the exact active v1303 worker and verify its complete cache before stopping the origin');
  await verifyController(target.release);
  report.upgrade.activeWorker = target.release;
  report.upgrade.cacheAssets = await verifyInstalledAssets();
  assert.equal(report.upgrade.cacheAssets, 1512);
  await step('stop the private server after installing the verified v1303 cache');
  await stopPreview();
  await checkTransport();
  await open(target.release);
  await step('origin closed and exact cached v1303 reloaded with stock graphics unchanged');
}
const readiness = id => wait(id => {
  const game = window.__mythwroughtTest;
  const state = game?.duplicativeStatus();
  const profile = game?.fourBiomeProfile();
  const pose = game?.m5ObservedPose();
  return state?.player.id === id && !state.paused && !state.replayBacklog && pose?.onGround && !pose.creative &&
    document.querySelector('#scene')?.dataset.gameMode === 'duplicative-rpg' && profile && {state, pose, profile};
}, id, 210000);
const waitForOriginalQuills = () => wait(item => {
  const game = window.__mythwroughtTest;
  const state = game?.duplicativeStatus();
  return state?.player.id === 1 && !state.paused && !state.replayBacklog &&
    game.duplicativeActor(1)?.inventory[item]?.count === 2 && state.inventory[item] === 2 && state;
}, item);
const advance = (min, count) => wait(({min, count, item}) => {
  const game = window.__mythwroughtTest;
  const state = game?.duplicativeStatus();
  const prior = game?.duplicativeActor(1), current = game?.duplicativeActor(2);
  return state?.player.id === 2 && !state.paused && !state.replayBacklog && state.statistics.currentTime >= min &&
    (prior?.inventory[item]?.count ?? 0) === count && current && {state, prior, current};
}, {min, count, item}, 720000);
function requireActorship({state, prior, current}, count) {
  assert.deepEqual(state.original, original.head.identity);
  assert.equal(state.statistics.historicalLives, 1);
  assert.equal(prior.inventory[item]?.count ?? 0, count);
  assert.equal(current.inventory[item], undefined);
  assert.equal(state.inventory[item], undefined);
}
async function inspectArchive(prefixBytes) {
  return page.evaluate(async ({source, seed, generator, prefixBytes}) => {
    const [{openCheckpointStore}, {LifetimeRecording}, {duplicativeLifePorts}, {GAMEPLAY_DB, GAMEPLAY_STORE}] = await Promise.all([
      import('/src/duplicative-rpg/checkpoint-store.mjs'), import('/src/duplicative-rpg/recording.mjs'),
      import('/src/duplicative-rpg/stock-world-slots.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    ]);
    const sha = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      value => value.toString(16).padStart(2, '0')).join('');
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1', {existingOnly: true});
    let data;
    try { data = await store.load(String(seed)); }
    finally { store.close(); }
    const {revision, state, recordings, runtime} = data;
    async function tape(snapshot, complete) {
      const cursor = new LifetimeRecording(snapshot, complete).cursor();
      const receipts = [];
      let last;
      for (let row; (row = cursor.read());) {
        if (row.receipt?.provenance?.source === source) receipts.push(row);
        last = row;
      }
      return {id: snapshot.id, bytes: snapshot.data.length, count: snapshot.count,
        sha: await sha(snapshot.data), prefixSha: prefixBytes ? await sha(snapshot.data.slice(0, prefixBytes)) : null,
        receipts, last};
    }
    const raw = duplicativeLifePorts(localStorage, indexedDB, seed, 1).indexedDB.open(GAMEPLAY_DB);
    const db = await new Promise((resolve, reject) => {
      raw.onupgradeneeded = () => raw.transaction.abort();
      raw.onerror = () => reject(raw.error);
      raw.onsuccess = () => resolve(raw.result);
    });
    let oldOwner;
    try {
      const tx = db.transaction(GAMEPLAY_STORE, 'readonly');
      const query = tx.objectStore(GAMEPLAY_STORE).get(JSON.stringify(['world:' + seed, generator, 'frontier-survival-v1']));
      oldOwner = await new Promise((resolve, reject) => {
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => resolve(query.result);
      });
    } finally { db.close(); }
    return {revision, clock: state.clock, identity: state.identity, lives: state.lives, runtime,
      discoverySha: await sha(new TextEncoder().encode(JSON.stringify(state.discovery))),
      active: await tape(state.active, false), archived: await Promise.all(recordings.map(row => tape(row, true))), oldOwner};
  }, {...expectations, prefixBytes});
}
function requireArchive(checkpoint) {
  assert.deepEqual(checkpoint.identity, original.head.identity);
  assert.equal(checkpoint.lives, 1);
  assert.equal(checkpoint.runtime.pending, null);
  assert.equal(checkpoint.archived.length, 1);
  const [archive] = checkpoint.archived;
  assert.equal(archive.prefixSha, original.head.sha);
  assert.equal(archive.id, 1);
  assert.deepEqual(archive.receipts, original.recorded);
  assert.deepEqual([archive.last.kind, archive.last.cause], ['death', 'combat']);
  assert.deepEqual(checkpoint.active.receipts, []);
  assert.equal(checkpoint.oldOwner, original.ledger);
}
async function showAdvanced() {
  const close = page.locator('#closeHelp');
  if (!await close.isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
}
async function stockInventory() {
  await showAdvanced();
  const inventory = page.locator('#frontierInventory');
  await inventory.waitFor({state: 'visible'});
  return {quillRows: await inventory.locator('li').filter({hasText: /molted.*kite.*quill/i}).allTextContents(),
    empty: await inventory.locator('#frontierInventoryEmpty').isVisible()};
}
async function checkTransport() {
  assert.equal(await originRefused(), 'ECONNREFUSED');
  await context.setOffline(true);
  const cdp = await context.newCDPSession(page);
  try {
    report.browser = await cdp.send('Browser.getVersion');
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    await cdp.send('Network.setBypassServiceWorker', {bypass: true});
    try {
      const {errorText} = await cdp.send('Page.navigate',
        {url: new URL('nonblock-stage-assets.json?cold-network-probe=history-kite', origin).href});
      assert.equal(errorText, 'net::ERR_INTERNET_DISCONNECTED');
      report.transport = errorText;
    } finally {
      await cdp.send('Network.setBypassServiceWorker', {bypass: false});
    }
  } finally { await cdp.detach(); }
}
try {
  if (mode === '--warm') {
    await assert.rejects(lstat(profile), {code: 'ENOENT'}, 'Use a new private test profile');
    await cp(originalProfile, profile, {recursive: true, errorOnExist: true, force: false, preserveTimestamps: true});
  } else {
    assert.equal(await realpath(profile), profile, 'Use the same private warm profile for the cold process');
    oldWarm = JSON.parse(await readFile(join(run, 'warm.json')));
    assert.ok(oldWarm.pass && oldWarm.checkpoint?.active && oldWarm.before?.active);
    assert.deepEqual(oldWarm.target, target);
  }
  report.stage = mode === '--warm' ? 'authenticate closed v1272 fixture' : 'disconnected second Chromium process';
  await saveReport();
  context = await chromium.launchPersistentContext(profile, {executablePath, offline: true,
    viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true});
  await context.setOffline(true);
  page = await context.newPage();
  await Promise.all(context.pages().filter(other => other !== page).map(other => other.close()));
  configurePage();
  await checkTransport();
  await open(mode === '--warm' ? release : target.release);
  if (mode === '--warm') {
    report.initial = await readiness(1);
    const {profile: sourceProfile} = report.initial;
    const state = report.initialOwner = await waitForOriginalQuills();
    assert.deepEqual([sourceProfile.seed, sourceProfile.generator], [seed, generator]);
    assert.deepEqual([state.revision, state.health, state.inventory[item]], [7, 100, 2]);
    report.before = await inspectArchive(0);
    assert.deepEqual([report.before.revision, report.before.clock, report.before.lives, report.before.active.sha, report.before.oldOwner],
      [7, original.head.clock, 0, original.head.sha, original.ledger]);
    assert.deepEqual(report.before.active.receipts, original.recorded);
    report.beforeUi = await stockInventory();
    assert.equal(report.beforeUi.quillRows.length, 1);
    assert.match(report.beforeUi.quillRows[0], /^2\s/);
    await upgrade();
    report.updated = await readiness(1);
    const carried = await inspectArchive(0);
    assert.deepEqual(carried, report.before);
    assert.equal(report.updated.state.revision, original.head.revision);
    assert.equal(report.updated.state.health, 100);
    report.updatedOwner = await waitForOriginalQuills();
    report.updatedUi = await stockInventory();
    assert.deepEqual(report.updatedUi, report.beforeUi);
    report.graphicsPreset = await page.locator('#renderPreset').inputValue();
    await step('real combat death and ordinary next-life reload');
    report.hostile = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceFixture('goblin', {freeze: false}));
    await saveReport();
    const deathClock = performance.now();
    const navigation = page.waitForNavigation({waitUntil: 'domcontentloaded', timeout: 360000});
    await page.locator('#closeHelp').tap();
    assert.ok((await navigation)?.fromServiceWorker());
    report.deathWallMs = Math.round(performance.now() - deathClock);
    report.afterDeath = await readiness(2);
    assert.deepEqual(report.afterDeath.state.original, original.head.identity);
    assert.equal(report.afterDeath.state.health, 100);
    assert.equal(report.afterDeath.state.statistics.historicalLives, 1);
    assert.ok(report.afterDeath.state.statistics.discoveredColumns >= state.statistics.discoveredColumns);
    report.ended = await inspectArchive(report.before.active.bytes);
    requireArchive(report.ended);
    await step('unaccelerated stock timeline awaits both historical Kite outcomes');
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    const replayClock = performance.now();
    for (const [index, row] of original.recorded.entries()) {
      const projected = await advance(row.at, index + 1);
      requireActorship(projected, index + 1);
      (report.projection ??= []).push({due: row.at, wallMs: Math.round(performance.now() - replayClock), ...projected});
      await saveReport();
    }
    await step('stock current inventory isolation and verified ordinary Save');
    report.afterUi = await stockInventory();
    assert.deepEqual(report.afterUi.quillRows, []);
    await page.locator('#save').tap();
    await page.getByText('Lifetime and discoveries verified and saved', {exact: true}).waitFor();
    report.checkpoint = await inspectArchive(report.before.active.bytes);
    requireArchive(report.checkpoint);
    assert.ok(report.checkpoint.clock >= original.recorded.at(-1).at);
  } else {
    assert.ok(oldWarm.checkpoint.clock < oldWarm.checkpoint.archived[0].last.at,
      'Saved cursor must precede the historical actor’s terminal death');
    report.restored = await readiness(2);
    assert.equal(report.restored.state.revision, oldWarm.checkpoint.revision);
    report.projection = await advance(original.recorded.at(-1).at, 2);
    requireActorship(report.projection, 2);
    report.afterUi = await stockInventory();
    assert.deepEqual(report.afterUi.quillRows, []);
    report.checkpoint = await inspectArchive(oldWarm.before.active.bytes);
    requireArchive(report.checkpoint);
    // Report JSON omits the absent last row on an empty current tape.
    assert.deepEqual(JSON.parse(JSON.stringify(report.checkpoint)), oldWarm.checkpoint);
    report.coldCacheAssets = await verifyInstalledAssets();
    assert.equal(report.coldCacheAssets, 1512);
  }
  assert.deepEqual(report.browserErrors, []);
  report.stage = mode === '--warm' ? 'stock next-life historical replay and save verified' : 'independent offline historical replay recovered';
  report.pass = true;
} catch (error) {
  report.failure = error.stack ?? String(error);
  throw error;
} finally {
  try { await stopPreview(); }
  finally {
    try { await context?.close(); }
    finally { await saveReport(); }
  }
}
