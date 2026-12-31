import {waitColdAuthoritativeHealth} from '../tools/civilization/cold-authoritative-health.mjs';
import {captureShopWholeExterior} from './helpers/civ-shop-whole-preview.mjs';
import {previewManifestGate} from './helpers/civ-preview-manifest-boundary.mjs';
import {assertExactDispatchIdentity} from './helpers/civ-exact-dispatch-identity.mjs';
import {installedBrowserDependency} from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import {shopExteriorArguments} from '../tools/civilization/shop-warm-exterior-plan.mjs';
import {validateShopWholeExteriorPlan,validateShopWholeExteriorSeats} from '../tools/civilization/shop-whole-exterior-plan.mjs';
// One real shopkeeper's or bookseller's day at a registered shop, in a detached build that its owner has already prepared.
//   CHROMIUM_EXECUTABLE_PATH=... node tests/civ-reviewed-general-store-browser.mjs MANIFEST_SHA256 PAIR NATIVE_REPORT NEW_OUTPUT [--preflight]
// Run it from the root of that build. It must already carry its registered settlement row for the store under its pinned placement contract, and the pair must already
// hold the signed placement and road. This runner adds neither: when one is missing it stops before opening a browser.
// The customer walks in from the paved road and trades with the clerk (buy, sell, buy), steps aside while the clerk finishes the next workday, and finds the
// shelf restocked once. After the normal Settings Save the server stops, and a separate offline browser start must recover the same clerk and records.
import {prepareRetainedShopVisualOnly} from '../tools/civilization/retained-shop-visual-only.mjs';
import {execFileSync} from 'node:child_process';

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


import { collides } from '../src/voxel.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';
import { storageStands, storefrontRows } from '../tools/civilization/reviewed-general-store.mjs';
import { trackShopPlayer } from '../tools/civilization/shop-survival.mjs';

import { readOrdinaryPlacementReceipts } from './helpers/civ-ordinary-service-ledger.mjs';
import { retireSavedTab, startColdCustody } from './helpers/civ-prestige-cold-custody.mjs';

import { assertPrestigeQualificationLaunch,recoverScopedSettlementFixture,armPrestigeQualification,verifyPrestigeQualification } from './helpers/civ-reviewed-offline-stage.mjs';

const [manifestSha256,pairPath,nativePath,outputArgument,...options]=process.argv.slice(2);
assert(outputArgument&&/^[a-f0-9]{64}$/.test(manifestSha256),'Pass MANIFEST_SHA256 PAIR NATIVE_REPORT NEW_OUTPUT [--preflight] [--exterior-plan=FILE]');
const flags=options.filter(x=>x.startsWith('--retained-visual='));
assert.equal(flags.length,1,'One pinned retained visual authorization required');
const [ ,proofPath,proofSha]=flags[0].match(/^--retained-visual=(.+)#([a-f0-9]{64})$/)??[];
assert(proofPath&&proofSha,'Retained visual authorization must be raw hash pinned');
const {preflight,exteriorPlanPath,exactIdentityPath,exactIdentitySha256}=shopExteriorArguments(options.filter(x=>x!==flags[0]));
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

const storageCells = storageStands(source, blueprint).map(row => at([row.x, row.y, row.z]));
const rows = storefrontRows(source, blueprint).map(row => ({ at: at([row.x, row.y, row.z]) })), regions = [...new Set(rows.map(row => physicalRegionAt(...row.at).key))].sort();
const world = await openStagedShopWorld(paved.staged, scope), fenced = Object.hasOwn(paved.staged, 'constructionFence');
const exteriorIdentity={scope,plot,sourceVersion:plot.sourceVersion,sourcePayloadSha256:source.payloadSha256??source.sourceVersion,pairSha256:sha(pairBytes),nativeReportSha256:sha(nativeBytes),manifestSha256};
const warmExterior=exteriorPlanPath?await validateShopWholeExteriorPlan(JSON.parse(await readFile(exteriorPlanPath)),{...exteriorIdentity,blueprint}):null;
if(warmExterior)validateShopWholeExteriorSeats(world,warmExterior);

assert(exactIdentityPath&&warmExterior&&warmExterior.plan.views.filter(v=>!v.kind).length>=2,'Visual-only exact identity and broad plan mandatory');
const descriptorBytes=await readFile(proofPath);assert.equal(sha(descriptorBytes),proofSha);
const descriptor=JSON.parse(descriptorBytes),authorization=descriptor.authorization;
assert.equal(authorization.pins.contract,source.placementSha256,'Wrong current original contract');
const queueBytes=await readFile(descriptor.queue.path);assert.equal(sha(queueBytes),descriptor.queue.sha256,'Current queue changed');
const queue=JSON.parse(queueBytes);assert.equal(queue.revision,authorization.ownership.revision);assert.equal(queue.registry.commit,authorization.ownership.head);
assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:descriptor.repository,encoding:'utf8'}).trim(),queue.registry.commit,'Current canonical checkout changed');
const ownerSnapshotBytes=await readFile(descriptor.ownerSnapshotPath),ownerArchiveBytes=await readFile(descriptor.ownerArchivePath);
const starting=process.cwd();let qualified;
try{process.chdir(descriptor.repository);qualified=await prepareRetainedShopVisualOnly({authorization,scope,plot,classification,biome:source.biome,occupation:role.occupation,ware:ware.id,placed,pairBytes,nativeBytes,ownerSnapshotBytes,ownerArchiveBytes,readArtifact:k=>readFile(descriptor.artifacts[k]),...(descriptor.visualReservationPath&&{visualReservation:{queueBytes,reservationBytes:await readFile(descriptor.visualReservationPath),cameraSeats:warmExterior.plan.views.map(v=>v.seat)}})});}finally{process.chdir(starting);}
const {rolePins,priorReportSha256,reservedVisualProof}=qualified;
const browserDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
if(preflight){console.log(JSON.stringify({ready:true,visualOnly:true,roleReplay:false,rolePins,scope,plot,manifestSha256,owners:warmExterior.owners.length,views:warmExterior.plan.views.length,browserDependencies:browserDependency.identity}));process.exit(0);}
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

