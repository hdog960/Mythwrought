import{settleExactGroundedSeat}from'./helpers/civ-exact-grounded-seat-settle-DOT.mjs';
import{captureMaterialActorVisible}from'./helpers/civ-material-actor-only-capture.mjs';
import{verifyMaterialActorLineOfSight}from'./helpers/civ-material-actor-visibility.mjs';
import {assertExactDispatchIdentity} from './helpers/civ-exact-dispatch-identity.mjs';
import {installedBrowserDependency} from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import {shopExteriorArguments} from '../tools/civilization/shop-warm-exterior-plan.mjs';
import {validateShopWholeExteriorPlan,validateShopWholeExteriorSeats} from '../tools/civilization/shop-whole-exterior-sundried-B218693-DOT.mjs';
import {captureShopWholeExterior} from './helpers/civ-shop-whole-preview.mjs';
import {previewManifestGate} from './helpers/civ-preview-manifest-boundary.mjs';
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
import { openExactSundriedStagedShopWorld } from '../tools/civilization/open-exact-sundried-shop-world-DOT.mjs';
import { generalStoreSources, prepareReviewedGeneralStore, reviewedShopCategory } from '../src/civilization/original-general-store.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { collides } from '../src/voxel.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';
import { customerCourse, storageStands, storefrontRows, verifyReviewedGeneralStoreJob } from '../tools/civilization/reviewed-general-store-sundried-exact-private.mjs';
import {waitColdAuthoritativeHealth} from '../tools/civilization/cold-authoritative-health.mjs';
import {singleShopHealthCapability} from '../tools/civilization/single-shop-health-capability.mjs';
import { approachRisk, selectRetreat, trackShopPlayer } from '../tools/civilization/shop-survival.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';
import { readDocumentHistory, retireSavedTab, startColdCustody } from './helpers/civ-prestige-cold-custody.mjs';
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import { assertPrestigeQualificationLaunch,recoverScopedSettlementFixture,armPrestigeQualification,verifyPrestigeQualification } from './helpers/civ-reviewed-offline-stage.mjs';

const [manifestSha256,pairPath,nativePath,outputArgument,...options]=process.argv.slice(2);
assert(outputArgument&&/^[a-f0-9]{64}$/.test(manifestSha256),'Pass MANIFEST_SHA256 PAIR NATIVE_REPORT NEW_OUTPUT [--preflight] [--exterior-plan=FILE]');
const {preflight,exteriorPlanPath,exactIdentityPath,exactIdentitySha256}=shopExteriorArguments(options);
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

if(exactIdentityPath){const bytes=await readFile(exactIdentityPath);assert.equal(sha(bytes),exactIdentitySha256,'Changed exact identity pin');assertExactDispatchIdentity(JSON.parse(bytes),{plot,source,entry,classification,role,ware,pairBytes,nativeBytes});}

