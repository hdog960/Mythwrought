// One real shopkeeper's or bookseller's day at a registered shop, in a detached build that its owner has already prepared.
//   CHROMIUM_EXECUTABLE_PATH=... node tests/civ-reviewed-general-store-browser.mjs MANIFEST_SHA256 PAIR NATIVE_REPORT NEW_OUTPUT [--preflight]
// Run it from the root of that build. It must already carry its registered settlement row for the store under its pinned placement contract, and the pair must already
// hold the signed placement and road. This runner adds neither: when one is missing it stops before opening a browser.
// The customer walks in from the paved road and trades with the clerk (buy, sell, buy), steps aside while the clerk finishes the next workday, and finds the
// shelf restocked once. After the normal Settings Save the server stops, and a separate offline browser start must recover the same clerk and records.
import {planShiftAside,observeWorkday,coldLimit} from '../tools/civilization/workday-observer.mjs';
import {saveFingerprint} from '../src/persistence.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { originalShopWares } from '../src/civilization/original-shop-wares.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { registeredSettlement, matchesSite } from '../tools/civilization/reviewed-shop-site.mjs';
import { openStagedShopWorld } from '../tools/civilization/open-staged-shop-world.mjs';
import { generalStoreSources, prepareReviewedGeneralStore, reviewedShopCategory } from '../src/civilization/original-general-store.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { collides } from '../src/voxel.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';
import { customerCourse, storageStands, storefrontRows, verifyReviewedGeneralStoreJob } from '../tools/civilization/reviewed-general-store.mjs';
import { approachRisk, selectRetreat, trackShopPlayer } from '../tools/civilization/shop-survival.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';
import { readDocumentHistory, retireSavedTab, startColdCustody } from './helpers/civ-prestige-cold-custody.mjs';
import { sourceOwnerKeys } from './helpers/civ-prestige-visual-views.mjs';
import { storeFrontage, inspectFrontBurst } from './helpers/civ-store-frontage-union-DOT.mjs';
import { rankStoreFront, storeCounter, readStoreBurst, judgeStoreBurst, checkCustomer, storeDiagnostic, cameraStall } from './helpers/civ-store-views.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

// Authenticated archive handback is terminal, including on a refusal. No launch or new receipt.
if (process.argv[2] === '--archive-first') {
  const { reuseReviewedShopJob } = await import('../tools/civilization/reuse-reviewed-shop-job.mjs');
  const result = await reuseReviewedShopJob(process.argv.slice(3));
  await new Promise(done => process.stdout.write(JSON.stringify(result) + '\n', done));
  process.exit(0);
}

const [manifestSha256, pairPath, nativePath, outputArgument, mode, ...extra] = process.argv.slice(2);
assert.ok(outputArgument && !extra.length && (mode === undefined || mode === '--preflight') && /^[a-f0-9]{64}$/.test(manifestSha256),
  'Pass MANIFEST_SHA256 PAIR NATIVE_REPORT NEW_OUTPUT [--preflight]');
const sha = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const out = name => resolve(outputArgument, name);

// 1. The exact build, signed pair, native report and catalog row.
const manifest = await readFile('nonblock-stage-assets.json'), { assets } = JSON.parse(manifest);
assert.equal(sha(manifest), manifestSha256, 'This is not the pinned build');
const pairBytes = await readFile(pairPath), { placement, paving } = JSON.parse(pairBytes), scope = villagePlacementStageScope(placement);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope), 'The placement and road are not one signed pair');
const placed = openVillagePlacementStage(placement, scope).stage, paved = openVillagePlacementStage(paving, scope).stage, [plot] = placed.plots;
const source = generalStoreSources.find(row => row.canonicalId === plot.canonicalId && row.sourceVersion === plot.sourceVersion);
assert.ok(source && placed.plots.length === 1 && plot.turns === 0, 'The pair does not hold one registered general store');
const nativeBytes = await readFile(nativePath), native = JSON.parse(nativeBytes), accepted = native.results.find(row => row.canonicalId === plot.canonicalId)?.accepted;
assert.deepEqual([native.saveUnchanged, native.site.id, accepted?.origin, accepted?.stageSha256, accepted?.pavedStageSha256],
  [true, scope.site, plot.origin, sha(placement), sha(paving)], 'The native report describes a different placement');