let context,page,player;
const wait = (test, argument, timeout = 300000) => page.waitForFunction(test, argument, { timeout, polling: 100 }).then(handle => handle.jsonValue());

async function launchWarm(){
 context=await chromium.launchPersistentContext(profile,{executablePath,args:process.env.CHROMIUM_ARGS?.split(' '),viewport:{width:932,height:520},isMobile:true,hasTouch:true});
 page=context.pages()[0]??await context.newPage();await armPrestigeQualification(page,origin,scope,[sha(placement),sha(paving)]);
 page.on('pageerror',error=>report.errors.push(error.message));await custody.begin(page,'warm');
}
async function enterWorld(){
 await context.setOffline(true);
 const response=await custody.navigate(page,origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
 assert(response.fromServiceWorker()&&sha(await response.body())===assets['./']);
 await wait(({seed,generator})=>{const game=window.__mythwroughtTest,world=game?.fourBiomeProfile();return world?.seed===seed&&world.generator===generator&&game.ordinarySettlementStatus().saveLease;},scope);
 const qualification=await verifyPrestigeQualification(page,scope,[sha(placement),sha(paving)]);if(qualification)(report.prestigeQualification??=[]).push({phase:'warm',...qualification});
 player=await page.evaluateHandle(trackShopPlayer);
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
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

try {
  // 4. Warm: a customer's visit.
  await launchWarm();
  await custody.navigate(page, origin + '/preboot');
  await page.evaluate(() => navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' }).then(() => undefined));
  await wait(() => navigator.serviceWorker.controller?.state === 'activated');
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected: [sha(placement), sha(paving)],
    name: describeProceduralSettlement({ id: scope.site, classification, biome: source.biome }).name }));
  await enterWorld();
  const warmHeld = await held();
  Object.assign(report, { held: warmHeld.held, storageWarm: warmHeld.storage });
  step('exact sealed store, paved street and saved owners opened by the installed game');
    const prior=await held();
    assert(warmExterior.plan.foregroundProof.viewport.width===1252&&warmExterior.plan.foregroundProof.viewport.height===595&&warmExterior.plan.views.length===2&&warmExterior.plan.views.every(v=>!v.kind));
    await page.setViewportSize({width:1600,height:656});
    await waitColdAuthoritativeHealth(page,{seed:scope.seed,player,requireFull:true});
    const receipt=await captureShopWholeExterior(page,player,warmExterior.plan.foregroundProof,warmExterior.rows,{phase:'A',file:out,writeFile,context,manifestGate,previewRequest:{...exteriorIdentity,placement,paving,pairBytes:pairBytes.toString('utf8'),visualOnly:true,optIn:true,limits:warmExterior.plan.limits}});
    const visual={receipt:{visualUnion:receipt},sha256:sha(await readFile(out('A-source-visual-report.json')))};
    const after=await held();assert.deepEqual(after,prior);const playerWitness=await player.evaluate(p=>p.read());assert.equal(playerWitness.health,100);assert(!playerWitness.incident);
    assert.deepEqual(report.errors,[]);
    const supplement={currentOwnerSha256:authorization.ownership.snapshotSha256,authorizationSha256:proofSha,playerWitness,schema:'mythwrought.retained-shop-visual-supplement.v1',scope,plot,pairSha256:sha(pairBytes),nativeReportSha256:sha(nativeBytes),manifestSha256,priorJobReportSha256:priorReportSha256,visualReportSha256:visual.sha256,initial:prior,after,actualSourceOwners:visual.receipt.visualUnion.owners,roleReplayed:false,saveInvoked:false,tradeInvoked:false,offlineRecoveryVerified:false,candidateOnly:true,admitted:false,...(reservedVisualProof&&{reservedVisualProof})};
    await retireSavedTab(page,origin);await context.close();context=undefined;await custody.closed('warm');server.closeAllConnections();server.close();
    await writeFile(out('visual-supplement.json'),JSON.stringify({...supplement,custody:custody.data},null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify({visualOnly:true,owners:supplement.actualSourceOwners.length,reportSha256:visual.sha256}));

} catch(error) {report.errors.push(String(error.message??error));try{await page?.screenshot({path:out('failure.png')});}catch{}await writeFile(out('report.json'),JSON.stringify(report,null,2));throw error;}finally{await context?.close();server.closeAllConnections();server.close();}
