// Exact Stoneharrow B only. Copy into the isolated stage root. No prior site write or launch.
// MW_PRESTIGE_QUALIFICATION=1 node st1269-B.mjs NATIVE_DIR NEW_OUTPUT MANIFEST_SHA256 [--preflight]
import {assertPrestigeQualificationLaunch,armPrestigeQualification,verifyPrestigeQualification} from './tests/helpers/civ-reviewed-offline-stage.mjs';
import {installPrestigeShell} from './tests/helpers/civ-prestige-install.mjs';
import {checkColdCustody,readDocumentHistory,retireSavedTab} from './tests/helpers/civ-prestige-cold-custody-observed.mjs';
import {ordinaryTheaterBrowserDependency} from './tools/civilization/ordinary-theater-browser-dependency.mjs';
import {resolveOriginalManual14Construction} from './src/civilization/manual14-expanded-world.mjs';
import {saveFingerprint} from './src/persistence.mjs';
import {selectRetreat,trackShopPlayer} from './tools/civilization/shop-survival.mjs';
import {checkCustomer} from './tools/civilization/bakery-duty-watch.mjs';
import {coldLimit,observeWorkday,routeOwners} from './tools/civilization/workday-observer.mjs';
import {walkStockStopBatch} from './tests/helpers/aetherwilds-stock-walk.mjs';
import {visualFrameHandoff} from './tests/helpers/civ-prestige-visual-handoff.mjs';
import {V8_STORAGE_PREFIX} from './src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {deliveryStockForPolicy} from './src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from './src/age-of-discovery/commerce-quote.mjs';
import {redwashTerms} from './src/civilization/redwash-stock-commerce.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { MANUAL_FIVE_PACK_CATALOG } from './src/builder-assets/manual-five-pack.mjs';
import { BLOCK } from './src/voxel.mjs';
import { buildStageCacheManifest } from './scripts/ci/build-stage-cache-manifest.mjs';
import { recoverScopedSettlementFixture } from './tests/helpers/civ-reviewed-offline-stage.mjs';
import {
  readOrdinaryPlacementReceipts,
  readOrdinaryServiceLedger,
} from './tests/helpers/civ-ordinary-service-ledger.mjs';
import { openVillagePlacementStage, consecutiveVillageRoadStages } from './src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from './src/civilization/settlement-identity.mjs';
import { openOrdinaryDesertProduction } from './src/civilization/ordinary-desert-production.mjs';
import { inspectSavedVillageStage } from './tools/civilization/village-plot-replay.mjs';
import { inspectVillageWorkplaces } from './src/civilization/desert-village-workplaces.mjs';
import { originalTownGrainBarns } from './src/civilization/original-grain-barns.mjs';
const [nativeDir, out, seal, mode, ...extra] = process.argv.slice(2),
  sha = (b) =>
    createHash('sha256')
      .update(typeof b === 'string' || Buffer.isBuffer(b) ? b : JSON.stringify(b))
      .digest('hex'),
  j = async (p) => JSON.parse(await readFile(p));

const eq=assert.deepEqual;
assert(nativeDir&&out&&/^[0-9a-f]{64}$/.test(seal)&&(!mode||mode==='--preflight')&&!extra.length);
assertPrestigeQualificationLaunch();
const source={source:'r1:farm-barn:mountain:large:002',version:'1fe5cd1093f5429a9c6569efc7e87517a38190fe494de2319306892fafb43ee8',contract:'da6361dcc3bc0d9acc806c82f237811a9a05604d028596ce904567f11f233339'};
const role=originalTownGrainBarns.find(r=>r.canonicalId===source.source&&r.sourceVersion===source.version);
eq(role,await j(resolve(nativeDir,'role.json')));
eq([role.settlement,role.placementContractSha256,role.turns,role.publicShift],['town',source.contract,0,0]);
const supply=deliveryStockForPolicy(role.stockPolicyRevision),item='artifice:material:threshed-grain';
eq(supply,{canonicalId:source.source,itemId:item,capacity:8});
const unit=(side,stock)=>priceQuote({...redwashTerms,itemId:item,merchantId:source.source,side,revision:1,quantity:1,stock},()=>true).totalUnits;
eq([unit('buy',1),unit('sell',0)],[120,80]);
const head='5069d41257cd6225f89fba2c5820bc7ac64776c8';
const reservation=await readFile(process.env.MW_STONEHARROW_RESERVATION||'/workspace/st1269-root/root-stoneharrow-reservations-1269.json');
assert.equal(sha(reservation),'f000fe27bd4843223c9067e1b9426ffe32f27fb4f79f480cbe6e8d477b44b486');
const auth=JSON.parse(reservation),approved=auth.checks[1].geometry;
eq([auth.head,auth.authorizedRevision],[head,1269]);
const cameraBytes=await readFile(resolve(nativeDir,'camera.json')),observer=JSON.parse(cameraBytes).observer;
assert.equal(sha(cameraBytes),'6d4e5e8c7a397bcf8435059e5418c18a125bd7ba56f83d304595633ce5cbb5e4');
const raw = await readFile(nativeDir + '/pair.json'),
  summary = await j(nativeDir + '/summary.json'),
  pair = JSON.parse(raw),
  { scope, placement, paving } = pair,
  final = openVillagePlacementStage(paving, scope).stage,
  plot = final.plots[0];