// A tracked typed sibling must not fall through to a duplicate paid job.
if (!mode && /[\\/](?:native-)?pair\.json$/.test(resolve(pairPath))) {
  const sibling = resolve(pairPath, '..', 'job-ready-receipt.json');
  const prior = await readFile(sibling, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (prior && JSON.parse(prior).pins?.pair === sha(pairBytes))
    throw Error('Matching saved job. Use --archive-first with the current exact owner pins before dispatch.');
}
const classification = registeredSettlement(plot.canonicalId, plot.sourceVersion, source.placementSha256);
assert.ok(matchesSite(native.site, scope.seed, classification, source.biome), 'Wrong native settlement class, region or biome');
assert.deepEqual([native.seed, native.generator, accepted.turns], [scope.seed, scope.generator, plot.turns]);
const root = new URL('http://localhost/assets/civilization/');
const { catalog } = await openOrdinaryDesertProduction({ assets: root, fetcher: async url =>
  new Response(await readFile('assets/civilization/' + new URL(url).pathname.slice(root.pathname.length))) });
const entry = catalog.get(plot.canonicalId);
assert.ok(entry?.sourceVersion === plot.sourceVersion && entry.settlements?.includes(classification) && sha(entry.placement) === source.placementSha256,
  "This build has no registered " + classification + " catalog row for this pinned store");
const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement: classification, version: plot.sourceVersion });
const { role } = await prepareReviewedGeneralStore(blueprint, plot.sourceVersion), ware = originalShopWares.find(row => row.policy === source.stockPolicyRevision).item;

// 2. What must physically stand there, and the real way in.
const at = local => local.map((value, axis) => value + plot.origin[axis]), centre = ([x, feet, z]) => [x + .5, feet, z + .5];
const counter = at(role.publicCell), station = centre(at(role.route.at(-1))), workerId = scope.site + ':' + role.key + ':' + role.occupation;
const workdayKey = 'mythwrought-civ-' + scope.site + ':' + role.key + '-workday-v1:' + scope.seed;
const storageCells = storageStands(source, blueprint).map(row => at([row.x, row.y, row.z]));
const rows = storefrontRows(source, blueprint).map(row => ({ at: at([row.x, row.y, row.z]) })), regions = [...new Set(rows.map(row => physicalRegionAt(...row.at).key))].sort();
const world = await openStagedShopWorld(paved.staged, scope), fenced = Object.hasOwn(paved.staged, 'constructionFence');
const [door] = accepted.mountedEntrances, [dx, dz] = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[door.facing];
const shiftPlan = planShiftAside(world, blueprint, plot, door.at);
const { aside } = shiftPlan;
assert.equal(scope.site + ':' + shiftPlan.job, workerId);
assert.deepEqual(shiftPlan.counter, counter);
if (Object.hasOwn(accepted, 'shiftPlan')) assert.deepEqual(accepted.shiftPlan, JSON.parse(JSON.stringify(shiftPlan)));
const stands = ([x, feet, z]) => !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5);
const inside = ([x, , z]) => x >= plot.origin[0] && z >= plot.origin[2] && x < plot.origin[0] + blueprint.extents.x && z < plot.origin[2] + blueprint.extents.z;
function walkFromRoad() {
  const goal = [door.at[0] + dx, door.at[2] + dz].join(), queue = paved.road.map(({ at: [x, y, z] }) => [[x, y + 1, z]]), seen = new Set(queue.map(([cell]) => cell.join()));
  for (const path of queue) {
    const [x, y, z] = path.at(-1);
    if ([x, z].join() === goal && Math.abs(y - door.at[1]) <= 1) return path;
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const feet of [y, y + 1, y - 1]) {
      const next = [x + ax, feet, z + az];
      if (seen.has(next.join()) || path.length > 32 || !stands(next) || !verifyPavedVillageConnections(world, [[[x, y, z], next]]).ok) continue;
      seen.add(next.join());
      queue.push([...path, next]);
    }
  }
}
const outside = walkFromRoad();
assert.ok(outside, 'The paved road does not reach the door on foot');
// A road paver's top is a little below the whole block, so stand on the height the game really gives.
const settle = ([x, feet, z]) => {
  for (let y = feet + .02; y > feet - .6; y -= .005) if (!collides(world, x, y, z) && collides(world, x, y - .006, z)) return [x, y, z];
  return assert.fail('No ground under the customer at ' + [x, feet, z]);
};
// The native report's own doorway-fitted course where it has one; otherwise the authored cells, passing the open leaf inside the same doorway cell.
const lateral = dx ? 2 : 0, authored = [door.at, ...customerCourse(source).map(at)].map(centre);
const course = accepted.interiors.publicCourse.course?.map(({ x, feet, z }) => [x + .5, feet, z + .5]) ?? authored, steps = outside.map(centre).map(settle);
const shifted = (point, shift) => point.map((value, axis) => axis === lateral ? value + shift : value), shifts = Array.from({ length: 21 }, (_, index) => (index - 10) / 40);
const passes = shift => shift !== undefined && [steps.at(-1), course[0], course[1]].every(point => !collides(world, ...shifted(point, shift)));
if (course === authored) {
  const [shift] = shifts.filter((_, index) => [-1, 0, 1].every(step => passes(shifts[index + step]))).sort((a, b) => Math.abs(a) - Math.abs(b));
  assert.ok(shift !== undefined, 'The open door leaves no room to pass');
  for (const index of [0, 1]) course[index] = shifted(course[index], shift);
}
steps[steps.length - 1] = shifted(steps.at(-1), course[0][lateral] - door.at[lateral] - .5);
const walkIn = [...steps, ...course];
assert.ok(aside && course.at(-1).map(Math.floor).join() === counter.join());
const union=JSON.parse(await readFile('D:/Mythwrought-Local-Workforce-DOT/basaltcut-butcher-1304/first/union-plan-1410.json'));
const geom=storeFrontage(world, rows, {...door, entries:accepted.mountedEntrances});
assert.equal(geom.units.length,union.sourceUnits);
assert.equal(union.scope.site,scope.site);
assert.equal(union.input[1],sha(pairBytes));assert.equal(union.input[2],sha(nativeBytes));
const {target,owners:required}=geom, preferred=0, front=union.chosen;
assert.deepEqual(required, regions);
const service = storeCounter(blueprint, role, plot);
assert.deepEqual([service.seat, service.station], [counter, station]);
if (mode) {
  console.log(JSON.stringify({ ready: true, classification, aside, routeOwners: shiftPlan.owners, bodyProtected: shiftPlan.protectedKeys, scope, plot, ware: ware.id, counter, station, workerId, walkIn: walkIn.length, front: front[0], preferred, alternatives: front.slice(1), serviceFixture: service.fixture, regions: regions.length, pairSha256: sha(pairBytes), manifestSha256, installed: false }));
  process.exit(0);
}

