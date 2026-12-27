// Supplement to a finished civ-reviewed-general-store-browser.mjs pet-shop run.
// From that exact staged checkout, after the player and verifier closed:
// cp -a --no-preserve=links "$RUN/profile" "$COPY"    # a fresh sibling ending in -feed-copy
// CHROMIUM_EXECUTABLE_PATH=/usr/lib/chromium/chromium node ../check-live-feed.mjs "$RUN" "$COPY" "$NEW_OUT"
// The only creature setup is the localhost stock acceptance cow. Neither this
// script nor the player starts an origin server, imports a save or edits storage.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
const [runPath, copyPath, outPath, ...extra] = process.argv.slice(2);
assert.ok(runPath && copyPath && outPath && !extra.length, 'Pass COMPLETED_RUN CLOSED_PROFILE-feed-copy NEW_OUT');
const run = await realpath(runPath), copy = await realpath(copyPath);
const out = resolve(await realpath(dirname(outPath)), basename(outPath));
const outside = (path, root) => !path.startsWith(root + sep) && path !== root;
assert.ok(copy === resolve(copyPath) && basename(copy).endsWith('-feed-copy') && outside(copy, run)
  && outside(run, copy) && outside(out, run) && outside(out, copy), 'Use a separate, closed copy and new sibling evidence directory');
async function independent(dir) {
  for (const child of await readdir(dir)) {
    const name = resolve(dir, child), meta = await lstat(name);
    assert(!child.startsWith('Singleton') && !meta.isSymbolicLink(), 'Linked or active profile at ' + name);
    if (meta.isDirectory()) await independent(name);
    else assert(meta.isFile() && meta.nlink === 1, 'Not an independent file at ' + name);
  }
}
const sha = b => createHash('sha256').update(b).digest('hex');
const stock = name => import(pathToFileURL(resolve(name)).href);
const { petShopSources } = await stock('src/civilization/original-pet-shops.mjs');
const { livestockFeedItem } = await stock('src/civilization/rimecroft-feed-stock.mjs');
const { combinedVillagePlacementScope } = await stock('src/civilization/service-placement.mjs');
const { rimecroftFeedSiteAt } = await stock('src/civilization/rimecroft-feed-receiving.mjs');
const { privateCivilizationActor, readPrivateInventory } = await stock('src/age-of-integration/private-inventory-ports.mjs');
const { livestockFeedSource, planLivestockFeedDebit } = await stock('src/age-of-integration/livestock-feed-intent.mjs');
const { V8_STORAGE_PREFIX } = await stock('src/manual-biomes/mountain-v8-isolated-storage.mjs');
const { mobSaveKey } = await stock('src/mobs/live-game.mjs');
const { saveFingerprint } = await stock('src/persistence.mjs');
const { readOrdinaryServiceLedger, readOrdinaryPlacementReceipts } = await stock('tests/helpers/civ-ordinary-service-ledger.mjs');
const { readDocumentHistory, retireSavedTab } = await stock('tests/helpers/civ-prestige-cold-custody.mjs');
const receiptBytes = await readFile(resolve(run, 'job-ready-receipt.json'));
const { source, version, scope, pins, role, ware, contract, installedFunctional, admitted } = JSON.parse(receiptBytes);
const shop = petShopSources.find(s => s.canonicalId === source && s.sourceVersion === version);
assert.ok(shop && role === 'shopkeeper' && contract === shop.placementSha256 && ware === livestockFeedItem.id && installedFunctional && admitted === false);
const check = async (path, digest) => {
  const bytes = await readFile(path);
  assert.equal(sha(bytes), digest, path + ' has a different hash');
  return bytes.toString();
};
const manifest = JSON.parse(await check('nonblock-stage-assets.json', pins.manifest));
const original = JSON.parse(await check(resolve(run, 'report.json'), pins.report));
const audit = JSON.parse(await check(resolve(run, 'cold-audit.json'), pins.coldAudit));
const paid = await check(resolve(run, 'ledger.json'), pins.ledger), before = JSON.parse(paid);
const placement = original.held.receipt, { origin } = original.custody, rosterKey = V8_STORAGE_PREFIX + mobSaveKey(scope.seed);
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.deepEqual(original.scope, scope);
assert.deepEqual([original.plot.canonicalId, original.plot.sourceVersion, original.plot.turns, original.pairSha256, original.manifestSha256],
  [source, version, 0, pins.pair, pins.manifest]);
assert.deepEqual([original.installed, original.verified, original.jobReady, original.errors, original.originClosed,
  original.saved, original.cold.fromServiceWorker, original.warm.ledgerSha256, original.cold.ledgerSha256],
  [true, true, true, [], 'ECONNREFUSED', 'World edits verified and saved', true, pins.ledger, pins.ledger]);