assert(summary.ok && sha(raw) === summary.pairSha256 && consecutiveVillageRoadStages(placement, paving, scope));
assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.turns], [source.source, source.version, 0]);

eq(scope,{site:'civ:surface-v1:1775983142:-312:459',seed:1775983142,generator:'mythwrought-world-ascension-v120'});
assert.equal(sha(raw),'b5ce3a6f77371979b745587401177df3bdea7f45225387ecaa9e24c1ca8ce95b');
eq(plot.origin,[-239309,13,352958]);
const expected=[sha(placement),sha(paving)];
eq(expected,[summary.placementSha256,summary.pavingSha256]);
eq([approved.owner,approved.version,approved.seed,approved.site,approved.origin,approved.turns,approved.placementSha256,approved.pavingSha256],
  [source.source,source.version,scope.seed,scope.site,plot.origin,0,...expected]);
eq(final.road.map(r=>[...r.at,r.state.id]),[[-239265,13,352956,71],[-239266,13,352956,71]]);
const nativeBytes=await readFile(resolve(nativeDir,'native.json')),native=JSON.parse(nativeBytes);
assert.equal(sha(nativeBytes),'bab6c3dcb16e01d2b7dffdbbfa34ac64594f164d677862835f7e43dea2daa4d4');
eq([native.seed,native.generator,native.site.id,native.results[0].accepted.origin,native.saveUnchanged],[scope.seed,scope.generator,scope.site,plot.origin,true]);
const manifest = await readFile('nonblock-stage-assets.json'),
  { assets } = JSON.parse(manifest);
assert.equal(sha(manifest), seal);
assert.deepEqual(await buildStageCacheManifest(process.cwd()), JSON.parse(manifest));
const stock = await openOrdinaryDesertProduction({
    assets: new URL('http://localhost/'),
    fetcher: async (p) => new Response(await readFile('assets/civilization/' + new URL(p).pathname.slice(1))),
  }),
  entry = stock.catalog.get(source.source);
assert(
  entry.sourceVersion === source.version &&
    entry.settlements.includes('town') &&
    sha(entry.placement) === source.contract,
);
const bp = await stock.catalog.loadBlueprint(source.source, { settlement: 'town', version: source.version }),
  workers = await inspectSavedVillageStage(paving, (w) => inspectVillageWorkplaces(w, [plot], [role]), {
    allowCompactPack1: true, resolveManual14Source:s=>resolveOriginalManual14Construction(stock.catalog,s),
  });
assert.equal(workers.length, 1);
assert.deepEqual(workers[0].contract, role);
assert.equal(role.occupation, 'barn-worker');
assert.equal(bp.id, source.source);
assert.equal(sha(bp), source.version);
assert.equal(final.plots.length, 1);
assert(final.road.length > 0);
const fixtures = bp.placements
  .filter((p) => p.role === 'furnishing')
  .map(({ asset, at, purpose, label }) => {
    const live = asset.startsWith('live:');
    const variants = MANUAL_FIVE_PACK_CATALOG.filter((r) => r.symbol === asset);
    if (!live) assert.equal(variants.length, 1, 'Ambiguous or unknown fixture ' + asset);
    const expected = live ? BLOCK[asset.slice(5).toUpperCase()] : variants[0].numericId;
    assert(Number.isSafeInteger(expected), asset);
    return { at: at.map((v, i) => v + plot.origin[i]), asset, purpose: purpose ?? label, expected, live };
  });
assert(fixtures.length, 'No furnishing in the original barn');
const point = role.publicCell.map((x, i) => x + plot.origin[i]),
  workerId = scope.site + ':' + role.key + ':barn-worker',
  savedKey = 'mythwrought-civ-' + scope.site + ':' + role.key + '-workday-v1:' + scope.seed,
  placementSha256 = sha(placement),
  pavingSha256 = sha(paving),
  name = describeProceduralSettlement({ id: scope.site, classification: 'town', biome: bp.biome }).name;
