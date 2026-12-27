const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
// One real wound and treatment at a registered Village healers-house, in a detached build that its owner has already prepared.
//   CHROMIUM_EXECUTABLE_PATH=... node tests/civ-village-healer-treatment-browser.mjs STAGE MANIFEST_SHA256 PAIR PAIR_SHA256 NEW_OUTPUT [--preflight]
// The build must already carry an owner-made Village row for this house and its pinned placement contract, and the pair must already hold the placement and road.
// Adapted from civ-garden-court-treatment-browser.mjs; only the source, ward, labels and Village class differ.
// This runner adds neither: when one is missing it stops before opening a browser.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { receiveVillageHealerSite, verifyVillageHealerTreatment, villageHealerHealthRecord } from '../tools/civilization/village-healer-site.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';

const [stageArgument, manifestSha256, pairPath, pairSha256, outputArgument, mode, ...extra] = process.argv.slice(2);
assert.ok(outputArgument && !extra.length && (mode === undefined || mode === '--preflight') && /^[a-f0-9]{64}$/.test(manifestSha256),
  'Pass STAGE MANIFEST_SHA256 PAIR PAIR_SHA256 NEW_OUTPUT [--preflight]');
const stage = resolve(stageArgument), output = resolve(outputArgument), sha = bytes => createHash('sha256').update(bytes).digest('hex');

const manifest = await readFile(join(stage, 'nonblock-stage-assets.json'));
assert.equal(sha(manifest), manifestSha256, 'This is not the pinned build');
const packed = await readFile(pairPath), received = receiveVillageHealerSite(pairPath.endsWith('.gz') ? gunzipSync(packed) : packed, { pairSha256 });
const { scope, plot, source, patient, healerId, approach, pair } = received, staged = path => import(pathToFileURL(join(stage, path)));
const { ordinaryVillageHealerFor, villageHealerWorkday } = await staged('src/civilization/ordinary-village-healer.mjs').catch(() => assert.fail('Blocked: this build has no ordinary Village healer owner'));
const stagedSource = ordinaryVillageHealerFor(plot), { key, intents, displayName } = villageHealerWorkday(stagedSource);
assert.deepEqual(JSON.parse(JSON.stringify(stagedSource)), JSON.parse(JSON.stringify(source)), 'Blocked: this build registers a different healer source');
const root = new URL('http://localhost/assets/civilization/');
const { catalog } = await (await staged('src/civilization/ordinary-desert-production.mjs')).openOrdinaryDesertProduction({ assets: root, fetcher: async url =>
  new Response(await readFile(join(stage, 'assets/civilization', new URL(url).pathname.slice(root.pathname.length)))) });
const row = catalog.get(plot.canonicalId);
assert.ok(row?.sourceVersion === plot.sourceVersion && row.settlements.includes(source.settlement ?? 'village') && /^[a-f0-9]{64}$/.test(source.placementContractSha256 ?? '') &&
  sha(JSON.stringify(row.placement)) === source.placementContractSha256, 'Blocked: this build\'s own catalog does not approve this healers-house for Villages under its pinned contract');
if (mode) {
  console.log(JSON.stringify({ ready: true, scope, plot, patient, healerId, walk: approach.length, pairSha256, manifestSha256, installed: false }));
  process.exit(0);
}

await mkdir(output);
const probe = createServer().listen(0, '127.0.0.1');
await new Promise(ready => probe.once('listening', ready));
const { port } = probe.address(), origin = 'http://127.0.0.1:' + port;
await new Promise(closed => probe.close(closed));
const server = spawn(process.execPath, [fileURLToPath(new URL('../tools/devkit/preview.mjs', import.meta.url)), String(port)], { cwd: stage, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ready, failed) => { server.stdout.once('data', ready); server.once('exit', code => failed(Error('Preview server stopped: ' + code))); });