// 2. What must physically stand there, and the real way in.
const at = local => local.map((value, axis) => value + plot.origin[axis]), centre = ([x, feet, z]) => [x + .5, feet, z + .5];
const counter = at(role.publicCell), station = centre(at(role.route.at(-1))), workerId = scope.site + ':' + role.key + ':' + role.occupation;
const workdayKey = 'mythwrought-civ-' + scope.site + ':' + role.key + '-workday-v1:' + scope.seed;
const storageCells = storageStands(source, blueprint).map(row => at([row.x, row.y, row.z]));
const rows = storefrontRows(source, blueprint).map(row => ({ at: at([row.x, row.y, row.z]) })), regions = [...new Set(rows.map(row => physicalRegionAt(...row.at).key))].sort();
const world = await openExactSundriedStagedShopWorld(paved.staged, scope,{catalog,plot,entry,blueprint}), fenced = Object.hasOwn(paved.staged, 'constructionFence');
const rawOpticsPath='D:/MW-CIV-Bank-Dispatcher-Private-q1659/r2-potion-shop-desert-small-01-218693-saved-optics-1798713196680.json',opticsRaw=await readFile(rawOpticsPath),optics=JSON.parse(opticsRaw);assert.equal(sha(opticsRaw),'1af040c30ddbe515cccb58a5db56c20bb46971dc79908f5d8ef20086c36b4594');assert.deepEqual(optics.ready.scope,scope);assert.deepEqual(optics.ready.camera.plot,plot);assert(optics.ready.actorPublicCourseVerified&&optics.ready.actorViews.every(x=>x.actualStockPhysicalPreflight&&x.liveRenderedActorNotTested&&x.seatWalk.forward.ok&&x.seatWalk.reverse.ok));const actorSeat=optics.ready.actorViews.find(x=>x.waypoint===role.route.length-1);assert(actorSeat&&actorSeat.rays.length===3);assert.deepEqual(actorSeat.point,station);assert(!collides(world,actorSeat.seat[0]+.5,actorSeat.seat[1],actorSeat.seat[2]+.5)&&collides(world,actorSeat.seat[0]+.5,actorSeat.seat[1]-.002,actorSeat.seat[2]+.5));
const rawNomPath='D:/MW-CIV-Sundried-Pixel-Private-q1737/sundried-fixture-signed-ray-nominations-q1777.json',rawNom=await readFile(rawNomPath);assert.equal(sha(rawNom),'cd896576e542e2c77711f31a3effcf6a676198bcf488f160b5f7dadca2b677f4');const oldNom=JSON.parse(rawNom),oldOrigin=[-60212,9,-22610],remap=p=>p.map((n,k)=>n-oldOrigin[k]+plot.origin[k]),packFixtures=role.fixtures.filter(f=>f.asset.startsWith('pack5:')).map(f=>({...f,at:at(f.at)}));assert.equal(packFixtures.length,3);const fixtureSeats=packFixtures.map(f=>{const n=oldNom.fixtures.find(x=>x.asset===f.asset);assert.deepEqual(remap(n.at),f.at);const support=[f.at[0],f.at[1]-1,f.at[2]];assert.equal(world.pack5Layer.cell(support)?.symbolicId,'pack5:081');const candidates=n.candidates.map(c=>({seat:remap(c.seat),target:remap(c.target),path:c.path.map(remap)})).filter(c=>c.path.every(p=>!collides(world,p[0]+.5,p[1],p[2]+.5)&&collides(world,p[0]+.5,p[1]-.002,p[2]+.5))&&c.path.slice(1).every((b,i)=>[.25,.5,.75].every(t=>!collides(world,c.path[i][0]+.5+(b[0]-c.path[i][0])*t,b[1],c.path[i][2]+.5+(b[2]-c.path[i][2])*t))));assert(candidates.length>=2,'New B exact grounded fixture candidates missing '+f.asset);return{fixture:f,support,candidates}});const roofAuditPath='D:/MW-CIV-Sundried-Pixel-Private-q1737/sundried-roof-support-exact-source-q1761.json',roofAuditRaw=await readFile(roofAuditPath),roofAudit=JSON.parse(roofAuditRaw);assert.equal(sha(roofAuditRaw),"d42a8838058a5fc28f952f7c38c5ba1bb25fcc7c9ae870fb49cd4ef0d8e7906f");assert.equal(roofAudit.roofRooted,272);assert.equal(roofAudit.allRoofRows.length,272);const roofRows=roofAudit.allRoofRows.map(at);assert(roofRows.every(p=>world.pack5Layer.cell(p)?.symbolicId==='pack5:080'));
const healthOwnerPath='./src/civilization/ordinary-single-shop-health.mjs';
const stockHealthHostPath='./src/age-of-integration/world-health-owner.mjs';
const installedOrdinaryHealthOwner=Object.hasOwn(assets,healthOwnerPath)&&sha(await readFile(healthOwnerPath))===assets[healthOwnerPath]&&Object.hasOwn(assets,stockHealthHostPath)&&sha(await readFile(stockHealthHostPath))===assets[stockHealthHostPath]&&(await readFile(stockHealthHostPath,'utf8')).includes('eagerInitialize = false')&&sha(await readFile('src/main.mjs'))===assets['./src/main.mjs']&&(await readFile('src/main.mjs','utf8')).includes("import"+"('./civilization/ordinary-single-shop-health.mjs')");
const healthCapability=singleShopHealthCapability({world,scope,stage:paved,plot,blueprint,freshIsolatedSingleSite:true,installedOrdinaryHealthOwner});
if(healthCapability.state==='canonical-owner-unavailable'){
  if(preflight){console.log(JSON.stringify({ready:false,healthCapability,scope,plot,installed:false}));process.exit(1);}
  throw Object.assign(Error('Installed shop health preflight: '+healthCapability.reason),{healthCapability});
}
const exteriorIdentity={scope,plot,sourceVersion:plot.sourceVersion,sourcePayloadSha256:source.payloadSha256??source.sourceVersion,pairSha256:sha(pairBytes),nativeReportSha256:sha(nativeBytes),manifestSha256};
const warmExterior=exteriorPlanPath?validateShopWholeExteriorPlan(JSON.parse(await readFile(exteriorPlanPath)),{...exteriorIdentity,blueprint}):null;
if(warmExterior)validateShopWholeExteriorSeats(world,warmExterior);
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
// A standing place in front of the door with a clear view of the shop front.
const target = [door.at[0] + .5, door.at[1] + 1.8, door.at[2] + .5], front = [];
// A long north facade can include the last corner of the camera's surface
// window. Check the real stock owner plan before selecting an exterior view.
import {chunkWindow} from '../src/voxel.mjs';
import {planHeightStream} from '../src/world-height-stream.mjs';
import {sectionWindow, sectionChunkRadius} from '../src/depth.mjs';
import {runtimeMeshKey} from '../src/world-height.mjs';
const projected = new Map();
const previewSpan = { fernmantle: 28, fernhaven: 29, rimehaven: 39, rimefin: 25, dunepaw: 42, willowpaw: 44 }[source.key];
function projectsFullFront({at:[x,feet,z]}) {
  if (!previewSpan) return true;
  const key = [Math.floor(x/16),feet,Math.floor(z/16)].join();
  if (!projected.has(key)) {
    const sections = sectionWindow(feet);
    const ground = sections.flatMap(section => chunkWindow(x+.5,z+.5,sectionChunkRadius(section,sections[0])).map(c=>({...c,section})));
    const plan = planHeightStream(world,{x:x+.5,z:z+.5,feet,onGround:true,vX:0,vZ:0},ground);
    const selected = new Set(plan.map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
    projected.set(key,regions.every(k=>selected.has(k)));
  }
  return projected.get(key);
}
const span = previewSpan ?? 6;
for (let reach = 8; reach <= 15; reach++) for (let side = -span; side <= span; side++) {
  const x = door.at[0] + dx * reach - dz * side, z = door.at[2] + dz * reach + dx * side;
  const feet = Array.from({ length: 12 }, (_, drop) => door.at[1] + 3 - drop).find(y => stands([x, y, z]));
  if (feet === undefined || inside([x, feet, z])) continue;
  const eye = [x + .5, feet + 1.55, z + .5], clear = [[0, 0], [-3, 0], [3, 0], [-3, 2], [3, 2], [0, 3], [-5, 1], [5, 1]].filter(([across, up]) => {
    const goal = [target[0] - dz * across, target[1] + up, target[2] + dx * across], steps = Math.ceil(Math.hypot(...goal.map((value, axis) => value - eye[axis])) * 5);
    for (let step = 1; step < steps; step++) {
      const cell = goal.map((value, axis) => Math.floor(eye[axis] + (value - eye[axis]) * step / steps));
      if (inside(cell)) return true;
      if (world.get(...cell) || world.manual14Layer?.get(cell) || world.pack5Layer?.cell(cell)) return false;
    }
    return true;
  }).length;
  front.push({ at: [x, feet, z], clear, score: clear * 100 - Math.abs(reach - 12) * 5 - Math.abs(side) * 4 });
}
// The game draws the 16-block sections up to two away from the customer. Stand where all of the required front is among them, if such a clear place exists.
const drawsWholeFront = ({ at: [x, , z], clear }) => clear >= 5 && regions.every(key => {
  const [cx, cz] = key.replace('sky:', '').split(',').map(Number);
  return Math.max(Math.abs(cx - Math.floor(x / 16)), Math.abs(cz - Math.floor(z / 16))) <= 2;
});
front.sort((a, b) => drawsWholeFront(b) - drawsWholeFront(a) || b.score - a.score);
if (previewSpan) {
  const chosen = front.find(view => drawsWholeFront(view) && projectsFullFront(view));
  if (preflight) console.log(JSON.stringify({regions, projected:Object.fromEntries(projected),chosen}));
  assert(chosen, 'No clear exterior view projects all of the exact merchant frontage');
  front.unshift(chosen);
}
assert.ok(front[0]?.clear >= 5, 'No clear standing view of the shop front');
const browserDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
if (preflight) {
  console.log(JSON.stringify({ ready: true, healthCapability, browserDependencies:browserDependency.identity, classification, aside, routeOwners: shiftPlan.owners, bodyProtected: shiftPlan.protectedKeys, scope, plot, ware: ware.id, counter, station, workerId, walkIn: walkIn.length, front: front[0], regions: regions.length, pairSha256: sha(pairBytes), manifestSha256, installed: false, ...(warmExterior&&{warmExteriorPlanVerified:true,warmExteriorOwners:warmExterior.owners.length,warmExteriorViews:warmExterior.plan.views.length}) }));
  process.exit(0);
}

// 3. Only the sealed files of this build are ever served.
const types = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip' };
assertPrestigeQualificationLaunch();
  await mkdir(out('.'));
const manifestGate=previewManifestGate(manifest,manifestSha256,{bytes:await readFile('sw-m5.js'),pin:assets['./sw-m5.js']});
const server = createServer(async (request, response) => {
  try {
    if(manifestGate.handle(request,response))return;
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/preboot') return response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Shop job</title>');
    const name = '.' + pathname, body = await readFile(pathname === '/' ? 'index.html' : name);
    assert.ok(Object.hasOwn(assets, name) && sha(body) === assets[name]);
    response.writeHead(200, { 'content-type': pathname === '/' ? 'text/html' : types[extname(name)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((ready, failed) => server.once('error', failed).listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port, profile = out('profile'), started = performance.now();
const {chromium,executablePath}=browserDependency, custody = await startColdCustody(profile, origin);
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
  context = await chromium.launchPersistentContext(profile, { executablePath, args: process.env.CHROMIUM_ARGS?.split(' '),
    viewport: source.category === 'pet-shop' && label === 'cold' ? {width:320,height:180} : { width: 932, height: 520 }, isMobile: true, hasTouch: true });
  page = context.pages()[0] ?? await context.newPage();
  await armPrestigeQualification(page,origin,scope,[sha(placement),sha(paving)]);
  if (source.category === 'pet-shop') page.setDefaultTimeout(180000);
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
  const qualification=await verifyPrestigeQualification(page,scope,[sha(placement),sha(paving)]);
  if(qualification)(report.prestigeQualification??=[]).push({phase:cold?'cold':'warm',...qualification});
  player = await page.evaluateHandle(trackShopPlayer);
  if(cold) report.cold.initialHealth=await waitColdAuthoritativeHealth(page,{seed:scope.seed,player,requireFull:true});
  if (cold && source.category === 'pet-shop') {
    // Keep the clerk's floor in view during streaming on the low-cost preset.
    await page.evaluate(() => window.__mythwroughtTest.setOrientation(0, -Math.PI/2+.02));
    await page.locator('#renderPreset').selectOption('economy', {force:true});
  }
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
// On the CPU-only test host, use the standard Economy preset for the shop.
// Reduce the viewport during approach and workday waits, then restore mobile
// framing before all menu interactions and pictures. No game clock changes.
async function waitForClerk(func, cold = false) {
  if (source.category !== 'pet-shop' || cold) return func();
  await page.locator('#renderPreset').selectOption('economy', {force:true});
  await page.evaluate(() => window.__mythwroughtTest.setOrientation(0, Math.PI/2-.02));
  await page.setViewportSize({width:360,height:206});
  try { return await func(); } finally {
    await page.setViewportSize({width:932,height:520});
    await aim([station[0],station[1]+1.4,station[2]]);
  }
}
const watch = options => waitForClerk(() => observeWorkday(page, { scope, player, plan: shiftPlan, ...options, log: event => {
  (report.shiftObservations ??= []).push(event);
  console.log(JSON.stringify(event));
}}), options.cold);
const serving = cycles => watch({cycles});
const clerk = () => page.evaluate(([job, site]) => window.__mythwroughtTest.ordinaryVillageWorkday(job, site), [role.occupation, scope.site]);
const returnCounter=async()=>{(report.counterSettles??=[]).push(await settleExactGroundedSeat(page,counter,scope.seed));};
const waitPack5Physical=async label=>{const until=Date.now()+30000;while(Date.now()<until){const p=await page.evaluate(fs=>{const t=window.__mythwroughtTest;return{status:t.ordinarySettlementStatus(),rows:fs.map(f=>t.pack5Block(...f.at)),faults:t.gpuUploadFaults()}},packFixtures);if(p.status.pack5Ready&&!p.faults.length&&p.rows.every((x,i)=>x?.symbolicId===packFixtures[i].asset&&x.variant===packFixtures[i].variant&&x.rotation===packFixtures[i].orientation)){report[label+'ActualPack5Physical']=p;return;}await new Promise(ok=>setTimeout(ok,150));}throw Error('Actual Pack5 readiness failed '+label);};
const actorOptics=async(label,restored)=>{const w=await clerk();assert(w?.actor?.id&&w.id===workerId&&w.restored===restored&&w.actor.grounded);assert(Math.hypot(w.actor.position[0]-station[0],w.actor.position[2]-station[2])<=.18);const actorWitness={site:scope.site,occupation:role.occupation,workerId,actorId:w.actor.id,cycle:w.completedCycles,registrationRevision:w.registrationRevision,placementRevision:w.placementRevision,restored},seat=actorSeat.seat;await page.evaluate(seat=>window.__mythwroughtTest.teleportCave(...seat),seat);await page.waitForFunction(seat=>{const p=window.__mythwroughtTest.m5ObservedPose();return p.onGround&&!p.creative&&Math.abs(p.x-seat[0]-.5)<.025&&Math.abs(p.z-seat[2]-.5)<.025&&Math.abs(p.feet-seat[1])<.025},seat,{timeout:10000});const r=await captureMaterialActorVisible(page,{actorWitness,seat,output:out(label+'-worker-actual.png'),deadlineMs:20000,verifyActorLineOfSight:samples=>verifyMaterialActorLineOfSight(world,samples)});await writeFile(out(label+'-worker-actual-proof.json'),JSON.stringify(r,null,2)+'\n');assert(r.ready,'Sundried actual actor optics refused '+r.holdReason);report[label+'ActualActor']={imageSha256:r.imageSha256,actorId:w.actor.id,cycle:w.completedCycles,ready:true};await returnCounter();};
const captureFixtures=async label=>{const captures=[];for(const [k,n]of fixtureSeats.entries()){const f=n.fixture;let done=false;for(const c of n.candidates){const {seat,target}=c;await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);const p=t.m5ObservedPose(),dx=target[0]-p.x,dz=target[2]-p.z;t.setOrientation(Math.atan2(dx,dz),Math.atan2(target[1]-p.feet-1.55,Math.hypot(dx,dz)));t.startCivVisualWitness();},{seat,target});try{const until=Date.now()+4000;while(Date.now()<until){const o=await page.evaluate(async({f,target})=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose(),a=t.pack5Block(...f.at),support=[f.at[0],f.at[1]-1,f.at[2]],actualSupport=t.pack5Block(...support),eye=[p.x,p.feet+1.55,p.z],{makePack5Fixture}=await import('/src/block-packs/pack-5/fixture.mjs'),{PACK5_BUILDER_FAMILIES}=await import('/src/pack5-integration/catalog.mjs'),proj=makePack5Fixture(PACK5_BUILDER_FAMILIES);let ray=null;if(actualSupport?.symbolicId==='pack5:081')proj.setSupport(support);if(a&&actualSupport?.symbolicId==='pack5:081'&&proj.place(a.symbolicId,a.anchor,a.rotation,a.variant).ok)ray=proj.raycast(eye,target.map((v,k)=>v-eye[k]),6);return{a,p,actualSupport,ray,base:t.heightTarget(),draw:t.civVisualWitnessFrame(),faults:t.gpuUploadFaults()};},{f,target});const key=f.at.join(',')+'/'+f.asset+'/'+f.orientation+'/'+f.variant;if(o.p.onGround&&!o.p.creative&&o.p.seed===scope.seed&&o.ray?.symbolicId===f.asset&&JSON.stringify(o.ray.anchor)===JSON.stringify(f.at)&&o.draw?.pack5Drawn?.includes(key)&&!o.draw.pending.length&&(o.base.distance===null||o.base.distance>=o.ray.distance-.03)&&!o.faults.length){const image=label+'-fixture-'+k+'.png',b=await page.screenshot({path:out(image)});captures.push({fixture:f,seat,target,supportPath:c.path,actual:o,image,sha256:sha(b)});done=true;break;}await new Promise(ok=>setTimeout(ok,100));}}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}if(done)break;}assert(done,'No actual supported fixture ray '+label+' '+f.asset);}report[label+'FixtureCaptures']=captures;const exact=await page.evaluate(rows=>rows.map(at=>window.__mythwroughtTest.pack5Block(...at)),roofRows);assert.equal(exact.length,272);assert(exact.every((a,k)=>a?.symbolicId==='pack5:080'&&JSON.stringify(a.anchor)===JSON.stringify(roofRows[k])));report[label+'ActualRoofRows']={count:272,sha256:sha(exact),allExact:true};const s=shiftPlan.course.at(-3),seat=s.map(Math.floor),target=[s[0],plot.origin[1]+7.5,s[2]];await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);const p=t.m5ObservedPose(),dx=target[0]-p.x,dz=target[2]-p.z;t.setOrientation(Math.atan2(dx,dz),Math.atan2(target[1]-p.feet-1.55,Math.hypot(dx,dz)));t.startCivVisualWitness();},{seat,target});try{const until=Date.now()+5000;while(Date.now()<until){const o=await page.evaluate(()=>{const t=window.__mythwroughtTest;return{p:t.m5ObservedPose(),draw:t.civVisualWitnessFrame(),faults:t.gpuUploadFaults()}}),visible=o.draw?.pack5Drawn?.filter(k=>k.includes('/pack5:080/'))??[];if(o.p.onGround&&!o.p.creative&&visible.length&&!o.faults.length){const image=label+'-roof-interior.png',b=await page.screenshot({path:out(image)});report[label+'RoofInterior']={seat,target,visible,actual:o,image,sha256:sha(b)};break;}await new Promise(ok=>setTimeout(ok,150));}assert(report[label+'RoofInterior'],'Actual roof rendered witness required '+label);}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}};
const walk = async (stops, pitch = 0) => {
  await checkPlayer(stops);
  const result = await waitForClerk(() => walkStockStopBatch(page, stops, source.category === 'pet-shop' ? 1.5 : pitch, null, false, player));
  await checkPlayer();
  assert.ok(!result.blocked, 'The customer could not walk on: ' + JSON.stringify(result.blocked));
  return result;
};
const aim = point => page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(...point), point);
/** Waits until the running game really draws every part of the shop in view, four frames in a row, then takes the picture.
    Pack 5 floors, walls and roofs stream in a page at a time after a start, so their own pending count must reach zero too. */