const report = {
    scope,
    plot,
    name,
    biome: bp.biome,
    classification: 'town',
    placementSha256,
    pavingSha256,
    sourceContractSha256: source.contract,
    runnerSha256: sha(await readFile(new URL(import.meta.url))),
    node: process.version,
    screenshots: {},
    nativeReportSha256: sha(nativeBytes),
    nativeSummarySha256: sha(await readFile(nativeDir + '/summary.json')),
    source: source.source,
    sourceVersion: source.version,
    pairSha256: sha(raw),
    manifestSha256: seal,
    nativeWorkers: workers,
    role,
    steps: [],
    errors: [],
    candidateOnly: true,
    admitted: false,
  },
  start = performance.now();

const plan=observer.shift,station=plan.course.at(-1),job=role.occupation;
eq([observer.worker,observer.publicCell,observer.ok,observer.serviceProtected,observer.counterClear,observer.counterGrounded,observer.counterDry],[workerId,point,true,true,true,true,true]);
eq(plan.course,role.routeOffset.map(p=>p.map((v,i)=>v+plot.origin[i])));
eq(plan.owners,routeOwners(plan.course,role.appearance));
eq([scope.site+':'+plan.job,plan.counter,plan.course.length],[workerId,point,31]);
assert.equal(fixtures.length,9);
const {chromium,executablePath,identity}=ordinaryTheaterBrowserDependency();
Object.assign(report,{schema:'mythwrought.lane08.stoneharrow-B-1269.v1',head,rootAuthorizationSha256:sha(reservation),
  expected,supply,workerId,job,browser:identity,roleSha256:sha(role),cameraSha256:sha(cameraBytes),
  qualificationEnv:process.env.MW_PRESTIGE_QUALIFICATION,healthChecks:[],boots:[],prestigeQualification:[],
  views:[],trades:[],shiftObservations:[],installed:false,jobReady:false,poolCredit:false,verified:false,exteriorIncluded:false});
if(mode){console.log(JSON.stringify({preflight:true,head,scope,plot,name,expected,workerId,point,station,fixtures:fixtures.length,supply,browser:identity,manifest:seal,runner:report.runnerSha256}));process.exit(0);}
await mkdir(out);
const dir = (n) => resolve(out, n),
  
  note = async (m) => {
    report.steps.push({ phase: m, elapsedMs: Math.round(performance.now() - start) });
    console.log(m);
    await writeFile(dir('progress.json'), JSON.stringify(report, null, 2));
  };