const { chromium } = __prestigeInstalledDependency, launch = origin + '/?alpha-preview';
const report = { scope, plot, pairSha256, manifestSha256, candidateOnly: true, installed: false, admitted: false, errors: [], steps: [] };
const started = performance.now(), step = message => report.steps.push({ message, seconds: Math.round(performance.now() - started) / 1000 });
let journal;
const record = async () => { await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n'); if (journal) await writeFile(join(output, 'journal.json'), journal); };

async function openBrowser() {
  const startedMs = Date.now();
  const context = await chromium.launchPersistentContext(join(output, 'profile'), { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: process.env.CHROMIUM_ARGS?.split(' '), viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
  const page = context.pages()[0] ?? await context.newPage(), aid = page.getByRole('button', { name: 'Ask ' + displayName + ' for aid', exact: true });
  page.on('pageerror', error => report.errors.push(error.message));
  const wait = (test, argument, timeout = 240000) => page.waitForFunction(test, argument, { timeout, polling: 90 }).then(handle => handle.jsonValue());
  return { startedMs, context, page, wait, aid,
    enterWorld: () => wait(({ seed, generator }) => {
      const profile = window.__mythwroughtTest?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator && document.querySelector('#scene').dataset.mobWriter === 'active' &&
        window.__mythwroughtTest.mobStatus().healthAuthority === 'canonical';
    }, scope, 420000),
    closeHelp: async () => { if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap(); },
    stand: ([x, feet, z]) => page.evaluate(([x, feet, z]) => window.__mythwroughtTest.teleportCave(x, feet, z), [Math.floor(x), feet, Math.floor(z)]),
    async walk(stops) {
      const { completed, blocked } = await walkStockStopBatch(page, stops, -.6);
      assert.ok(!blocked, 'The patient could not walk on: ' + JSON.stringify(blocked));
      return completed.length;
    },
    async picture(name, target) {
      await page.evaluate(target => new Promise(ready => { window.__mythwroughtTest.aimAtStagedPoint(...target); requestAnimationFrame(() => requestAnimationFrame(ready)); }), target);
      await page.screenshot({ path: join(output, name) });
    },
    /** One reading of the healer, the patient and the offered treatment, taken together. */
    meet: (intent, offered) => wait(({ site, intent, offered }) => {
      const game = window.__mythwroughtTest, clinic = game.ordinaryClinic(site), { healer, treatment } = clinic ?? {};
      return healer?.actor?.grounded && healer.intent === intent && (offered === undefined || offered === Boolean(treatment)) &&
        { healer, treatment, pose: game.m5ObservedPose(), health: game.mobStatus().health };
    }, { site: scope.site, intent, offered }, 600000),
    /** The real button, and what the game says back. */
    async ask(answer) {
      if (answer !== 'already full') {
        await aid.tap({ timeout: 15000 });
        return wait(answer => { const text = document.querySelector('#status')?.textContent; return text?.includes(answer) && text; }, answer, 15000);
      }
      // Full-health requests are idempotent; the click can be lost during cold UI settling.
      // Retry bounded real input only while health and the authentic ledger remain unchanged.
      const before = await this.read(), failures = [];
      for (let attempt = 0; attempt < 3; attempt++) {
        assert.equal(await page.evaluate(() => window.__mythwroughtTest.mobStatus().health), 100);
        assert.equal((await this.read()).bytes, before.bytes);
        try {
          await aid.tap({ timeout: 3000 });
          const answerText = await wait(answer => { const text = document.querySelector('#status')?.textContent; return text?.includes(answer) && text; }, answer, 3000);
          assert.equal((await this.read()).bytes, before.bytes);
          return answerText;
        } catch (error) { failures.push({ reason: error.message, status: await page.locator('#status').textContent() }); }
      }
      throw new Error('Full-health request did not return authentic refusal: ' + JSON.stringify(failures));
    },
    read: async () => {
      const [, , generation] = villageHealerHealthRecord(scope, source.biome, source.settlement ?? 'village'), bytes = await readOrdinaryServiceLedger(page, scope, generation);
      const workday = await page.evaluate(async key => {
        const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
        return mountainV8Storage(localStorage).getItem(key);
      }, 'mythwrought-civ-' + scope.site + ':' + key + '-workday-v1:' + scope.seed);
      return { bytes, journalSha256: bytes && sha(bytes), workdaySha256: workday && sha(workday), receipt: await readOrdinaryPlacementReceipts(page, scope) };
    } };
}

try {
  const warm = await openBrowser(), { page } = warm;
  await page.route(origin + '/native-stage-start', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(origin + '/native-stage-start');
  assert.equal(await page.evaluate(async () => (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported), true);
  await warm.wait(() => Boolean(navigator.serviceWorker.controller), undefined, 420000);
  step('the pinned build is installed for offline use');
  await recoverScopedSettlementFixture(page, { identity: scope, placement: pair.placement, paving: pair.paving,
    expected: [received.placementSha256, received.pavedStageSha256], name: describeProceduralSettlement(received.site).name });
  await page.evaluate(async () => localStorage.setItem((await import('/src/render-budget.mjs')).RENDER_PREF, 'battery'));
  await page.goto(launch, { waitUntil: 'domcontentloaded' });
  await warm.enterWorld();
  assert.deepEqual(JSON.parse((await warm.read()).bytes).receipts, [], 'This patient has been wounded or treated before');
  step('the stock placement owner signed the exact healers-house and road; no wound yet');
  await warm.closeHelp();
  await warm.stand(approach[0]);
  await warm.wait(() => { const pose = window.__mythwroughtTest.m5ObservedPose(); return pose.onGround && !pose.creative; });
  report.warm = { startedMs: warm.startedMs, commute: (await warm.meet(intents.travel[0])).healer };
  step('the healer is walking the derived route to the treatment room');

  // A valid placement is not a promise that a randomly chosen nearby creature can
  // reach the patient. Use the real grounded road positions already authenticated
  // for this site, and bound the time spent waiting on the actual stock attack.
  const woundStart = approach[0], woundPositions = approach.slice(1).filter(([x,y,z]) =>
    Math.abs(y-woundStart[1]) <= .25 && Math.hypot(x-woundStart[0],z-woundStart[2]) >= .9 &&
    Math.hypot(x-woundStart[0],z-woundStart[2]) <= 2.5).slice(0,3);
  report.warm.goblinAttempts = [];
  for (const position of [...woundPositions, undefined]) {
    let fixture;
    try {
      fixture = await page.evaluate(position => window.__mythwroughtTest.mobAcceptanceFixture('goblin',
        { freeze: false, preserveCitizens: true, ...(position ? { position } : {}) }), position);
      report.warm.goblin = fixture.entityId;
      await warm.wait(() => { const { health } = window.__mythwroughtTest.mobStatus(); return health > 0 && health < 100; }, undefined, 15000);
      report.warm.goblinAttempts.push({ position: fixture.position, landed: true });
      break;
    } catch (error) {
      report.warm.goblinAttempts.push({ position: fixture?.position ?? position ?? null, landed: false, reason: error.message });
      const health = await page.evaluate(() => window.__mythwroughtTest.mobStatus().health);
      if (fixture && health > 0 && health < 100) { report.warm.goblinAttempts.at(-1).landed=true; break; }
      assert(health === 100, 'Unexpected patient damage or death during stock attack setup');
    }
  }
  assert(report.warm.goblinAttempts.at(-1)?.landed, 'No real stock goblin attack from connected road positions');
  await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceFixture('rabbit', { freeze: false, preserveCitizens: true }));
  step('a stock goblin wounded the patient on the road');
  await warm.stand(approach[0]);
  await warm.picture('front.png', [plot.origin[0] + source.station.entrance.at[0] + .5, plot.origin[1] + 4, plot.origin[2] + source.station.entrance.at[2]]);
  report.warm.walkedIn = 1 + await warm.walk(approach.slice(1, -1));
  const beside = await warm.meet(intents.rest[0], false);
  report.warm.beside = { ...beside, offered: await warm.aid.isVisible() };
  step('one cell from the healer there is no treatment');
  report.warm.walkedIn += await warm.walk(approach.slice(-1));
  const { healer, pose } = await warm.meet(intents.rest[0], true);
  await warm.aid.waitFor({ timeout: 240000 });
  await warm.picture('ward.png', [healer.actor.position[0], healer.actor.position[1] + 1.5, healer.actor.position[2]]);
  report.warm.aid = await warm.ask(displayName + ' restored');
  report.warm.again = await warm.ask('already full');
  Object.assign(report.warm, { healer, pose, health: await page.evaluate(() => window.__mythwroughtTest.mobStatus().health) });
  step('the healer treated the patient once');
  report.warm.walkedOut = 1 + await warm.walk(approach.toReversed().slice(1));
  report.warm.returned = (await warm.meet(intents.rest[1])).healer;
  step('the patient walked back to the road and the healer finished the shift');

  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap({ timeout: 65000 });
  report.saved = await page.locator('#status').textContent();
  const { bytes, ...held } = await warm.read();
  journal = bytes;
  Object.assign(report.warm, held);
  await warm.context.close();
  report.warm.closedMs = Date.now();
  step('the normal Settings Save confirmed');
  await record();

  server.removeAllListeners('exit');
  await new Promise(stopped => { server.once('exit', stopped); server.kill(); });
  report.originClosed = await fetch(launch).then(() => 'still open', error => error.cause?.code);
  const cold = await openBrowser(), response = await cold.page.goto(launch, { waitUntil: 'domcontentloaded' });
  report.cold = { startedMs: cold.startedMs, fromServiceWorker: response.fromServiceWorker() };
  await cold.enterWorld();
  const { bytes: reopened, ...recovered } = await cold.read();
  assert.equal(reopened, journal, 'The offline browser recovered a different health record');
  await cold.closeHelp();
  report.cold.healthBeforeTravel = await cold.page.evaluate(() => window.__mythwroughtTest.mobStatus().health);
  // The warm run already proved every real road and door in both directions.
  // Cold recovery tests the exact grounded treatment anchor and unchanged saved ledger;
  // a second road trip can expose the restored patient to fresh, legitimate monster damage.
  assert.deepEqual(approach.at(-1).map((n,i)=>i===1?n:Math.floor(n)), patient);
  await cold.stand(approach.at(-1));
  report.cold.recoveryApproach = 'source-authenticated grounded patient anchor after warm route proof';
  report.cold.healthAfterTravel = await cold.page.evaluate(() => window.__mythwroughtTest.mobStatus().health);
  await record();
  const met = await cold.meet(intents.rest[0], true);
  await cold.aid.waitFor({ timeout: 240000 });
  await cold.picture('ward-offline.png', [met.healer.actor.position[0], met.healer.actor.position[1] + 1.5, met.healer.actor.position[2]]);
  // A new canonical wound does not invalidate the recovered treatment. Never
  // press aid when hurt: that would produce a second real treatment.
  const readHealth=()=>cold.page.evaluate(()=>window.__mythwroughtTest.mobStatus().health);
  let again='not-requested-canonical-damage', currentHealth=await readHealth();
  if(currentHealth===100) {
    try { again=await cold.ask('already full'); }
    catch(error) { currentHealth=await readHealth();if(currentHealth===100)throw error; }
  }
  const postRecoveryJournal=(await cold.read()).bytes;
  currentHealth=await readHealth();
  if(again!=='Your health is already full.')assert.ok(currentHealth<100);
  Object.assign(report.cold,recovered,{healer:met.healer,pose:met.pose,health:currentHealth,again,postRecoveryJournal});
  // The typed verifier requires the original saved record and permits only
  // a complete, strictly verified damage-only suffix (no second aid).
  const { glError, contextLost } = await cold.page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  Object.assign(report.cold, { glError, contextLost });
  await cold.context.close();
  step('a separate offline browser recovered the same healer, workday and treatment');
  report.installed = true;
  verifyVillageHealerTreatment({ report, journal, received });
  report.verified = true;
} catch (error) {
  report.failure = String(error?.stack ?? error);
  throw error;
} finally {
  await record();
  server.kill();
}
console.log(JSON.stringify({ verified: true, reportSha256: sha(await readFile(join(output, 'report.json'))), journalSha256: sha(journal), seconds: report.steps.at(-1).seconds }));
