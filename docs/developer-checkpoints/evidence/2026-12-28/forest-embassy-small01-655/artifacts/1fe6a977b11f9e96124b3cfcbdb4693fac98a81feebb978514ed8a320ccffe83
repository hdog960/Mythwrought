const __prestigeInstalledDependency=ordinaryTheaterBrowserDependency({requireFromLauncher:exactRunnerRequire(import.meta.url)});
import { createRequire as exactRunnerRequire } from 'node:module';
import { bankLanternSupport } from '../src/civilization/bank-lantern-support.mjs';
import { BLOCK, chunkCoord } from '../src/voxel.mjs';
import { sectionChunkRadius } from '../src/depth.mjs';
// node tests/civ-finance-clerk-browser.mjs RESULTS_DIRECTORY [--preflight]
// The native report covers the full route. This test moves the observer between stops,
// never moves the worker and uses the installed game for all three journal actions.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, isAbsolute, join } from 'node:path';
import { buildStageCacheManifest } from '../scripts/ci/build-stage-cache-manifest.mjs';
import { ledgerService } from '../src/civilization/ordinary-ledger-clerk.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement, settlementLandmarkId } from '../src/civilization/settlement-identity.mjs';
import { routePosition } from '../src/civilization/workplace-citizen.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { RENDER_PREF } from '../src/render-budget.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { clerkTravelWatch } from './helpers/civ-clerk-meeting.mjs';
import { aimStockVoxel, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';
import { installPrestigeShell } from './helpers/civ-prestige-install.mjs';
import { readDocumentHistory, retireSavedTab } from './helpers/civ-prestige-cold-custody-observed.mjs';
import { recoverScopedSettlementFixture,armPrestigeQualification,verifyPrestigeQualification,assertPrestigeQualificationLaunch } from './helpers/civ-reviewed-offline-stage.mjs';
import {trackShopPlayer} from '../tools/civilization/shop-survival.mjs';
import {exactEmbassyRows,checkEmbassyPlan,captureEmbassy} from './helpers/civ-embassy-strict-exterior.mjs';

const [directory,...options]=process.argv.slice(2),option=options.includes('--preflight'),visualOnly=options.includes('--visual-only'),authorityOption=options.find(x=>x.startsWith('--root-authorization='));
assert(directory&&options.every(x=>['--preflight','--visual-only'].includes(x)||x===authorityOption));if(!option){assertPrestigeQualificationLaunch();assert(authorityOption,'Root signed reservation required');}
const profileRoot=process.env.MW_PRESTIGE_PROFILE_ROOT;assert(profileRoot&&isAbsolute(profileRoot),'Explicit private profile root required before dispatch');const profileParent=await realpath(profileRoot);assert((await stat(profileParent)).isDirectory()&&join(profileParent,'mw-XXXXXX','p').length<=64,'Set MW_PRESTIGE_PROFILE_ROOT to a short existing private directory');
const file = name => resolve(directory, name);
const json = value => JSON.stringify(value, null, 2) + '\n';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => sha(JSON.stringify(value));
const [pairBytes, nativeBytes, sourceBytes, manifestBytes] = await Promise.all([
  readFile(file('native-pair.json')), readFile(file('native-report.json')),
  readFile(file('original.json')), readFile('nonblock-stage-assets.json'),
]);
const manifest = JSON.parse(manifestBytes), { assets } = manifest;
assert.deepEqual(await buildStageCacheManifest(process.cwd()), manifest, 'Changed installed asset set');
const { placement, paving } = JSON.parse(pairBytes), scope = villagePlacementStageScope(placement);
assert(consecutiveVillageRoadStages(placement, paving, scope));
const stage = openVillagePlacementStage(paving, scope).stage, [plot] = stage.plots;
assert(stage.plots.length === 1 && !stage.extension && stage.road.length);
const { canonicalId, sourceVersion } = plot, category = canonicalId.split(':')[1];
const original = JSON.parse(sourceBytes), native = JSON.parse(nativeBytes), [result] = native.results;
const site = describeProceduralSettlement(native.site), expected = [sha(placement), sha(paving)];
assert(['guildhall', 'bank', 'embassy'].includes(category));
assert.deepEqual([original.id, original.category ?? original.type, sha(sourceBytes)], [canonicalId, category, sourceVersion]);
assert.deepEqual([site.id, native.saveUnchanged, result.state, result.canonicalId, result.sourceVersion,
  result.accepted.origin, result.accepted.turns, result.accepted.stageSha256, result.accepted.pavedStageSha256],
[scope.site, true, 'native-placement', canonicalId, sourceVersion, plot.origin, plot.turns, ...expected]);
const { route, records, council, fixtures, customerRoute = route } = result.accepted.interiors.clerk;
assert(route.length > 1 && fixtures.length > 0);
const { catalog } = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async url => new Response(await readFile('assets/civilization/' + new URL(url).pathname.slice(1))) });
const entry = catalog.get(canonicalId);
assert(entry?.sourceVersion === sourceVersion && entry.settlements.includes(site.classification));
assert.deepEqual(await catalog.loadBlueprint(canonicalId, { settlement: site.classification, version: sourceVersion }), original);
assert.equal(canonicalId,'r4:embassy:enchanted-forest:small:01');assert.equal(sourceVersion,'dc537881b90c757c14871eec0cf2591788c29d36d11979019a09734951077320');assert.equal(scope.site,'civ:surface-v1:937901:1:1');assert(!visualOnly,'First exact role only');
const cameraBytes=await readFile(file('exterior-plan.json')),camera=JSON.parse(cameraBytes),rows=exactEmbassyRows(original,plot);assert(await checkEmbassyPlan(paving,rows,camera,{plot,manifestSha256:sha(manifestBytes),pairSha256:sha(pairBytes),nativeSha256:sha(nativeBytes)}));
if(visualOnly){const old=await readFile(file('job-ready-receipt.json'));assert.equal(JSON.parse(old).nativePairSha256,sha(pairBytes));assert.equal(JSON.parse(old).id,canonicalId);}
if(!option){const m=authorityOption.match(/^--root-authorization=(.+)#([a-f0-9]{64})$/);assert(m);const raw=await readFile(m[1]);assert.equal(sha(raw),m[2]);const authority=JSON.parse(raw);assert.equal(authority.schema,'mythwrought.root-embassy-installed-authorization.v1');assert.equal(authority.authorized,true);const qbytes=await readFile('C:/Users/Hunter/Documents/Codex/Mythwrought-Catalog-Queue.json'); const q=JSON.parse(qbytes); assert.equal(authority.queueRevision,q.revision);assert.equal(authority.queueSha256,sha(qbytes));assert.equal(authority.head,q.registry.commit);const rr=q.activeReservations.rows.find(x=>x.candidate===canonicalId&&x.site===scope.site);assert(rr&&rr.pairSha256===sha(pairBytes));const entry=authority.sites.find(x=>x.site===scope.site);assert(entry);assert.deepEqual([entry.pairSha256,entry.nativeSha256,entry.cameraSha256,entry.manifestSha256,entry.visualOnly],[sha(pairBytes),sha(nativeBytes),sha(cameraBytes),sha(manifestBytes),visualOnly]);}
const approach = result.accepted.publicApproachCourse;
assert.deepEqual([approach.scope, approach.plot, approach.contractSha256, approach.placementSha256,
  approach.companionPavingSha256, approach.winner.forward.ok, approach.winner.reverse.ok],
  [scope, plot, hash(entry.placement), ...expected, true, true]);
const service = ledgerService(category), workerId = scope.site + ':' + category + ':clerk';
const arrivalId = settlementLandmarkId(scope.site, service.arrival);
const destinationId = settlementLandmarkId(scope.site, service.destination);
assert(arrivalId && destinationId && arrivalId !== destinationId);
const workdayKey = V8_STORAGE_PREFIX + 'mythwrought-civ-' + workerId + '-workday-v1:' + scope.seed;
const report = {
  schema: 'mythwrought.finance-clerk-installed.v1', scope, site, plot, canonicalId, sourceVersion, category,
  pairSha256: sha(pairBytes), nativeReportSha256: sha(nativeBytes), manifestSha256: sha(manifestBytes),
  runnerSha256: sha(await readFile(new URL(import.meta.url))), version: manifest.version,
  placementContractSha256: hash(entry.placement), placementSha256: expected[0], pavingSha256: expected[1],
  workerId, service, route, records, council, fixtures, screenshots: {}, elapsedMs: {}, errors: [],
  candidateOnly: true, admitted: false, verified: false, jobReady: false,
};
if (option) {
  console.log(json({ canonicalId, sourceVersion, site, expected, manifestSha256: report.manifestSha256 }));
  process.exit(0);
}

const { chromium, executablePath, identity } = __prestigeInstalledDependency;
report.browser = identity;
const started = performance.now();
async function note(phase) {
  report.elapsedMs[phase] = Math.round(performance.now() - started);
  console.log(canonicalId, phase, report.elapsedMs[phase], 'ms');
  await writeFile(file('progress.json'), json(report));
}
const mime = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.gz': 'application/gzip' };
const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/preboot') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Installation</title>');
    const key = '.' + pathname;
    assert(Object.hasOwn(assets, key));
    const body = await readFile(pathname === '/' ? 'index.html' : key);
    assert.equal(sha(body), assets[key]);
    res.writeHead(200, { 'content-type': pathname === '/' ? 'text/html' : mime[extname(key)] ?? 'application/octet-stream',
      'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ready, failed) => server.once('error', failed).listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port;
const stop = () => new Promise(done => { server.close(done); server.closeAllConnections(); });
let context, page, profile, custody, health;
const wait = (predicate, arg, timeout = 120000) =>
  page.waitForFunction(predicate, arg, { timeout, polling: 100 }).then(handle => handle.jsonValue());
async function launch(label, fresh) {
  if (label === 'warm') ({ profile, custody } = fresh);
  context = await chromium.launchPersistentContext(profile, {
    executablePath, headless: true, isMobile: true, hasTouch: true, viewport: { width: 982, height: 330 },
    args: (process.env.CHROMIUM_ARGS??'').split(' ').filter(Boolean),
  });
  page = context.pages()[0] ?? await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('renderer crashed'));
  await custody.begin(page, label);
  assert(await armPrestigeQualification(page,origin,scope,expected));
  if (label === 'cold') await page.addInitScript(key => { globalThis.initialClerkWorkday = localStorage.getItem(key); }, workdayKey);
  return page;
}
async function install() {
  await installPrestigeShell({ origin, server, assets, report, launch });
  // Select the stock low-power graphics option before the first game boot.
  report.renderPreset = 'economy';
  await page.evaluate(([key, mode]) => localStorage.setItem(key, mode), [V8_STORAGE_PREFIX + RENDER_PREF, report.renderPreset]);
  assert(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected, name: site.name }));
}
async function boot() {
  await context.setOffline(true);
  custody.observeNavigation(origin + '/?alpha-preview');
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded', timeout: 120000 });
  assert(response.fromServiceWorker());
  assert.equal(sha(await response.body()), assets['./']);
  // A cached shell can start only through the worker. Also verify an
  // uncached request cannot reach the local HTTP server in offline mode.
  const network = await page.evaluate(async () => ({
    online: navigator.onLine,
    blocked: await fetch('/preboot?offline-check', { cache: 'no-store' }).then(() => false, () => true),
  }));
  console.log('offline check', network);
  assert(network.blocked);
  (report.network ??= []).push(network);
  await wait(({ seed, generator }) => {
    const t = window.__mythwroughtTest, p = t?.fourBiomeProfile();
    return p?.seed === seed && p.generator === generator && t.ordinarySettlementStatus().saveLease;
  }, scope);
  const activePreset = await page.locator('#renderPreset').inputValue();
  assert.equal(activePreset, report.renderPreset);
  (report.observedPresets ??= []).push(activePreset);
  console.log('world open', scope.site, activePreset);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  (report.qualification??=[]).push(await verifyPrestigeQualification(page,scope,expected));
  health=await page.evaluateHandle(trackShopPlayer);
  const end=Date.now()+20000;while(Date.now()<end){const h=await health.evaluate(h=>h.readiness());if(h.state==='invalid')throw Error('Authoritative health refused '+JSON.stringify(h));if(h.state==='ready')break;await page.waitForTimeout(100);}
  await stockHealth('boot');
}