const mime = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.json': 'application/json',
  '.png': 'image/png',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.gz': 'application/gzip',
};
const server = createServer(async (req, res) => {
  try {
    const p = new URL(req.url, 'http://localhost').pathname;
    // Allow the browser request observer to run before this empty landing page commits.
    if (p === '/preboot') await new Promise(resolve => setTimeout(resolve, 650));
    if (p === '/preboot')
      return res.writeHead(200, { 'content-type': 'text/html','cache-control':'no-store' }).end('<title>Exact private grain job</title>');
    const k = '.' + p;
    if (!Object.hasOwn(assets, k)) throw Error('unsealed');
    const body = await readFile(p === '/' ? 'index.html' : k);
    assert.equal(sha(body), assets[k]);
    res
      .writeHead(200, {
        'content-type': mime[extname(p)] ?? (p === '/' ? 'text/html' : 'application/octet-stream'),
        'cache-control': 'no-store',
      })
      .end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok, no) => server.once('error', no).listen(0, '127.0.0.1', ok));
const origin = 'http://127.0.0.1:' + server.address().port,
  stop = () =>
    new Promise((ok) => {
      server.close(ok);
      server.closeAllConnections();
    });

let context,page,profile,custody,player,phase,ledger,stopped=false;
const wait=(fn,arg,timeout=45000)=>page.waitForFunction(fn,arg,{timeout,polling:100}).then(h=>h.jsonValue());
const small={width:320,height:180},large={width:932,height:520},citizenId=workerId;
const persist=(key,bytes)=>writeFile(dir(key+'.json'),bytes,{flag:'wx'});
const capture=async file=>report.screenshots[file]=sha(await page.screenshot({path:dir(file)}));
const aim=target=>page.evaluate(p=>window.__mythwroughtTest.aimAtStagedPoint(...p),target);
const workerNow=()=>page.evaluate(([job,site])=>window.__mythwroughtTest.ordinaryVillageWorkday(job,site),[job,scope.site]);
async function launch(label,fresh){
 assertPrestigeQualificationLaunch();
 if(label==='warm')({profile,custody}=fresh);
 context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,
  args:process.env.CHROMIUM_ARGS?.split(' ')??['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter'],
  viewport:label==='warm'?{width:628,height:354}:small,isMobile:true,hasTouch:true});
 page=context.pages()[0]??await context.newPage();
 page.setDefaultTimeout(60000);
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('crash',()=>report.errors.push('renderer crashed'));
 phase=label;
 assert(await armPrestigeQualification(page,origin,scope,expected));
 await custody.begin(page,label);
 if(label==='cold')await page.addInitScript(key=>{globalThis.initialBarnWorkday=localStorage.getItem(key);},V8_STORAGE_PREFIX+savedKey);
 return page;
}
async function guard(tag){
 await checkCustomer(player,scope.seed,tag);
 const data=await player.evaluate((handle,site)=>{
   const t=window.__mythwroughtTest,p=t.m5ObservedPose(),q=t.prestigeQualificationEcologyStatus(),s=handle.read();
   return {...s,coldHealth:handle.coldHealth(),mob:t.mobStatus(),continuity:globalThis.barnHealthMonitor?.read(),pose:p,online:navigator.onLine,qualified:q.active&&!q.naturalBirthAllowed&&q.site===site,lease:t.ordinarySettlementStatus().saveLease,faults:t.gpuUploadFaults()};
 },scope.site);
 report.healthChecks.push({phase,tag,...data});
 const mob=data.mob;
 assert(data.coldHealth==='ready'&&mob?.enabled===true&&mob.readonly===false&&mob.damaged===false&&mob.gpuSafe===true&&mob.health===100&&Number.isFinite(mob.elapsed)&&mob.elapsed>=0&&mob.elapsed===data.elapsed&&data.continuity?.samples>0&&!data.continuity.fault,JSON.stringify(data));
 assert(!data.incident&&data.health===100&&!data.online&&data.qualified&&data.lease&&data.faults.length===0&&!data.pose.creative&&data.pose.seed===scope.seed,JSON.stringify(data));
}
async function boot(){
 const cold=phase==='cold';await context.setOffline(true);
 const cdp=await context.newCDPSession(page),offline={offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1};
 await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',offline);
 custody.observeNavigation(origin+'/?alpha-preview');const start=performance.now(),until=start+coldLimit;
 const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
 assert(response.fromServiceWorker()&&sha(await response.body())===assets['./']);
 await cdp.send('Network.emulateNetworkConditions',offline);await cdp.send('Network.overrideNetworkState',offline);
 await wait(s=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return !navigator.onLine&&p?.seed===s.seed&&p.generator===s.generator&&t.ordinarySettlementStatus().saveLease;},scope,cold?Math.max(1,until-performance.now()):180000);
 const readyMs=performance.now()-start;
 if(cold){report.coldReadyMs=readyMs;assert(readyMs<coldLimit);}
 report.boots.push({phase,originStopped:cold,offline:true,fromServiceWorker:true,readyMs,htmlSha256:sha(await response.body())});
 const q=await verifyPrestigeQualification(page,scope,expected);assert(q);report.prestigeQualification.push({phase,...q});
 player=await page.evaluateHandle(trackShopPlayer);
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
 report[cold?'initialColdHealth':'initialWarmHealth']=await checkCustomer(player,scope.seed,cold?'before-cold-counter':'before-warm-first-approach');
 // Grain uses live-game.status(). The isolated single-shop health ledger does not own barns.
 await page.evaluate(()=>{
   let samples=0,fault;
   const inspect=()=>{
     const m=window.__mythwroughtTest.mobStatus();samples++;
     if(!(m?.enabled===true&&m.readonly===false&&m.damaged===false&&m.health===100&&m.gpuSafe===true&&Number.isFinite(m.elapsed)&&m.elapsed>=0))
       fault??={at:performance.now(),status:m};
   };
   const tick=()=>{inspect();requestAnimationFrame(tick);};tick();
   globalThis.barnHealthMonitor={read(){inspect();return {samples,fault};}};
 });
 await guard(phase+'-ready');

 await page.evaluate(({job,site,id})=>{
  const t=window.__mythwroughtTest,trace=globalThis.grainWorkerObservations=[];
  function sample(){
   const w=t.ordinaryVillageWorkday(job,site),now=Math.round(performance.now()),last=trace.at(-1);
   if(w?.id===id&&(!last||last.intent!==w.intent||last.completedCycles!==w.completedCycles||now-last.elapsedMs>=1500))
    trace.push({elapsedMs:now,intent:w.intent,completedCycles:w.completedCycles,actor:w.actor?.id,position:w.actor?.position?.slice(),grounded:w.actor?.grounded,restored:w.restored});
   requestAnimationFrame(sample);
  }sample();
 },{job,site:scope.site,id:workerId});
 return until;
}
async function cacheEvidence(){
 const keys=['./','./src/main.mjs','./src/civilization/original-grain-barns.mjs','./src/civilization/barn-stock-commerce.mjs','./src/civilization/stock-settlement-commerce.mjs','./src/age-of-discovery/commerce-settlement.mjs','./src/civilization/prestige-qualification-ecology.mjs','./assets/civilization/ordinary-desert-production/services/'+plot.sourceVersion+'.json.gz'];
 const cache=await page.evaluate(async keys=>{
   const entries={};for(const key of keys){const v=await caches.match(new URL(key,location.origin+'/').href);if(!v?.ok)throw Error('Missing '+key);entries[key]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await v.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');}
   return {entries,controller:navigator.serviceWorker.controller.scriptURL,online:navigator.onLine};
 },keys);
 assert.equal(cache.controller,origin+'/sw-m5.js');assert(!cache.online);
 for(const k of keys)assert.equal(cache.entries[k],assets[k]);
 report[phase+'Cache']=cache;

}
async function owners() {
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  assert.deepEqual(receipt, { placementSha256, pavedStageSha256: pavingSha256, plots: final.plots });
  const x = await page.evaluate(
    async ({ seed, road, fixtures }) => {
      const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs');
      const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const t = window.__mythwroughtTest;
      return {
        banks: readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3: true }),
        road: road.map((at) => t.block(...at)),
        fixtures: fixtures.map((f) => ({
          ...f,
          id: f.live ? t.block(...f.at) : t.manual14Block(...f.at)?.numericId,
        })),
      };
    },
    { seed: scope.seed, road: final.road.map((r) => r.at), fixtures },
  );
  assert.deepEqual(
    x.road,
    final.road.map(() => 71),
  );
  const base = (b) => {
    const v = JSON.parse(b);
    return { ...v, edits: [...v.edits].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]) };
  };
  assert.deepEqual(base(x.banks.base[0]), base(final.staged.base[0]));
  for (const k of Object.keys(final.staged).filter((x) => x !== 'base'))
    assert.deepEqual(x.banks[k], final.staged[k], k);
  for (const r of x.fixtures) assert.equal(r.id, r.expected, 'Fixture mismatch ' + JSON.stringify(r));
  return {
    receipt,
    road: x.road,
    fixtures: x.fixtures,
    banks: {
      base: sha(base(x.banks.base[0])),
      ...Object.fromEntries(
        Object.entries(x.banks)
          .filter(([k]) => k !== 'base')
          .map(([k, v]) => [k, sha(v)]),
      ),
    },
  };
}
async function seat() {
  await page.setViewportSize({ width: 320, height: 180 });
  await page.evaluate((at) => {
    const t=window.__mythwroughtTest;
    t.teleportCave(...at);
    t.aimAt(at[0],at[1]-2,at[2]);
  }, point);
  return wait(([x, y, z]) => {
    const t = window.__mythwroughtTest,
      p = t.m5ObservedPose();
    return (
      t.flightInfo().resident &&
      p.onGround &&
      !p.creative &&
      Math.hypot(p.x - x - 0.5, p.z - z - 0.5) < 0.12 &&
      Math.abs(p.feet - y) < 0.08 &&
      p
    );
  }, point, 90000);
}
const workday = () =>
  page.evaluate(async (key) => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    return mountainV8Storage(localStorage).getItem(key);
  }, savedKey);