async function drawn(target, name, limit, needed = []) {
  await aim(target);
  await page.evaluate(() => window.__mythwroughtTest.startCivVisualWitness());
  try {
    let n = 0, previous = -1, seen, indoor = 0;
    for (const until = Date.now() + limit; Date.now() < until && n < 4; await page.waitForTimeout(90)) {
      const { frame, state, incident } = await page.evaluate(({regions, guard}) => {
        const game = window.__mythwroughtTest, frame = game.civVisualWitnessFrame(), { chunks, pending } = game.snapshot();
        return { frame, incident: guard.read().incident, state: { missing: regions.filter(key => !chunks.includes(key)), pending: regions.filter(key => pending.includes(key)), faults: game.gpuUploadFaults(), pose: game.m5ObservedPose(),
          pack5Pending: Number(document.getElementById('scene').dataset.pack5PendingPages) } };
      }, {regions: needed, guard: player});
      if (incident) throw Error(incident.reason);
      if (!frame || frame.frame === previous) continue;
      previous = frame.frame;
      const view = visualFrameHandoff(rows, frame, { target }), ready = view.ready && !state.missing.length && !state.pending.length && !state.faults.length && state.pack5Pending === 0;
      n = ready ? n + 1 : 0;
      seen = { frame: frame.frame, ...state, ready, n, reason: view.reason, drawnInView: view.expected?.length };
      // Indoor clerk pictures are separate from the exterior acceptance. As in
      // capturePrestigeVisual, waiting cannot bring an unselected exterior
      // region into a fixed camera. Keep the refusal and require four clean
      // frames with all selected regions actually resident and drawn.
      if (source.category === 'pet-shop' && ['counter.png','cold-counter.png'].includes(name)) {
        indoor = view.reason === 'camera-selection' && !view.missing.length && !view.pending.length &&
          !view.notDrawn.length && !state.faults.length && state.pack5Pending === 0 ? indoor + 1 : 0;
        if (indoor >= 4) { seen.indoorFrames = indoor; seen.excluded = view.ineligible; break; }
      }
    }
    return { witness: seen, sha256: sha(await page.screenshot({ path: out(name) })) };
  } finally { await page.evaluate(() => window.__mythwroughtTest.stopCivVisualWitness()); }
}
const picture = async (name, point) => { const { witness, sha256 } = await drawn(point, name, 90000); (report.pictures ??= {})[name] = witness; return sha256; };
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
  const [view] = front;
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(x, y, z), view.at);
  await wait(({ at: [x, feet, z], guard }) => {
    const incident = guard.read().incident;
    if (incident) throw Error(incident.reason);
    const p = window.__mythwroughtTest.m5ObservedPose();
    return p.onGround && !p.creative && Math.hypot(p.x - x - .5, p.z - z - .5) < .12 && Math.abs(p.feet - feet) < .03;
  }, { at: view.at, guard: player });
  report.frontage = { candidate: view, target, required: regions, ...await drawn(target, 'front.png', 120000, regions) };
  assert.ok(report.frontage.witness?.n >= 4, 'The shop front never finished drawing: ' + JSON.stringify(report.frontage.witness));
}