const account = combinedVillagePlacementScope(scope);
assert.equal(before.scope, JSON.stringify([account.worldId, account.profileId, account.generation]));
const trades = before.receipts.filter(r => r.request.source === 'civ:commerce:action').map(r => JSON.parse(r.outcome));
assert.deepEqual(trades.map(t => [t.merchantId, t.itemId, t.side, t.quantity, t.totalUnits]),
  [[source, ware, 'buy', 1, 120], [source, ware, 'sell', 1, 80], [source, ware, 'buy', 1, 120]]);
assert.equal(before.receipts.at(-1).request.source, 'civ:commerce:restock');
const inv = raw => readPrivateInventory(raw.state, privateCivilizationActor);
assert.equal(inv(before).stock[ware], 1);
assert(!before.receipts.some(r => r.request.source === livestockFeedSource));
const route = shop.paired.publicCourses[0].route;
const absolute = cell => cell.map((v, i) => v + original.plot.origin[i]);
const [x, y, z] = absolute(route.at(-1)), [u, v, w] = absolute(route.at(-3));
const delta=shop.key==='dunepaw'?[0,0,-2]:[2,0,0];
assert.deepEqual([u - x, v - y, w - z], delta, 'Needs a real, clear straight section of the authored public aisle');
const stance = [x + .5 + .175*delta[0], y, z + .5 + .175*delta[2]], target = [u + .5, v, w + .5];
for (const position of [stance, target]) assert.equal(rimecroftFeedSiteAt(scope.seed, position), scope.site);
await independent(copy);
const asJson = value => JSON.parse(JSON.stringify(value));
assert.deepEqual(asJson(await readDocumentHistory(copy, original.custody)), audit.documentHistory);
const { installedBrowserDependency } = await stock('tools/civilization/ordinary-theater-browser-dependency.mjs');
const {chromium,executablePath,identity}=installedBrowserDependency({requireFromLauncher:createRequire(resolve('tests/civ-reviewed-general-store-browser.mjs'))});
const {armPrestigeQualification,verifyPrestigeQualification}=await stock('tests/helpers/civ-reviewed-offline-stage.mjs');
const pairPins=[placement.placementSha256,placement.pavedStageSha256];
assert(original.prestigeQualification?.length===2 && original.prestigeQualification.every(entry=>entry.active&&entry.naturalBirthAllowed===false));
const start = Date.now();
await mkdir(out);
const report = { browserDependencies:identity, schema: 'mythwrought.pet-shop-supplemental-feed.v1', source, version, contract, scope, role, ware, pins,
  scriptSha256: sha(await readFile(new URL(import.meta.url))), jobReceiptSha256: sha(receiptBytes),
  origin, copyHistorySha256: audit.documentHistory.sha256, placement, stance, target,
  setup: 'Separate copy of closed proof profile, stock untamed acceptance cow in public aisle, stock camera and player positioning',
  naturalSpawn: false, admitted: false, passed: false, errors: [], launches: [], files: {} };