const trace=()=>page.evaluate(()=>globalThis.grainWorkerObservations);
const center=([x,y,z])=>[x+.5,y,z+.5];
const watch=opts=>observeWorkday(page,{scope,player,plan,...opts,log:s=>{
 const {phase:state,ms,frame,missing,pending,w,available,health,reason}=s;
 const record={phase,state,ms,frame,missing,pending,intent:w?.intent,cycle:w?.completedCycles,position:w?.actor?.position,actor:w?.actor?.id,available,health,reason};
 report.shiftObservations.push(record);console.log('shift',JSON.stringify(record));
}});
async function walk(stops){
 const targets=stops.map(center);
 await checkCustomer(player,scope.seed,'before-retreat',undefined,targets);
 const result=await walkStockStopBatch(page,targets,0,16000,false,player);
 assert(!result.blocked&&result.completed.length===targets.length,JSON.stringify(result.blocked));
 await guard('grounded-visitor-walk');return result;
}
async function sampleActor(){
 return page.evaluate(({site,job})=>{
  const t=window.__mythwroughtTest,worker=t.ordinaryVillageWorkday(job,site);
  const {tracked,visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames}=t.mobAcceptanceSnapshot(worker?.actor?.id);
  const {resident,bodyClear,active}=t.flightInfo(),pose=t.m5ObservedPose();
  return {pose,resident,bodyClear,active,offline:!navigator.onLine,worker,
    mob:{tracked:tracked&&{id:tracked.id,species:tracked.species.id,position:tracked.position,grounded:tracked.grounded},
     visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames},frame:t.civVisualWitnessFrame(),atMs:Date.now()};
 },{site:scope.site,job});
}
async function portrait(file,wide){
 const p=await workerNow(),[x,y,z]=p.actor.position,target=[x,y+(wide?.96:1.20),z];
 await aim(target);
 const prior=await page.evaluate(()=>{const t=window.__mythwroughtTest;t.startCivVisualWitness();return Number(document.querySelector('#scene').dataset.renderedFrames);});
 try{
  await wait(prior=>window.__mythwroughtTest.civVisualWitnessFrame()?.frame>prior+9,prior,25000);
  const before=await sampleActor(),pin=await capture(file),after=await sampleActor();
  const around=[{at:point},{at:plan.course.at(-1).map(Math.floor)}];
  const handoff=visualFrameHandoff(around,before.frame,{target,priorFrame:prior});
  const good=s=>s.worker?.id===citizenId&&s.worker.restored===(phase==='cold')&&s.worker.actor?.grounded&&s.worker.actor.id===s.mob.tracked?.id&&s.mob.tracked.species===citizenId&&s.mob.tracked.grounded&&s.mob.visible&&s.mob.drawn>0&&s.mob.drawCalls>0&&!s.mob.glError&&!s.mob.contextLost&&s.pose.onGround&&!s.pose.creative&&s.resident&&s.bodyClear&&!s.active&&s.offline;
  const tracked=!!(good(before)&&good(after)&&before.worker.actor.id===after.worker.actor.id&&handoff.ready);
  report.views.push({file,sha256:pin,phase,wide,prior,target,around,before,after,handoff,tracked});
  await guard('image-'+file);console.log('image',file,tracked,handoff.reason,JSON.stringify(after.worker?.actor?.position));
  return tracked;
 }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
}