async function stockHealth(phase){const h=await health.evaluate(h=>h.readiness());assert(h.state==='ready'&&h.measured?.authority==='canonical'&&h.measured.health===100&&h.firstHealth===100&&h.lease&&!h.incident&&!h.readinessFault,JSON.stringify(h));(report.healthChecks??=[]).push({phase,...h});return h;}
// Inspect live blocks as well as persisted orientation. Pack 2 state is in the overlay.
const support = bankLanternSupport(original, plot);
async function owners() {
  if (support) {
    const at = support.at.map((n, i) => n + plot.origin[i]);
    const lantern = support.lantern.map((n, i) => n + plot.origin[i]);
    const observed = await page.evaluate(([a, b]) => {
      const t = window.__mythwroughtTest;
      return { at: a, wood: t.block(...a), lantern: b, lamp: t.block(...b) };
    }, [at, lantern]);
    assert.deepEqual(observed, { at, wood: BLOCK.WOOD, lantern, lamp: 165 });
    (report.lanternChecks ??= []).push(observed);
  }
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  assert.deepEqual(receipt, { placementSha256: expected[0], pavedStageSha256: expected[1], plots: [plot] });
  const live = await page.evaluate(async ({ scope, road, fixtures, options }) => {
    const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs');
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const t = window.__mythwroughtTest;
    const banks = readVillagePlacementSave(mountainV8Storage(localStorage), scope.seed, options);
    const pack2 = new Map(JSON.parse(banks.pack2[0]).cells.map(row => [row.slice(0, 3).join(), row[4]]));
    const placed = fixtures.map(({ at, pack2: isPack2, pack5: asset }) => {
      if (asset?.startsWith('pack5:')) {
        const cell = t.pack5Block(...at);
        return { at, asset: cell?.symbolicId, variant: cell?.variant, orientation: cell?.rotation };
      }
      const cell = isPack2 ? pack2.get(at.join()) : t.manual14Block(...at);
      return { at, numericId: t.block(...at), orientation: isPack2 ? cell?.rotation : cell?.orientation };
    });
    return { banks, road: road.map(at => t.block(...at)), placed, faults: t.gpuUploadFaults() };
  }, { scope, road: stage.road.map(row => row.at), fixtures, options: {
    includePack3: Object.hasOwn(stage.staged, 'pack3'), includeConstructionFence: Object.hasOwn(stage.staged, 'constructionFence') } });
  assert.deepEqual(live.faults, []);
  assert.deepEqual(live.road, stage.road.map(() => 71));
  assert.deepEqual(live.placed, fixtures.map(({ at, numericId, orientation, pack5: asset, variant }) =>
    asset?.startsWith('pack5:') ? { at, asset, variant, orientation } : { at, numericId, orientation }));
  // Normal saving may enumerate world edits in a different order.
  const normalize = raw => {
    const data = JSON.parse(raw);
    data.edits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    return data;
  };
  assert.deepEqual(normalize(live.banks.base[0]), normalize(stage.staged.base[0]));
  for (const owner of Object.keys(stage.staged)) if (owner !== 'base') assert.deepEqual(live.banks[owner], stage.staged[owner], owner);
  return { receipt, road: live.road, fixtures: live.placed, banks: Object.fromEntries(Object.entries(live.banks)
    .map(([owner, slots]) => [owner, hash(owner === 'base' ? normalize(slots[0]) : slots)])) };
}