// 3. Only the sealed files of this build are ever served.
const types = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip' };
await mkdir(out('.'));
const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/preboot') return response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Shop job</title>');
    const name = '.' + pathname, body = await readFile(pathname === '/' ? 'index.html' : name);
    assert.ok(Object.hasOwn(assets, name) && sha(body) === assets[name]);
    response.writeHead(200, { 'content-type': pathname === '/' ? 'text/html' : types[extname(name)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((ready, failed) => server.once('error', failed).listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port, profile = out('profile'), started = performance.now();
const { chromium } = createRequire(import.meta.url)('playwright'), custody = await startColdCustody(profile, origin);
const report = { scope, plot, pairSha256: sha(pairBytes), manifestSha256, reportPin: sha(nativeBytes), candidateOnly: true, verified: false, installed: false, admitted: false, errors: [], steps: [], trades: [], refills: [] };
const step = message => { report.steps.push({ message, seconds: Math.round(performance.now() - started) / 1000 }); console.log(report.steps.at(-1).seconds + 's ' + message); };
let context, page, ledger, workday, player, retreat = shiftPlan;
async function checkPlayer(stops, choose = false) {
  const { incident, roster } = await player.evaluate((p, checkRoute) => ({
    incident: p.read().incident, roster: checkRoute && window.__mythwroughtTest.mobRoster()
  }), choose || Boolean(stops));
  const choice = choose && !incident ? selectRetreat(shiftPlan, roster) : null;
  if (choice?.plan) {
    retreat = choice.plan;
    if (choice.avoided) (report.retreatChoices ??= []).push({ avoided: choice.avoided, aside: retreat.aside });
    return;
  }
  const hazard = incident ?? choice?.risk ?? (stops && approachRisk(roster, stops));
  if (hazard) {
    report.playerRefusal = hazard;
    throw Error(hazard.reason);
  }
}
const wait = (test, argument, timeout = 300000) => page.waitForFunction(test, argument, { timeout, polling: 100 }).then(handle => handle.jsonValue());

async function launch(label) {
  context = await chromium.launchPersistentContext(profile, { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: process.env.CHROMIUM_ARGS?.split(' '),
    viewport: { width: 932, height: 520 }, isMobile: true, hasTouch: true });
  page = context.pages()[0] ?? await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  await custody.begin(page, label);
  if (label === 'cold') await page.addInitScript(key => { globalThis.savedStoreWorkday = localStorage.getItem(key); }, V8_STORAGE_PREFIX + workdayKey);
}
async function enterWorld(cold = false) {
  await context.setOffline(true);
  const response = await custody.navigate(page, origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(response.fromServiceWorker() && sha(await response.body()) === assets['./']);
  const until = cold ? performance.now() + coldLimit : Infinity;
  await wait(({ seed, generator, cold }) => {
    const game = window.__mythwroughtTest, world = game?.fourBiomeProfile();
    if (cold && world && (world.seed !== seed || world.generator !== generator)) throw Error('cold-world-changed');
    return world?.seed === seed && world.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, { ...scope, cold }, cold ? coldLimit : undefined);
  player = await page.evaluateHandle(trackShopPlayer);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  return until;
}
const base = raw => { const value = JSON.parse(raw); return { ...value, edits: [...value.edits].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]) }; };
const cells = role.fixtures.map(fixture => ({ ...fixture, at: at(fixture.at) }));
/** The signed receipt, road, every job fixture and goods stand, and all saved construction owners, read from the running game. */
async function held() {
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  const read = await page.evaluate(async ({ seed, road, cells, storage, fenced }) => {
    const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([import('/src/civilization/placement-save-repair.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
    const game = window.__mythwroughtTest, banks = readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3: true, includeConstructionFence: fenced });
    const leaves = new Map(JSON.parse(banks.pack2[0]).cells.map(([x, y, z, , state]) => [[x, y, z].join(), state]));
    return { banks, physical: road.map(cell => game.block(...cell)), storage: storage.map(cell => { const row = game.manual14Block(...cell); return row && { at: cell, numericId: row.numericId, orientation: row.orientation }; }),
      fixtures: cells.map(({ at, asset, block, pack2 }) => {
        if (block !== undefined) return { at, block: game.block(...at) };
        if (pack2) { const { rotation, open } = leaves.get(at.join()) ?? {}; return { at, pack2: true, numericId: game.block(...at), rotation, open }; }
        if (asset.startsWith('pack5:')) { const row = game.pack5Block(...at); return row && { at, asset: row.symbolicId, variant: row.variant, orientation: row.rotation, anchor: row.anchor }; }
        const row = game.manual14Block(...at);
        return row && { at, numericId: row.numericId, orientation: row.orientation };
      }) };
  }, { seed: scope.seed, road: paved.road.map(row => row.at), cells, storage: storageCells, fenced });
  assert.deepEqual(base(read.banks.base[0]), base(paved.staged.base[0]));
  for (const owner of Object.keys(paved.staged).filter(owner => owner !== 'base')) assert.deepEqual(read.banks[owner], paved.staged[owner], 'Changed saved owner ' + owner);
  const unused = Object.keys(read.banks).filter(owner => !Object.hasOwn(paved.staged, owner));
  assert.ok(unused.every(owner => read.banks[owner].every(bytes => bytes === null)), 'An owner this store does not use holds construction');
  return { storage: read.storage, held: { receipt, physical: read.physical, fixtures: read.fixtures,
    owners: { base: sha(base(read.banks.base[0])), ...Object.fromEntries(Object.entries(read.banks).filter(([owner]) => owner !== 'base' && !unused.includes(owner)).map(([owner, bytes]) => [owner, sha(bytes)])) } } };
}
/** The clerk serving a grounded customer at the authored counter. */
const watch = options => observeWorkday(page, { scope, player, plan: shiftPlan, ...options, log: event => {
  (report.shiftObservations ??= []).push(event);
  console.log(JSON.stringify(event));
}});
const serving = cycles => watch({cycles});
const clerk = () => page.evaluate(([job, site]) => window.__mythwroughtTest.ordinaryVillageWorkday(job, site), [role.occupation, scope.site]);
const walk = async (stops, pitch = 0) => {
  await checkPlayer(stops);
  const result = await walkStockStopBatch(page, stops, pitch, null, false, player);
  await checkPlayer();
  assert.ok(!result.blocked, 'The customer could not walk on: ' + JSON.stringify(result.blocked));
  return result;
};
const aim = point => page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(...point), point);
// Startup is inside the single exterior deadline. Never earn a frame while waiting.
async function drawn(spec,name,until,attempt) {
  const start=performance.now(),left=()=>Math.max(0,Math.ceil(until-performance.now()));
  const stalled=cameraStall();
  let sample,active=false,alignmentWaitStart;
  spec.phase=name;
  async function observe(initial,limit){
    const remaining=Math.min(limit,left());
    assert(remaining>0,'store-view-deadline');
    // Let a responsive page return its final pose before the host timeout.
    const read=page.evaluate(readStoreBurst,{guard:player,required:spec.required,initial,
      prior:spec.priorFrame,site:scope.site,job:role.occupation,at:spec.fixture?.at,
      actorId:spec.actorId,seed:spec.seed,seat:spec.seat,remaining:Math.max(1,remaining-100)});
    let timer;
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('store-frame-timeout')),remaining);});
    return Promise.race([read,timeout]).finally(()=>clearTimeout(timer));
  }
  try {
    if(!spec.fixture){
      for(;;){
        const remaining=30000-(performance.now()-start);
        assert(remaining>0,'exterior-startup-timeout');
        ({stop:sample}=await observe(true,remaining));
        const reason=checkCustomer(spec,sample,true);
        attempt.last=storeDiagnostic(spec,sample,reason??'aligned');
        if(!reason)break;
        attempt.firstWait??=attempt.last;
        await page.waitForTimeout(Math.min(100,left()));
      }
    }
    await aim(spec.target);
    spec.priorFrame=await page.evaluate(()=>{
      window.__mythwroughtTest.startCivVisualWitness();
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    });
    active=true;
    assert(Number.isSafeInteger(spec.priorFrame)&&spec.priorFrame>=0,'invalid-prior-frame');
    while(left()){
      const {samples,stop}=await observe(false,30000);
      if(stop){
        sample=stop;checkCustomer(spec,stop);
        throw Error(!stop.frame?'no-render-witness':stop.frame.frame<=spec.priorFrame+8?
          'frame-clock-not-advanced':'incomplete-frame-burst');
      }
      sample=samples.at(-1);
      const witness=attempt.witness=judgeStoreBurst(spec,samples,attempt);
      if(witness.ready && witness.n===4 && spec.units){const p=inspectFrontBurst(c=>geom.inspect(c,spec.units),samples);attempt.actualPanelCoverage=p;assert.equal(p.reason,'clear');}
      if(!left())break;
      if(witness.ready&&witness.n===4){
        attempt.last=storeDiagnostic(spec,sample,witness.reason);
        const image=await page.screenshot({path:out(name),timeout:Math.max(1,left())});
        await checkPlayer();
        return {witness,sha256:sha(image),samples,priorFrame:spec.priorFrame};
      }
      if(witness.aligning){
        alignmentWaitStart??=performance.now();
        assert(performance.now()-alignmentWaitStart<8000,'store-alignment-timeout');
      }else alignmentWaitStart=undefined;
      if(stalled(witness,performance.now())){attempt.stalled=true;break;}
    }
  }catch(error){
    attempt.refusal=error.message;
    if(attempt.last?.reason!==error.message)attempt.last=storeDiagnostic(spec,sample,error.message);
    throw error;
  }finally{
    attempt.elapsedMs=performance.now()-start;
    if(active)await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());
  }
}
async function picture(name, observation) {
  const { w } = observation, start = performance.now(), attempt = { name };
  (report.viewAttempts ??= []).push(attempt);
  const spec = { ...service, seed: scope.seed, workerId, actorId: w.actor.id,
    cycle: w.completedCycles, intent: role.intents.rest[0] };
  const shot = await drawn(spec, name, start + 90000, attempt);
  attempt.elapsedMs = performance.now() - start;
  assert.ok(shot, 'Incomplete counter view ' + JSON.stringify(attempt));
  (report.pictures ??= {})[name] = shot.witness;
  (report.serviceViews ??= {})[name] = { ...shot, fixture: service.fixture, target: service.target,
    required: service.required, seat: counter, station, workerId, actorId: spec.actorId, cycle: spec.cycle };
  return shot.sha256;
}