async function workerImage(file,wide=false){
 await page.setViewportSize(large);
 const tracked=await portrait(file,wide);
 if(!tracked)console.log('frame requires review',file);
 return tracked;
}

const panel=()=>page.locator('dialog.stock-commerce-dialog[open]');
const readLedger=()=>readOrdinaryServiceLedger(page,scope);
const project=bytes=>{
 const doc=JSON.parse(bytes),state=JSON.parse(doc.state);
 const own=(key)=>doc.receipts.filter(r=>r.request.source==='civ:commerce:'+key).map(r=>({receipt:r,actual:JSON.parse(r.outcome)})).filter(t=>t.actual.merchantId===source.source);
 const primary=state.merchantOffer?.terms?.merchantId===source.source;
 const other=state.additionalMerchants?.find(m=>m.binding.terms.merchantId===source.source);
 return {actions:own('action'),restocks:own('restock'),inventory:state.inventory,
  terms:primary?state.merchantOffer.terms:other?.binding.terms,account:primary?state.merchantAccount:other?.account};
};
function verifyWorkday(bytes,cycle){
 const saved=JSON.parse(bytes),cursor=JSON.parse(saved.payload);
 eq(saveFingerprint(saved.payload),saved.checksum);
 eq([cursor.id,cursor.placement,cursor.movement.completedCycles],[workerId,placementSha256,cycle]);
 return cursor;
}
async function verifyCustomer(label,cycle){
 await checkCustomer(player,scope.seed,label,point);
 const w=await workerNow();
 eq([w.id,w.registrationRevision,w.placementRevision,w.intent,w.completedCycles,w.actor.grounded,w.actor.id],
   [workerId,1,1,role.intents.rest[role.publicShift],cycle,true,report.barnWorkday.actor.id]);
 assert(Math.hypot(...station.map((x,i)=>x-w.actor.position[i]))<.19);
 return w;
}
async function openTrade(cycle){
 await verifyCustomer('before-offer-'+cycle,cycle);
 await page.getByRole('button',{name:'Trade',exact:true}).tap({timeout:35000});
 await panel().waitFor();assert((await panel().getAttribute('aria-label')).includes(role.building));
 for(const until=Date.now()+60000;Date.now()<until;await page.waitForTimeout(200)){
  ledger=await readLedger();
  const {terms,account,restocks}=project(ledger),restock=restocks.at(-1)?.actual;
  if(restock?.cycle!==cycle)continue;
  eq(restock,{kind:'adventure-merchant-restock',merchantId:source.source,itemId:item,cycle,quantity:1});
  eq([terms.stockPolicyRevision,terms.placementVersion,terms.itemId,terms.stockCapacity,terms.stock],[role.stockPolicyRevision,source.version,item,8,0]);
  eq([account.lastSupplyCycle,account.stock,restocks.length],[cycle,1,cycle]);
  await guard('supply-'+cycle);
  return restock;
 }
 assert.fail('No verified delivery for cycle '+cycle);
}
async function closeTrade(){
 await panel().getByRole('button',{name:'Close',exact:true}).tap();
 await panel().waitFor({state:'hidden'});
}
async function trade(side,units,wallet,funds,stock,quantity){
 const i=report.trades.length+1;
 const row=panel().locator('article').filter({hasText:new RegExp('^'+side+' Threshed Grain','i')});
 await row.getByRole('button',{name:'Review offer',exact:true}).waitFor();
 assert.equal(await row.count(),1);
 await row.getByRole('button',{name:'Review offer',exact:true}).tap();
 await panel().getByText(units+' coins — confirm to trade.',{exact:true}).waitFor({timeout:20000});
 const quote=await panel().innerText();
 await capture(i===1?'quote.png':'quote-'+i+'.png');
 await verifyCustomer('review-'+i,1);await guard('review-'+i);
 await panel().getByRole('button',{name:'Confirm trade',exact:true}).tap();
 await panel().getByText('Trade confirmed.',{exact:true}).waitFor({timeout:20000});
 ledger=await readLedger();
 const {account,inventory,actions,restocks}=project(ledger);
 assert.equal(actions.length,i);
 const {actual,receipt}=actions.at(-1);
 eq([actual.merchantId,actual.itemId,actual.side,actual.quantity,actual.totalUnits],[source.source,item,side,1,units]);
 eq([account.stock,account.wallet,account.funds,account.lastSupplyCycle,inventory.stock[item]??0],[stock,wallet,funds,1,quantity]);
 const worker=await verifyCustomer('paid-'+i,1);
 report.trades.push({side,units,quote,actual,account,stock:inventory.stock,worker,ledgerSha256:sha(ledger),receiptRevision:receipt.revision});
 if(i===1)report.grain={restock:restocks[0].actual,account,purchase:receipt,quote,actual,inventory};
 await guard('paid-'+i);
 if(i===1||i===3)await capture(i===1?'confirmed.png':'paid.png');
 await note('Paid '+side+' '+units+', shelf '+stock+', inventory '+quantity);
}
try{
  await installPrestigeShell({origin,server,assets,report,launch});
  assert.deepEqual(await page.evaluate(async()=>[localStorage.length,(await indexedDB.databases()).length]),[0,0]);
  assert.ok(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected,name}));
  await page.evaluate(async()=>{
    const {RENDER_PREF}=await import('/src/render-budget.mjs');
    const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    mountainV8Storage(localStorage).setItem(RENDER_PREF,'economy');
  });
  await boot();
  report.preset=await page.locator('#renderPreset').inputValue();
  assert.equal(report.preset,'economy');

  await cacheEvidence();
  report.warmOwners=await owners();
  const initial=project(await readLedger());eq([initial.actions.length,initial.restocks.length],[0,0]);
  await note('Sealed offline shell, current worker, signed source, both pavers and original fixtures');
  report.barnStance=await seat();await guard('first-counter');
  await wait(({site,id})=>window.__mythwroughtTest.ordinaryVillageWorkday('barn-worker',site)?.id===id,{site:scope.site,id:workerId},60000);
  const first=await watch({cycles:1});
  report.barnWorkday=first.w;
  eq([first.w.id,first.w.completedCycles,first.w.restored],[workerId,1,false]);
  report.warmTrace=await trace();
  await workerImage('counter.png');
  await note('First real shift completed at the grounded public grain counter');
  await openTrade(1);
  await trade('buy',120,880,1120,0,1);
  await trade('sell',80,960,1040,1,0);
  await trade('buy',120,840,1160,0,1);
  await closeTrade();
  const paid=await workday();verifyWorkday(paid,1);
  eq(await readLedger(),ledger);
  await persist('prior-ledger',ledger);await persist('prior-workday',paid);
  report.paidPrefix={priorCycle:1,ledgerSha256:sha(ledger),workdaySha256:sha(paid)};
  await page.setViewportSize(small);
  await page.evaluate(()=>window.__mythwroughtTest.setOrientation(0,-Math.PI/2+.02));
  const {plan:retreat,risk}=selectRetreat(plan,await page.evaluate(()=>window.__mythwroughtTest.mobRoster()));
  assert(retreat,JSON.stringify(risk));report.shiftPlan=retreat;
  const movement=report.restockMovement={};
  movement.off=await watch({plan:retreat,before:report.trades.at(-1).worker,move:async(kind,stops)=>{movement[kind]=await walk(stops);}});
  eq([movement.off.w.id,movement.off.w.completedCycles,movement.off.available],[workerId,2,false]);
  eq(await readLedger(),ledger);verifyWorkday(await workday(),2);
  movement.back=await walk([retreat.aside[0],point]);
  const second=await watch({cycles:2});
  eq([second.w.id,second.w.actor.id,second.w.completedCycles],[workerId,first.w.actor.id,2]);
  movement.returned=second;
  await workerImage('refilled-counter.png',true);
  const refill=await openTrade(2),finalState=project(ledger);
  eq([finalState.actions.length,finalState.account.wallet,finalState.account.funds,finalState.account.stock,finalState.inventory.stock[item]],[3,840,1160,1,1]);
  report.refills=[{...refill,priorCycle:1,stock:finalState.account.stock,worker:second.w,ledgerSha256:sha(ledger)}];
  report.restock=finalState.restocks.map(r=>r.actual);report.account=finalState.account;
  await capture('refill.png');await closeTrade();await guard('before-save');
  report.warmTrace=await trace();
  await note('Second observed workday replenished one Threshed Grain, leaving one in inventory and one on the shelf');
  await page.locator('#menu').tap();
  if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  report.saved=await wait(()=>document.querySelector('#status')?.textContent==='World edits verified and saved'&&document.querySelector('#status').textContent,null,60000);
  report.settingsSave=report.saved;
  await capture('settings-save.png');
  const warm=await workday();verifyWorkday(warm,2);
  eq(await readLedger(),ledger);eq(await owners(),report.warmOwners);
  report.workdaySha256=sha(warm);report.paidLedgerSha256=sha(ledger);
  await persist('ledger',ledger);await persist('workday',warm);
  await guard('settings-saved');
  await note('Normal Settings Save verified. Retiring warm game and stopping origin');
  await retireSavedTab(page,origin);await context.close();context=null;
  await custody.closed('warm');
  await stop();stopped=true;
  report.originClosed=await fetch(origin,{signal:AbortSignal.timeout(4000)}).then(()=>'still open',e=>e.cause?.code);
  assert.equal(report.originClosed,'ECONNREFUSED');
  await launch('cold');
  const coldUntil=await boot();
  const restored=await page.evaluate(()=>globalThis.initialBarnWorkday);
  eq(restored,warm);verifyWorkday(restored,2);
  const coldLedger=await readLedger();eq(coldLedger,ledger);
  await persist('cold-workday',restored);await persist('cold-ledger',coldLedger);
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,y,z),point);
  const again=await watch({cycles:2,cold:true,coldUntil});
  const recovered=again.w;
  eq([recovered.id,recovered.restored,recovered.completedCycles,recovered.actor.grounded],[workerId,true,2,true]);
  report.coldStance=again.p;
  await cacheEvidence();const coldOwners=await owners();eq(coldOwners,report.warmOwners);
  eq(await readLedger(),ledger);
  await workerImage('cold-counter.png');
  await workerImage('cold-worker.png',true);
  report.coldTrace=await trace();await guard('cold-worker');
  const {glError,contextLost}=await page.evaluate(()=>window.__mythwroughtTest.mobAcceptanceSnapshot());
  eq([glError,contextLost],[0,false]);
  eq(await readLedger(),ledger);
  report.cold={originState:report.originClosed,worker:recovered,owners:coldOwners,exactLedger:true,exactInitialWorkday:true,
   workdaySha256:sha(restored),ledgerSha256:sha(coldLedger),sameWorker:recovered.id===workerId,exactOwners:true,offline:true,glError,contextLost,
   finalHealth:report.healthChecks.at(-1)};
  await note('Offline cold process restored exact signed banks, paid ledger, workday and visiting worker');
  await retireSavedTab(page,origin);await context.close();context=null;
  await custody.closed('cold');
  const audit={sessions:custody.data.launches[1].sessions,launcherSha256:custody.data.launcherSha256,documentHistory:await readDocumentHistory(profile,custody.data)};
  checkColdCustody(custody.data,audit);await persist('visit-audit',JSON.stringify(audit,null,2)+'\n');
  eq(report.errors,[]);
  report.installed=report.installedFunctional=true;
  report.actorFramesTracked=['warm','cold'].every(label=>report.views.some(s=>s.phase===label&&s.tracked));
  report.verified=report.actorFramesTracked;
  report.requiresIndependentReview=true;
  await note('Fresh profile custody closed. Exterior and visual approval remain separate');
} catch (e) {
  report.detail=e.diagnostic??e.coldHealthRefusal; report.failure = e.stack ?? e.message;
  try {
    await page.screenshot({ path: dir('failure.png'), timeout: 4000 }).catch(() => {});
    report.failureState = await page.evaluate(
      (site) => ({
        worker: window.__mythwroughtTest?.ordinaryVillageWorkday('barn-worker', site),
        warmTrace: window.grainWorkerObservations,
        acceptance: window.__mythwroughtTest?.ordinaryVillageAcceptance(site),
        pose: window.__mythwroughtTest?.m5ObservedPose(),
        status: document.querySelector('#status')?.textContent,
        dialogs: [...document.querySelectorAll('dialog.stock-commerce-dialog')].map((d) => ({
          open: d.open,
          text: d.textContent,
        })),
      }),
      scope.site,
    );
  } catch {}
  console.error(report.failure);
} finally {
  if (context) {
    await context.close().catch(() => {});
  }
  if (!stopped) await stop().catch(() => {});
  report.custody = custody?.data;
  report.wallSeconds = (performance.now() - start) / 1000;
  await writeFile(dir('report.json'), JSON.stringify(report, null, 2));
  if (!report.verified) process.exitCode = 1;
}