async function stand([x, y, z]) {
  await page.evaluate(cell => window.__mythwroughtTest.teleportCave(...cell), [Math.floor(x), Math.ceil(y), Math.floor(z)]);
  return wait(([x, y, z]) => {
    const t = window.__mythwroughtTest, p = t.m5ObservedPose();
    return t.flightInfo().resident && p.onGround && !p.creative && Math.abs(p.feet - y) < .025 &&
      Math.hypot(p.x - x, p.z - z) < .12 && p;
  }, [x, y, z], 20000);
}
const sourceCells = original.cells ?? original.voxels;
const regionKeys = [...new Set(sourceCells.map(cell => {
  const local = cell.at ?? [cell.x, cell.y, cell.z];
  return physicalRegionAt(...local.map((n, axis) => n + plot.origin[axis])).key;
}))];
async function screenshot(name) {
  const bytes = await page.screenshot({ path: file(name + '.png') });
  report.screenshots[name] = sha(bytes);
}
async function view(name, target, height = .5) {
  await aimStockVoxel(page, target, height);
  const witness = await page.evaluate(async ({ keys, arcade }) => {
    const game = window.__mythwroughtTest, canvas = document.querySelector('#scene');
    game.startCivVisualWitness();
    try {
      let last = -1, previous = '', consecutive = 0, progress = null;
      const until = performance.now() + (arcade ? 360000 : 120000);
      while (performance.now() < until) {
        await new Promise(requestAnimationFrame);
        const frame = Number(canvas.dataset.renderedFrames);
        if (frame === last) continue;
        last = frame;
        const visual = game.civVisualWitnessFrame(), pose = game.m5ObservedPose(), data = game.snapshot();
        const required = keys.filter(key => visual?.wanted?.includes(key));
        const faults = game.gpuUploadFaults();
        if (faults.length || data.graphics.lost) throw Error('Renderer failed during clerk observation ' +
          JSON.stringify({ frame, faults, lost: data.graphics.lost, required }));
        const pack5 = arcade && {
          pending: Number(canvas.dataset.pack5PendingPages), draws: Number(canvas.dataset.pack5DrawCalls),
          instances: Number(canvas.dataset.pack5VisibleInstances), bytes: Number(canvas.dataset.pack5GpuBytes),
          excluded: Number(canvas.dataset.pack5BudgetExcluded),
        };
        const ready = (!arcade || (pack5.pending === 0 && pack5.instances > 0 && pack5.draws > 0 &&
          pack5.draws <= 80 && pack5.bytes <= 20*1024*1024)) && required.length && required.every(key => data.chunks.includes(key) && !data.pending.includes(key)) &&
          pose.onGround && !pose.creative && data.graphics.shaderReady;
        consecutive = ready ? (previous === required.join('|') ? consecutive + 1 : 1) : 0;
        previous = required.join('|');
        progress = { frame, required, onGround: pose.onGround, pending: data.pending,
          missing: required.filter(key => !data.chunks.includes(key)) };
        if (consecutive >= 4) return { frame, consecutive, pose, required, drawn: visual.drawn, faults, ...(arcade && { pack5 }) };
      }
      throw Error('Source chunks did not settle ' + JSON.stringify(progress));
    } finally { game.stopCivVisualWitness(); }
  }, { keys: regionKeys, arcade: canonicalId === 'r2:bank:enchanted-forest:small:02' });
  await screenshot(name);
  return { target, witness, sha256: report.screenshots[name] };
}
async function outside(name = 'front') {
  const [width, height] = original.bounds ?? [original.extents.x, original.extents.y];
  const [ox, oy, oz] = plot.origin;
  // Use the authenticated public entrance for the recessed south facade.
  // Keep the original north view for earlier sources.
  const south = category === 'bank' && entry.placement.entrances.every(e => e.facing === 'south') && entry.placement.entrances[0];
  const center = ox + (south ? south.at[0] + 1 : Math.floor(width / 2));
  const edge = oz + (south ? south.at[2] : 0), inward = south ? -1 : 1;
  const candidates = await page.evaluate(({ center, oy, edge, inward }) => {
    const game = window.__mythwroughtTest, points = [];
    for (const back of [15, 12, 18, 10, 8]) for (const side of [0, -5, 5, -9, 9]) {
      const x = center + side, z = edge - back * inward;
      for (let y = oy + 6; y >= oy - 8; y--) {
        if (game.block(x, y, z) || game.block(x, y + 1, z) || [0, 76].includes(game.block(x, y - 1, z))) continue;
        let score = 0;
        for (const dx of [-7, 0, 7]) {
          let clear = true;
          for (let i = 1; i < back; i++) {
            const t = i / back;
            if (game.block(Math.floor(x + .5 + (dx - side) * t), Math.floor(y + 1.55 + (oy + 2 - y) * t), z + i * inward)) clear = false;
          }
          if (clear) score++;
        }
        points.push({ score, point: [x + .5, y, z + .5] });
        break;
      }
    }
    return points.sort((a, b) => b.score - a.score).map(p => p.point);
  }, { center, oy, edge, inward });
  const fallback = stage.road.map(({ at: [x, y, z] }) => [x + .5, y + 1, z + .5]);
  for (const point of [...candidates.slice(0, 4), ...fallback.slice(0, 3)]) {
    try { await stand(point); } catch { continue; }
    return view(name, [center, oy + height * .43, edge + 3 * inward]);
  }
  throw Error('No safe grounded exterior view');
}