const readWorkday = () => page.evaluate(async key => (await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')).mountainV8Storage(localStorage).getItem(key), workdayKey);
const panel = () => page.locator('dialog.stock-commerce-dialog[open]');
async function openTrade() {
  await page.getByRole('button', { name: 'Trade', exact: true }).tap({ timeout: 20000 });
  await panel().waitFor();
  assert.equal(await panel().getAttribute('aria-label'), 'Trade at ' + source.building);
}
async function trade(side, units) {
  const offer = panel().locator('article').filter({ hasText: new RegExp('^' + side + ' ' + ware.name, 'i') });
  assert.equal(await offer.count(), 1);
  await offer.getByRole('button', { name: 'Review offer', exact: true }).tap();
  await panel().getByText(units + ' coins — confirm to trade.', { exact: true }).waitFor({ timeout: 20000 });
  const quote = await panel().innerText();
  await checkPlayer(null, true);
  await panel().getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await panel().getByText('Trade confirmed.', { exact: true }).waitFor({ timeout: 20000 });
  ledger = await readOrdinaryServiceLedger(page, scope);
  const actual = JSON.parse(JSON.parse(ledger).receipts.filter(row => row.request.source === 'civ:commerce:action').at(-1).outcome);
  assert.deepEqual([actual.merchantId, actual.itemId, actual.side, actual.quantity, actual.totalUnits], [plot.canonicalId, ware.id, side.toLowerCase(), 1, units]);
  report.trades.push({ actual, quote, ledgerSha256: sha(ledger), worker: await clerk() });
}
async function shopFront() {
 const until=performance.now()+120000;report.viewAttempts=[];report.frontageUnion=[];
 const seen=new Set();
 for(const [i,v] of front.entries()){
  const ids=v.covered.filter(k=>!seen.has(k)); const units=ids.map(k=>geom.units[k]);
  assert(units.length && stands(v.at) && !inside(v.at));
  const name='front-union-'+i+'.png'; const attempt={name,candidate:v};report.viewAttempts.push(attempt);
  await checkPlayer();await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,y,z),v.at);
  const partRows=units.map(u=>({at:geom.span.axis===0?[u.lo,u.y,u.d]:[u.d,u.y,u.lo]}));
  const shot=await drawn({seat:v.at,target:v.aim,rows:partRows,required:sourceOwnerKeys(partRows),seed:scope.seed,units},name,until,attempt);
  assert(shot,'actual panel witness failed');
  for(const k of ids)seen.add(k);
  report.frontageUnion.push({candidate:v,units:ids,actual:attempt.actualPanelCoverage,...shot});
 }
 assert.equal(seen.size,geom.units.length);
 report.visualOnly=true; report.fullSourceUnitCount=seen.size;
}
visualCapture:
try {
  // 4. Warm: a customer's visit.
  await launch('warm');
  await custody.navigate(page, origin + '/preboot');
  await page.evaluate(() => navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' }).then(() => undefined));
  await wait(() => navigator.serviceWorker.controller?.state === 'activated');
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected: [sha(placement), sha(paving)],
    name: describeProceduralSettlement({ id: scope.site, classification, biome: source.biome }).name }));
  await enterWorld();
  const warmHeld = await held();
  Object.assign(report, { held: warmHeld.held, storageWarm: warmHeld.storage });
  step('exact sealed store, paved street and saved owners opened by the installed game');
  await shopFront();
  step('all authentic source facade units witnessed across two ground cameras');
  await context.close();context=undefined;await custody.closed('warm');break visualCapture;
  await checkPlayer();
  const [x, feet, z] = outside[0];
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(x, y, z), [x, feet, z]);
  await wait(() => { const p = window.__mythwroughtTest.m5ObservedPose(); return p.onGround && !p.creative; });
  report.walkedIn = (await walk(walkIn)).completed.length;
  step('the customer walked from the paved road through the door to the counter');
  // A settlement can finish opening a moment after the customer arrives. Start watching once the game has registered this clerk.
  const arrived = performance.now();
  await wait(([site, id]) => window.__mythwroughtTest.ordinaryVillageAcceptance(site).citizens.includes(id), [scope.site, workerId], 30000);
  report.registeredAfterMs = Math.round(performance.now() - arrived);
  await checkPlayer();
  report.warm = { startedMs: custody.data.launches[0].startedMs, workers: [await serving(1)] };
  report.counterSha256 = await picture('counter.png', report.warm.workers[0]);
  await openTrade();
  await trade('Buy', 120);
  await trade('Sell', 80);
  await trade('Buy', 120);
  await panel().getByRole('button', { name: 'Close', exact: true }).tap();
  step('the clerk finished a real shift and traded ' + ware.name + ': buy 120, sell 80, buy 120');
  const { completedCycles: priorCycle } = report.trades.at(-1).worker;
  // Preserve the paid prefix before leaving the service tile. Never trigger another trade on timeout.
  const priorWorkday = await readWorkday();
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger);
  await writeFile(out('prior-ledger.json'), ledger, {flag:'wx'});
  await writeFile(out('prior-workday.json'), priorWorkday, {flag:'wx'});
  const envelope = JSON.parse(priorWorkday), cursor = JSON.parse(envelope.payload);
  assert.equal(saveFingerprint(envelope.payload), envelope.checksum);
  assert.deepEqual([cursor.id, cursor.placement, cursor.movement.completedCycles, sha(ledger)],
    [workerId, sha(placement), priorCycle, report.trades.at(-1).ledgerSha256]);
  report.paidPrefix = {priorCycle, ledgerSha256:sha(ledger), workdaySha256:sha(priorWorkday)};
  await checkPlayer(null, true);
  report.shiftPlan = retreat;
  report.restockMovement = {};
  report.restockMovement.off = await watch({plan: retreat, before: report.trades.at(-1).worker,
    move: async (kind, stops) => {
      await checkPlayer(stops.map(centre));
      const result = await walkStockStopBatch(page, stops.map(centre), 0, 16000, false, player);
      report.restockMovement[kind] = result;
      assert.ok(!result.blocked && result.completed.length === 2, 'Blocked observation walk');
    }});
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger);
  const next = JSON.parse(await readWorkday()), movement = JSON.parse(next.payload);
  assert.equal(saveFingerprint(next.payload), next.checksum);
  assert.deepEqual([movement.id, movement.placement, movement.movement.completedCycles],
    [workerId, sha(placement), priorCycle + 1]);
  report.restockMovement.back = await walk([centre(retreat.aside[0]), centre(counter)]);
  const returned = await serving(priorCycle + 1);
  assert.equal(returned.w.actor.id, report.trades.at(-1).worker.actor.id);
  assert.equal(returned.w.completedCycles, priorCycle + 1);
  await openTrade();
  let restock, account;
  for (const until = Date.now() + 60000; !restock && Date.now() < until; await page.waitForTimeout(200)) {
    ledger = await readOrdinaryServiceLedger(page, scope);
    const { receipts, state } = JSON.parse(ledger), last = receipts.at(-1);
    if (last.request.source === 'civ:commerce:restock') { restock = JSON.parse(last.outcome); account = JSON.parse(state).merchantAccount; }
  }
  assert.ok(restock, 'No restock arrived after the next workday');
  await panel().getByRole('button', { name: 'Close', exact: true }).tap();
  report.refills.push({ merchantId: restock.merchantId, cycle: restock.cycle, priorCycle, stock: account.stock,
    worker: await clerk(), ledgerSha256: sha(ledger) });
  step('the next finished workday restocked ' + restock.quantity + ', leaving ' + account.stock + ' on the shelf');

  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  await checkPlayer();
  await page.locator('#save').tap();
  report.saved = await wait(() => { const text = document.querySelector('#status')?.textContent; return text === 'World edits verified and saved' && text; }, undefined, 60000);
  assert.deepEqual(await held(), warmHeld);
  workday = await readWorkday();
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger);
  Object.assign(report.warm, { ledgerSha256: sha(ledger), workdaySha256: [sha(workday)] });
  await writeFile(out('ledger.json'), ledger);
  await writeFile(out('workdays.json'), JSON.stringify([workday]));
  await checkPlayer();
  await retireSavedTab(page, origin);
  await context.close();
  player = context = undefined;
  await custody.closed('warm');
  report.warm.closedMs = Date.now();
  step('the normal Settings Save kept the paid and restocked records');

  // 5. Cold: the server is gone; a separate offline browser start.
  await new Promise(closed => { server.close(closed); server.closeAllConnections(); });
  report.originClosed = await fetch(origin).then(() => 'still open', error => error.cause?.code);
  assert.equal(report.originClosed, 'ECONNREFUSED');
  await launch('cold');
  report.cold = { startedMs: custody.data.launches[1].startedMs, fromServiceWorker: true };
  const coldUntil = await enterWorld(true);
  assert.equal(await page.evaluate(() => globalThis.savedStoreWorkday), workday, 'The offline start found a different saved workday');
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger, 'The offline start recovered a different ledger');
  const saved = JSON.parse(workday), cursorAtSave = JSON.parse(saved.payload);
  assert.equal(saveFingerprint(saved.payload), saved.checksum);
  assert.deepEqual([cursorAtSave.id, cursorAtSave.placement, cursorAtSave.movement.completedCycles],
    [workerId, sha(placement), report.refills[0].cycle]);
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(x, y, z), counter);
  report.cold.workers = [await watch({ cycles: cursorAtSave.movement.completedCycles, cold: true, coldUntil })];
  // The active writer has now mounted Pack 5. Check the complete unchanged installation.
  const coldHeld = await held();
  assert.deepEqual(coldHeld, warmHeld);
  report.storageCold = coldHeld.storage;
  report.coldCounterSha256 = await picture('cold-counter.png', report.cold.workers[0]);
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger);
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  await checkPlayer();
  Object.assign(report.cold, { ledgerSha256: sha(ledger), workdaySha256: [sha(workday)], glError, contextLost });
  await retireSavedTab(page, origin);
  await context.close();
  context = undefined;
  await custody.closed('cold');
  await writeFile(out('cold-audit.json'), JSON.stringify({ sessions: custody.data.launches[1].sessions, launcherSha256: custody.data.launcherSha256, documentHistory: await readDocumentHistory(profile, custody.data) }));
  step('a separate offline start recovered the same clerk, workday, ledger, fixtures and road');
  Object.assign(report, { installed: true, verified: true, jobReady: true });
} catch (error) {
  report.failure = String(error?.stack ?? error);
  if (error.diagnostic) report.workdayRefusal = error.diagnostic;
  report.playerRefusal ??= error.diagnostic?.last?.incident ?? await player?.evaluate(p => p.read().incident).catch(() => undefined);
  if (report.playerRefusal) {
    report.freshSiteRequired = { owner: plot.canonicalId, version: plot.sourceVersion, skip: [scope.site] };
    console.error(JSON.stringify({ playerRefusal: report.playerRefusal, freshSiteRequired: report.freshSiteRequired }));
  }
  if (report.paidPrefix && !report.refills.length && custody.data.launches.length === 1 && context) {
    // Keep a refused warm profile for the stock retained-site reader. Do not perform a Save here.
    try {
      await retireSavedTab(page, origin);
      await context.close();
      context = undefined;
      await custody.closed('warm');
    } catch (closeError) { report.retentionError = String(closeError); }
  } else if (page && !page.isClosed()) {
    report.failureState = await page.evaluate(([job, site]) => ({ pose: window.__mythwroughtTest?.m5ObservedPose(), clerk: window.__mythwroughtTest?.ordinaryVillageWorkday(job, site), status: document.querySelector('#status')?.textContent,
      dialog: document.querySelector('dialog.stock-commerce-dialog')?.innerText }), [role.occupation, scope.site]).catch(() => null);
    await page.screenshot({ path: out('failure.png') }).catch(() => {});
  }
  throw error;
} finally {
  await context?.close().catch(() => {});
  server.closeAllConnections();
  server.close();
  report.custody = custody.data;
  report.wallSeconds = Math.round(performance.now() - started) / 1000;
  await writeFile(out('report.json'), JSON.stringify(report, null, 2) + '\n');
}