const save = async (name, bytes) => {
  await writeFile(resolve(out, name), bytes);
  report.files[name] = sha(bytes);
};
const progress = async name => {
  report.elapsedSeconds = (Date.now() - start) / 1000;
  report.phase = name;
  await writeFile(resolve(out, 'feed-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(report.elapsedSeconds + 's ' + name);
};
let context, page, animal, post, marker;
const ledger = () => readOrdinaryServiceLedger(page, scope);
const physical = async () => asJson(await readOrdinaryPlacementReceipts(page, scope));
const wait = (fn, arg, timeout = 180000) => page.waitForFunction(fn, arg, { timeout, polling: 120 }).then(h => h.jsonValue());
const picture = async name => save(name, await page.screenshot());
const stopped = async () => {
  const code = await fetch(origin, { signal: AbortSignal.timeout(4000) }).then(() => 'listening', e => e.cause?.code);
  assert.equal(code, 'ECONNREFUSED', 'The original server must remain stopped');
  return code;
};
async function launch(name, expected) {
  const launch = { name, before: await stopped(), start: Date.now() };
  report.launches.push(launch);
  context = await chromium.launchPersistentContext(copy, { executablePath,
    headless: true, args: process.env.CHROMIUM_ARGS?.split(' '), viewport: { width: 932, height: 520 }, isMobile: true, hasTouch: true });
  await context.setOffline(true);
  assert(context.pages().every(p => p.url() === 'about:blank'));
  page = context.pages()[0] ?? await context.newPage();
  assert(await armPrestigeQualification(page,origin,scope,pairPins));
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('crash', () => report.errors.push('renderer crashed'));
  page.setDefaultTimeout(180000);
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  launch.fromServiceWorker = response.fromServiceWorker();
  launch.documentSha256 = sha(await response.body());
  assert(launch.fromServiceWorker && launch.documentSha256 === manifest.assets['./']);
  await wait(s => {
    const t = window.__mythwroughtTest, p = t?.fourBiomeProfile();
    return p?.seed === s.seed && p.generator === s.generator && t.ordinarySettlementStatus().saveLease
      && document.querySelector('#scene').dataset.mobWriter === 'active';
  }, scope);
  launch.ecology=await verifyPrestigeQualification(page,scope,pairPins);
  assert(launch.ecology.active);
  // Some Chromium builds change the tab-level network setting on a
  // service worker navigation. Confirm it again on the live page as well.
  if (await page.evaluate(() => navigator.onLine)) {
    const network=await context.newCDPSession(page);
    await network.send('Network.enable');
    await network.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    await wait(()=>navigator.onLine===false, null, 5000);
    launch.tabOfflineReasserted=true;
  }
  launch.offline = await page.evaluate(() => !navigator.onLine);
  assert(launch.offline);
  assert.deepEqual(await physical(), placement);
  const raw = await ledger();
  assert.equal(raw, expected, 'Unexpected ledger on offline launch');
  launch.ledgerSha256 = sha(raw);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.evaluate(([[a, b, c],point]) => {
    const t = window.__mythwroughtTest;
    t.teleportCave(Math.floor(a), b, Math.floor(c), { offsetX: a - Math.floor(a), offsetZ: c - Math.floor(c) });
    t.aimAtStagedPoint(point[0],b+1.55,point[2]);
  }, [stance,target]);
  launch.pose = await wait(([a, b, c]) => {
    const t = window.__mythwroughtTest, p = t.m5ObservedPose();
    return p.onGround && !p.creative && t.flightInfo().resident && Math.hypot(p.x - a, p.feet - b, p.z - c) < .05 && p;
  }, stance);
  launch.feed = await page.evaluate(() => window.__mythwroughtTest.rimecroftFeedStatus());
  assert(launch.feed.bound && !launch.feed.recovery);
  launch.clerk = await page.evaluate(site => window.__mythwroughtTest.ordinaryVillageWorkday('shopkeeper', site), scope.site);
  assert.equal(launch.clerk?.id, original.cold.workers[0].w.id);
  assert.equal(await ledger(), expected);
}
async function close() {
  const row = report.launches.at(-1);
  row.endedOffline = await page.evaluate(() => !navigator.onLine);
  assert(row.endedOffline);
  await retireSavedTab(page, origin);
  await context.close();
  context = null;
  row.closed = Date.now();
  row.after = await stopped();
}
const openMenu = async () => {
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
};
const info = () => page.locator('#mobInfo').textContent();
const status = async () => {
  await openMenu();
  await page.locator('#mobStatus').tap();
  await page.locator('#mobInfo').scrollIntoViewIfNeeded();
  return info();
};
async function observeRoster(name, fed) {
  const raw = await page.evaluate(k => localStorage.getItem(k), rosterKey);
  const envelope = JSON.parse(raw);
  assert.equal(saveFingerprint(envelope.payload), envelope.checksum);
  const data = JSON.parse(envelope.payload), actor = data.engine.entities.find(a => a.id === animal);
  assert.equal(actor?.species, 'cow');
  assert(actor.health > 0 && !data.creativeSpawnIds?.includes(animal));
  assert.deepEqual(actor.position, target);
  assert(data.tamed.some(([id, owner]) => id === animal && owner === 'player') && data.stayingTames.includes(animal));
  const graze = data.livestockCare?.find(([id]) => id === animal)?.[1] ?? 0;
  if (fed) {
    assert.deepEqual(data.livestockFeedReceipt, marker);
    assert(graze > 0 && graze <= 120000);
  } else {
    assert.equal(graze, 0);
    assert(!data.livestockFeedReceipt);
  }
  await save(name + '-roster.json', raw);
  return { actor, graze, owner: 'player', staying: true, feedReceipt: data.livestockFeedReceipt };
}
function checkDebit() {
  const after = JSON.parse(post);
  assert.equal(after.scope, before.scope);
  assert.equal(after.revision, before.revision + 1);
  assert.deepEqual(after.receipts.slice(0, -1), before.receipts);
  const last = after.receipts.at(-1), { request } = last;
  assert.deepEqual([request.actorId, request.source, request.expectedRevision, last.revision],
    [privateCivilizationActor, livestockFeedSource, before.revision, after.revision]);
  const outcome = JSON.parse(last.outcome);
  assert.deepEqual([outcome.itemId, outcome.units, outcome.intent.animalId], [ware, 1, animal]);
  const plan = planLivestockFeedDebit(request, before.state, account, intent => intent.animalId === animal);
  assert(plan);
  assert.deepEqual([last.outcome, last.claim, after.state], [plan.outcome, plan.claim, plan.state]);
  assert.equal(inv(after).stock[ware] ?? 0, 0);
  assert.deepEqual(JSON.parse(after.state).merchantAccount, JSON.parse(before.state).merchantAccount);
  marker = { scope: JSON.parse(after.scope), revision: after.revision, attemptId: request.attemptId };
  report.debit = { receipt: last, revisions: [before.revision, after.revision], inventory: [inv(before), inv(after)],
    merchantUnchanged: true, beforeSha256: pins.ledger, afterSha256: sha(post) };
}
async function witness(phase) {
  const snapshot = await wait(id => {
    const t = window.__mythwroughtTest, s = t.mobAcceptanceSnapshot(id);
    return document.querySelector('#scene').dataset.mobWriter === 'active' && s.tracked && s;
  }, animal);
  assert.deepEqual(snapshot.tracked.position, target);
  assert(!snapshot.contextLost && !snapshot.glError);
  await page.evaluate(([a, b, c]) => window.__mythwroughtTest.aimAtStagedPoint(a, b + .65, c), target);
  const hud = await status();
  assert.match(hud, /grazed recently/);
  await picture(phase + '-status.png');
  await page.locator('#closeHelp').tap();
  const drawn = await wait(id => {
    const t = window.__mythwroughtTest, s = t.mobAcceptanceSnapshot(id);
    return s.tracked && s.visible && s.drawn > 0 && t.flightInfo().resident &&
      Number(document.querySelector('#scene').dataset.pack5PendingPages) === 0 && s;
  }, animal);
  assert.deepEqual(drawn.tracked.position, target);
  assert(!drawn.contextLost && !drawn.glError);
  await picture(phase + '-cow.png');
  return { hud, tracked: drawn.tracked, drawn: drawn.drawn, glError: drawn.glError, contextLost: drawn.contextLost };
}
try {
  await progress('verified closed copy and paid-sale provenance');
  await launch('feed', paid);
  await openMenu();
  report.fixture = await page.evaluate(position =>
    window.__mythwroughtTest.mobAcceptanceFixture('cow', { freeze: false, preserveCitizens: true, position }), target);
  animal = report.fixture.entityId;
  assert(animal && report.fixture.speciesId === 'cow' && report.fixture.worldSeed === scope.seed);
  assert.deepEqual(report.fixture.position, target);
  report.untamedStatus = await status();
  await page.locator('#mobInteract').tap();
  report.tame = await info();
  assert.match(report.tame, /Cow tamed/);
  await page.locator('#mobStay').tap();
  report.stay = await info();
  assert.match(report.stay, /Cow ordered to stay/);
  report.hungry = await observeRoster('hungry', false);
  assert.doesNotMatch(await status(), /grazed recently/);
  assert.equal(await ledger(), paid);
  await progress('owned, staying and hungry before debit');
  await page.getByRole('button', { name: 'FEED OWNED ANIMAL', exact: true }).tap();
  report.feed = await wait(() => {
    const s = window.__mythwroughtTest.rimecroftFeedStatus();
    return s.result && { ...s, status: document.querySelector('#status').textContent };
  }, null, 60000);
  assert.equal(report.feed.result, 'applied');
  post = await ledger();
  await save('feed-ledger.json', post);
  checkDebit();
  report.fed = await observeRoster('fed', true);
  await progress('one paid feed debited and care recorded');
  report.warm = await witness('fed');
  await openMenu();
  await page.locator('#save').tap();
  report.settingsSave = await wait(() => {
    const text = document.querySelector('#status')?.textContent;
    return text === 'World edits verified and saved' && text;
  }, null, 60000);
  await picture('settings-save.png');
  report.saved = await observeRoster('saved', true);
  assert.deepEqual(await physical(), placement);
  assert.equal(await ledger(), post);
  await close();
  await progress('Settings Save confirmed and browser closed');
  await launch('reopen', post);
  report.reopened = await observeRoster('reopened', true);
  report.cold = await witness('reopened');
  assert.equal(await ledger(), post);
  assert.deepEqual(await physical(), placement);
  await close();
  assert.deepEqual(report.errors, []);
  report.passed = true;
  await progress('offline reopen verified unchanged post-feed ledger, owned cow and graze');
} catch (error) {
  report.failure = String(error.stack ?? error);
  if (page && !page.isClosed()) {
    report.failureState = await page.evaluate(() => {
      const t = window.__mythwroughtTest;
      return { pose: t?.m5ObservedPose(), feed: t?.rimecroftFeedStatus(), status: document.querySelector('#status')?.textContent,
        info: document.querySelector('#mobInfo')?.textContent, writer: document.querySelector('#scene')?.dataset.mobWriter };
    }).catch(() => null);
    await picture('failure.png').catch(() => {});
  }
  await progress('failed');
  throw error;
} finally {
  await context?.close().catch(() => {});
}