// The clerk must walk to each stop under the stock workday owner. Observe both
// the participant and the grounded player's service visit at that same instant.
async function meet(destination) {
  const [destinationIntent, arrivalIntent] = service.intents.rest;
  const intent = destination ? destinationIntent : arrivalIntent;
  const id = destination ? destinationId : arrivalId;
  const point = destination ? council : records, station = destination ? route.at(-1) : route[0];
  // Look down at the marked service spot during the wait, keeping the
  // foreground small for software WebGL. No worker or time controls.
  await aimStockVoxel(page, point, 0);
  const watch = await page.evaluateHandle(clerkTravelWatch, { workerId, travel: service.intents.travel, route });
  const log = setInterval(async () => {
    const status = await page.evaluate(([site, category]) => window.__mythwroughtTest.ordinaryLedgerClerk(site, category),
      [scope.site, category]).catch(() => null);
    console.log('Waiting for', intent, status?.clerk?.intent, status?.clerk?.actor?.position);
  }, 20000);
  const sample = await wait(({ site, category, intent, id, watch }) => {
    const t = window.__mythwroughtTest, current = t.ordinaryLedgerClerk(site, category), pose = t.m5ObservedPose();
    if (current?.clerk?.actor?.grounded && current.clerk.intent === intent && current.visit?.id === id &&
        pose.onGround && !pose.creative) return { ...current, pose };
    return watch(current?.clerk, pose);
  }, { site: scope.site, category, intent, id, watch }, 420000).finally(async () => { clearInterval(log); await watch.dispose(); });
  if (sample.refusal) {
    const { clerk, reason } = sample.refusal, position = clerk.actor.position;
    const shifts = [route.slice(1), route.slice(0, -1).reverse()], shift = service.intents.travel.indexOf(clerk.intent);
    const candidates = shifts[shift].flatMap((target, waypoint) =>
      routePosition({ shift, waypoint, wait: 0, position }, route[0], shifts) ? [{ waypoint, target }] : []);
    report.clerkStop = { ...sample.refusal, waitingFor: intent, candidates };
    throw Error(reason + ' ' + clerk.id + ' ' + clerk.intent + ' at ' + position.join(','));
  }
  const { clerk, visit, pose } = sample;
  assert.deepEqual([clerk.id, clerk.registrationRevision, clerk.placementRevision, visit.point, pose.seed],
    [workerId, 1, 1, point, scope.seed]);
  assert(Math.hypot(...station.map((n, i) => n - clerk.actor.position[i])) <= .18);
  assert(Math.floor(pose.x) === point[0] && Math.floor(pose.z) === point[2] && Math.abs(pose.feet - point[1]) <= .025);
  return sample;
}
const readJournal = () => readOrdinaryServiceLedger(page, scope, 'civ-study:' + arrivalId);
async function journal(status, count) {
  const until = Date.now() + 30000;
  while (Date.now() < until) {
    const raw = await readJournal();
    if (raw) {
      const { receipts, state } = JSON.parse(raw), saved = JSON.parse(state);
      if (saved.run?.status === status) {
        assert.equal(receipts.length, count);
        assert.equal(saved.placement, expected[0]);
        return { raw, receipts, saved };
      }
    }
    await page.waitForTimeout(200);
  }
  throw Error('Journal did not reach ' + status);
}
const button = name => page.getByRole('button', { name, exact: true });
// On a long embassy route keep the visitor near the moving clerk. Only
// visit authenticated route stops. No worker controls or clock changes.
async function followClerk(outbound) {
  if (category !== 'embassy') return;
  const goal = outbound ? route.at(-1) : route[0];
  if (route.every(q => [0, 2].every(axis =>
    Math.abs(chunkCoord(goal[axis]) - chunkCoord(q[axis])) <= sectionChunkRadius(0, 0)))) return;
  const travel = service.intents.travel[outbound ? 0 : 1], rest = service.intents.rest[outbound ? 0 : 1];
  const trace = { travel, stops: [] };
  (report.aisleObservations ??= []).push(trace);
  const until = Date.now() + 420000;
  let index = outbound ? 0 : route.length - 1;
  if (!report.recordsVisit || report.settingsSave) index = 0;
  const watch = await page.evaluateHandle(clerkTravelWatch, { workerId, travel: service.intents.travel, route });
  try {
    while (Date.now() < until) {
      const stop = route[index], pose = await stand(stop);
      await aimStockVoxel(page, stop.map(Math.floor), 0);
      const observed = await wait(({ site, category, travel, rest, stop, goal, watch }) => {
        const t = window.__mythwroughtTest, clerk = t.ordinaryLedgerClerk(site, category)?.clerk;
        if (!clerk?.actor?.grounded || clerk.distant) return false;
        const at = clerk.actor.position, near = (p, d) => Math.hypot(...p.map((v, i) => v - at[i])) <= d;
        if ([travel, rest].includes(clerk.intent) && near(goal, 12)) return { clerk, arrived: true };
        if (!near(stop, 12)) return { clerk, arrived: false };
        return watch(clerk, t.m5ObservedPose());
      }, { site: scope.site, category, travel, rest, stop, goal, watch }, Math.max(1, until - Date.now()));
      assert(!observed.refusal, JSON.stringify(observed.refusal));
      const { clerk } = observed;
      assert.equal(clerk.id, workerId);
      trace.stops.push({ stop, pose, clerk });
      console.log('Observer', index, clerk.intent, clerk.actor.position);
      if (observed.arrived) return;
      const at = clerk.actor.position;
      index = route.reduce((best, p, i) => distance(p, at) < distance(route[best], at) ? i : best, 0);
      assert(distance(route[index], at) < 1, 'Clerk off the observed aisle');
    }
    throw Error('Clerk approach timed out');
  } finally { await watch.dispose(); }
}
async function play() {
  await followClerk(false);
  await stand(customerRoute[0]);
  report.recordsVisit = await meet(false);
  await button(service.name).tap();
  report.started = (await journal('active', 1)).receipts.length;
  await note('accepted');

  // Finish the approach with real movement. The native bidirectional traversal
  // checks the intervening route independent of desktop frame rate.
  await followClerk(true);
  await stand(customerRoute.at(-2));
  report.shortWalk = await walkStockStopBatch(page, customerRoute.slice(-1), 0, 45000, true);
  assert.equal(report.shortWalk.completed.length, 1, JSON.stringify(report.shortWalk.blocked));
  report.councilVisit = await meet(true);
  report.council = (await journal('ready', 2)).receipts.length;
  const nearest = fixtures.filter(row => category === 'bank' ? !row.pack2 : row.pack2)
    .sort((a, b) => distance(a.at, council) - distance(b.at, council))[0];
  if (category !== 'bank' && route.length >= 4) await stand(customerRoute.at(-4));
  report.interior = await view('interior', nearest?.at ?? route.at(-3).map(Math.floor), .9);
  await note('recorded');

  await followClerk(false);
  await stand(customerRoute[0]);
  report.returnVisit = await meet(false);
  await button('Adventure Journal').click();
  await button('Complete ' + service.name).click();
  const complete = await journal('completed', 3);
  const { classroom, observation, review } = complete.saved;
  assert.deepEqual([classroom.id, classroom.point, observation.id, observation.point, review.id, review.point],
    [arrivalId, records, destinationId, council, arrivalId, records]);
  const [accept, record, finish] = complete.receipts.map(row => row.request);
  assert.deepEqual([accept.source, record.source, record.attemptId, finish.source],
    ['adventure:quest:accept', 'adventure:civic:register', destinationId, 'adventure:quest:complete']);
  report.journalSha256 = sha(complete.raw);
  report.journalReceipts = complete.receipts;
  await screenshot('journal');
  await page.keyboard.press('Escape');
  await note('completed');
  return complete.raw;
}
function distance(a, b) {
  return Math.hypot(...a.map((v, i) => v - b[i]));
}
async function save(journalBytes) {
  if (!await page.locator('#save').isVisible()) {
    await page.locator('#menu').tap();
    if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  }
  await page.locator('#save').tap();
  report.settingsSave = await wait(() => {
    const status = document.querySelector('#status')?.textContent;
    return status === 'World edits verified and saved' && status;
  });
  await screenshot('settings-save');
  report.saved = await owners();
  assert.deepEqual(report.saved, report.before);
  assert.equal(await readJournal(), journalBytes);
  const workday = await page.evaluate(key => localStorage.getItem(key), workdayKey);
  assert(workday, 'Missing saved clerk workday');
  const { payload, checksum } = JSON.parse(workday);
  assert.equal(saveFingerprint(payload), checksum);
  const { id, placement, movement } = JSON.parse(payload);
  assert.deepEqual([id, placement], [workerId, expected[0]]);
  assert(routePosition(movement, route[0], [route.slice(1), route.slice(0, -1).reverse()]));
  report.workdaySha256 = sha(workday);
  report.movement = movement;
  await writeFile(file('workday.json'), workday);
  await writeFile(file('ledger.json'), journalBytes);
  return workday;
}
async function reopen(workday, journalBytes) {
  await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(4000) }), e => e.cause?.code === 'ECONNREFUSED');
  report.originClosed = 'ECONNREFUSED';
  await launch('cold');
  await boot();
  const initial = await page.evaluate(() => globalThis.initialClerkWorkday);
  assert.equal(initial, workday);
  report.coldWorkdaySha256 = sha(initial);
  report.cold = await owners();
  assert.deepEqual(report.cold, report.saved);
  const restored = await readJournal();
  assert.equal(restored, journalBytes);
  report.coldJournalSha256 = sha(restored);
  // As on the warm launch, stream the approach before entering for the
  // restored counter observation. This also records the cold exterior.
  report.coldExterior = await outside('cold-front');
  await stockHealth('cold-before-role');
  await note('cold-front');
  await followClerk(false);
  await stand(customerRoute[0]);
  report.coldClerk = await meet(false);
  assert.equal(report.coldClerk.clerk.restored, true);
  assert.equal(await readJournal(), journalBytes);
  // The bank clerk is already visible across the ledger at the customer's stop.
  // The public institutions share an endpoint. Step back for the clerk portrait.
  if (category !== 'bank') {
    const position = customerRoute.slice(1, 6).find(p => distance(p, customerRoute[0]) >= 3) ?? customerRoute[1];
    await stand(position);
  }
  report.clerkView = await view('cold-clerk', route[0].map(Math.floor), 1.2);
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([glError, contextLost], [0, false]);
  report.graphics = { glError, contextLost };
  await stockHealth('cold-after-role');
}
try {
  await install();
  await note('mounted');
  await boot();
  report.before = await owners();
  await note('warm');
  if(visualOnly){report.strictWarm=await captureEmbassy(page,rows,camera,{file,phase:'A-visual-only',health:stockHealth});const before=report.before,after=await owners();assert.deepEqual(after,before);assert.deepEqual(report.errors,[]);report.visualOnly=true;report.priorRoleReplayed=false;report.priorSaveReplayed=false;report.saveInvoked=false;report.geometryBefore=before;report.geometryAfter=after;await retireSavedTab(page,origin);await context.close();context=null;await custody.closed('warm');await stop();report.originClosed='ECONNREFUSED';await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');}
else{report.strictWarm=await captureEmbassy(page,rows,camera,{file,phase:'B-warm',health:stockHealth});report.exterior=await outside();await note('front');const journalBytes=await play();await stockHealth('warm-after-role');const workday=await save(journalBytes);await stockHealth('warm-after-save');
  await retireSavedTab(page, origin);
  await context.close();
  context = null;
  await custody.closed('warm');
  await stop();
  await note('saved');
  await reopen(workday, journalBytes);
  await context.close();
  context = null;
  await custody.closed('cold');
  const audit = json({ sessions: custody.data.launches[1].sessions, launcherSha256: custody.data.launcherSha256,
    documentHistory: await readDocumentHistory(profile, custody.data) });
  await writeFile(file('cold-audit.json'), audit);
  report.coldAuditSha256 = sha(audit);
  assert.deepEqual(report.errors, []);
  report.verified = report.jobReady = true;
  await note('cold');}
} catch (error) {
  report.failure = error.stack;
  if (page && !page.isClosed()) {
    report.diagnostic = await page.evaluate(({ site, category }) => {
      const t = window.__mythwroughtTest;
      return { profile:t?.fourBiomeProfile(), online:navigator.onLine, sample: t?.ordinaryLedgerClerk(site, category), pose: t?.m5ObservedPose(),
        settlement: t?.ordinarySettlementStatus(), status: document.querySelector('#status')?.textContent };
    }, { site: scope.site, category }).catch(() => null);
    await page.screenshot({ path: file('failure.png'), timeout: 5000 }).catch(() => {});
  }
  throw error;
} finally {
  await context?.close();
  if (server.listening) await stop();
  await writeFile(file(visualOnly?'visual-only-report.json':'actual-job-report.json'), json(report),{flag:'wx'});
}