try {
  // 4. Warm: a customer's visit.
  await launch('warm');
  await custody.navigate(page, origin + '/preboot');
  await page.evaluate(() => navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' }).then(() => undefined));
  await wait(() => navigator.serviceWorker.controller?.state === 'activated');
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected: [sha(placement), sha(paving)],
    name: describeProceduralSettlement({ id: scope.site, classification, biome: source.biome }).name }));
  await enterWorld();
  await waitPack5Physical("warm"); const warmHeld = await held();
  Object.assign(report, { held: warmHeld.held, storageWarm: warmHeld.storage });
  step('exact sealed store, paved street and saved owners opened by the installed game');
  await shopFront();
  step('the whole shop front drew from a standing place outside');
  if(warmExterior){
    const prior=await held();
    try{if(warmExterior.plan.foregroundProof?.viewport?.width===960){await page.setViewportSize({width:1308,height:601});}await waitColdAuthoritativeHealth(page,{seed:scope.seed,player,requireFull:true});const startedVisual=performance.now();const receipt=await captureShopWholeExterior(page,player,warmExterior.plan.foregroundProof,warmExterior.rows,{phase:'B',file:out,writeFile,context,manifestGate,previewRequest:{...exteriorIdentity,placement,paving,pairBytes:pairBytes.toString('utf8'),visualOnly:true,optIn:true,limits:warmExterior.plan.limits}});const visual={receipt:{visualUnion:receipt,wallSeconds:(performance.now()-startedVisual)/1000},sha256:sha(await readFile(out('B-source-visual-report.json')))};assert.deepEqual(await held(),prior);report.warmExterior={visualReportSha256:visual.sha256,visualOwners:visual.receipt.visualUnion.owners.length,wallSeconds:visual.receipt.wallSeconds,reviewPending:true};step('actual complete source exterior captured in same warm session; independent review pending');}
    catch(error){assert.deepEqual(await held(),prior);report.warmExterior={failed:true,reason:String(error.message??error)};throw error;}finally{if(warmExterior.plan.foregroundProof?.viewport?.width===960)await page.setViewportSize({width:932,height:520});}
  }
  await checkPlayer();
  // A pet shop has complete native round trips for the exterior and BOTH
  // public courses. Start on the last straight run and actually approach the clerk.
  const shortVisit = source.category === 'pet-shop';
  let stops = walkIn;
  if (shortVisit) {
    const approach = accepted.publicApproachCourse;
    assert(approach.winner.forward.ok && approach.winner.reverse.ok &&
      approach.placementSha256 === sha(placement) && approach.companionPavingSha256 === sha(paving));
    const { publicCourse, pairedPublicCourses } = accepted.interiors;
    assert(publicCourse.forward.ok && publicCourse.reverse.ok && pairedPublicCourses.length === 2 &&
      pairedPublicCourses.every(c => c.forward.ok && c.reverse.ok));
    assert.deepEqual(publicCourse.course.map(({ x, feet, z }) => [x + .5, feet, z + .5]), course);
    stops = course.slice(-3);
    assert(stops.length === 3 && stops.every(p => p.every(Number.isFinite)));
    report.nativeAccess = { approach, publicCourse, pairedPublicCourses };
  }
  await captureFixtures('warm');
  const [x, feet, z] = shortVisit ? stops[0].map(Math.floor) : outside[0];
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(x, y, z), [x, feet, z]);
  await wait(() => { const p = window.__mythwroughtTest.m5ObservedPose(); return p.onGround && !p.creative; });
  const inward = await walk(stops);
  report.walkedIn = inward.completed.length;
  if (shortVisit) {
    assert.equal(report.walkedIn, stops.length);
    report.counterApproach = inward;
  }
  step(shortVisit ? 'the customer walked the last two cells to the counter after both complete native routes passed' : 'the customer walked from the paved road through the door to the counter');
  // A settlement can finish opening a moment after the customer arrives. Start watching once the game has registered this clerk.
  const arrived = performance.now();
  await wait(([site, id]) => window.__mythwroughtTest.ordinaryVillageAcceptance(site).citizens.includes(id), [scope.site, workerId], 30000);
  report.registeredAfterMs = Math.round(performance.now() - arrived);
  await checkPlayer();
  report.warm = { startedMs: custody.data.launches[0].startedMs, workers: [await serving(1)] };
  report.counterSha256 = await picture('counter.png', [station[0], station[1] + 1.4, station[2]]); await actorOptics('warm',false); await serving(1);
  await openTrade();
  await trade('Buy', 120);
  if (shortVisit) await page.screenshot({path:out('feed-bought.png')});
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
      const result = await walkStockStopBatch(page, stops.map(centre), source.category === 'pet-shop' ? 1.5 : 0, 16000, false, player);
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
  if (shortVisit) await page.screenshot({path:out('settings-saved.png')});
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
  if (shortVisit) {
    await page.setViewportSize({width:932,height:520});
    await aim([station[0],station[1]+1.4,station[2]]);
  }
  // The active writer has now mounted Pack 5. Check the complete unchanged installation.
  await waitPack5Physical("cold"); const coldHeld = await held();
  assert.deepEqual(coldHeld, warmHeld);
  report.storageCold = coldHeld.storage;
  report.coldCounterSha256 = await picture('cold-counter.png', [station[0], station[1] + 1.4, station[2]]); await actorOptics('cold',true); await captureFixtures('cold'); await returnCounter();
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger);
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  await checkPlayer();
  report.cold.finalHealth=await waitColdAuthoritativeHealth(page,{seed:scope.seed,player,requireFull:true});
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