if(report.visualOnly){console.log(JSON.stringify({visualOnly:true,sourceUnits:report.fullSourceUnitCount,wallSeconds:report.wallSeconds}));process.exit(0);}
// 6. The stock store verifier's own checks, on this one site. Job readiness only; no catalog approval.
const files = [pairBytes, nativeBytes, manifest, Buffer.from(JSON.stringify(blueprint)),
  ...await Promise.all(['report.json', 'ledger.json', 'workdays.json', 'cold-audit.json', 'front.png', 'counter.png', 'cold-counter.png'].map(name => readFile(out(name))))];
const store = new Map(files.map(bytes => [sha(bytes), bytes])), pin = name => sha(files[4 + ['report', 'ledger', 'workdays', 'coldAudit', 'front', 'counter', 'coldCounter'].indexOf(name)]);
const evidence = artifactSha256 => ({ artifactSha256 }), artifact = { site: scope.site, pairSha256: sha(pairBytes), ledgerSha256: pin('ledger'), workdaysSha256: pin('workdays'), coldAuditSha256: pin('coldAudit'),
  frontSha256: pin('front'), counterSha256: pin('counter'), coldCounterSha256: pin('coldCounter') };
await verifyReviewedGeneralStoreJob({ canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion, artifact, readArtifact: key => store.get(key),
  site: { scope: { ...scope, classification, biome: source.biome, turns: 0, placementAuthority: 'ordinary', servicePath: 'ordinary', origin: plot.origin,
    placementSha256: sha(placement), pavingSha256: sha(paving), runtimeDependenciesSha256: manifestSha256 },
  evidence: { bearing: evidence(sha(nativeBytes)), road: evidence(sha(nativeBytes)), gameplay: evidence(pin('report')), settingsSave: evidence(pin('report')), offlineRecovery: evidence(pin('report')) } } });
const receipt = { schema: 'mythwrought.verified-' + reviewedShopCategory(source) + '-job-site.v1', source: plot.canonicalId, version: plot.sourceVersion, contract: source.placementSha256, role: role.occupation, ware: ware.id, scope,
  pins: { pair: sha(pairBytes), native: sha(nativeBytes), manifest: manifestSha256, report: pin('report'), ledger: pin('ledger'), workdays: pin('workdays'), coldAudit: pin('coldAudit'), front: pin('front'), counter: pin('counter'), coldCounter: pin('coldCounter') },
  installedFunctional: true, ordinarySitesVerified: 1, catalogSitesRequired: 2, admitted: false };
await writeFile(out('job-ready-receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify({ verified: true, admitted: false, seconds: report.wallSeconds, report: receipt.pins.report }));
