import {visualFrameHandoff} from './tests/helpers/civ-prestige-visual-handoff.mjs';
import { inventoryWorktableOverrides } from './src/civilization/reviewed-hearth-overlay.mjs';
// Run from the isolated candidate root with nativeDir, fresh output path and SHA-256 of nonblock-stage-assets.json.
// Lane 08. Observe only a non-trading inventory inspection shift in a fresh installed profile.
// Never assigns credit. Run the external evidence verifier independently.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
import { MANUAL_FIVE_PACK_CATALOG } from './src/builder-assets/manual-five-pack.mjs';
import { BLOCK } from './src/voxel.mjs';
import { buildStageCacheManifest } from './scripts/ci/build-stage-cache-manifest.mjs';
import { installedBrowserDependency } from './tools/civilization/ordinary-theater-browser-dependency.mjs';
const {chromium,executablePath,identity} = installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { recoverScopedSettlementFixture } from './tests/helpers/civ-reviewed-offline-stage.mjs';
import { startColdCustody, retireSavedTab, checkColdCustody, readSessions, readDocumentHistory } from './tests/helpers/civ-prestige-cold-custody.mjs';
import {
  readOrdinaryPlacementReceipts,
  readOrdinaryServiceLedger,
} from './tests/helpers/civ-ordinary-service-ledger.mjs';
import { openVillagePlacementStage, consecutiveVillageRoadStages } from './src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from './src/civilization/settlement-identity.mjs';
import { openOrdinaryDesertProduction } from './src/civilization/ordinary-desert-production.mjs';
import { inspectSavedVillageStage } from './tools/civilization/village-plot-replay.mjs';
import { inspectVillageWorkplaces } from './src/civilization/desert-village-workplaces.mjs';
import { originalInventoryInspections } from './src/civilization/original-inventory-inspection.mjs';
import { saveFingerprint } from './src/persistence.mjs';
import { routePosition } from './src/civilization/workplace-citizen.mjs';
const [nativeDir, out, seal] = process.argv.slice(2),
  sha = (b) =>
    createHash('sha256')
      .update(typeof b === 'string' || Buffer.isBuffer(b) ? b : JSON.stringify(b))
      .digest('hex'),
  j = async (p) => JSON.parse(await readFile(p));
assert(nativeDir && out && seal);
const source = await j(resolve(nativeDir, 'role-source.json')),
  role = originalInventoryInspections.find((r) => r.canonicalId === source.source && r.sourceVersion === source.version);
assert.deepEqual(role, source.role);
const raw = await readFile(nativeDir + '/pair.json'),
  summary = await j(nativeDir + '/summary.json'),
  pair = JSON.parse(raw),
  { scope, placement, paving } = pair,
  final = openVillagePlacementStage(paving, scope).stage,
  plot = final.plots[0];
assert(summary.ok && sha(raw) === summary.pairSha256 && consecutiveVillageRoadStages(placement, paving, scope));
assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.turns], [source.source, source.version, 0]);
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
    allowCompactPack1: true,
  });
assert.equal(workers.length, 1);
assert.deepEqual(workers[0].contract, role);
assert.equal(role.occupation, 'inventory-clerk');
assert.equal(role.appearance, 'aw:seed-trader');
assert.equal(role.settlement, 'town');
assert.equal(role.publicShift, 0);
assert.equal(role.stockPolicyRevision, undefined);
assert.equal(role.placementContractSha256,source.contract);
assert.deepEqual(role.routeOffset.map(p=>p.map((v,i)=>v+plot.origin[i])),workers[0].route);
assert.deepEqual(role.publicCell.map((v,i)=>v+plot.origin[i]),workers[0].publicCell);
assert.equal(bp.id, source.source);
assert.equal(sha(bp), source.version);
assert.equal(final.plots.length, 1);
assert(final.road.length > 0);
const overrides=inventoryWorktableOverrides(bp,source.version);
const mounted=structuredClone(bp.placements);
for(const [i,patch] of overrides) Object.assign(mounted[i],patch);
assert.equal(sha(bp),source.version);
const expectedRecord=cycle=>({kind:role.recordKind,inspected:role.fixtures[role.inspectionStations[0].fixture].at,
  recorded:role.fixtures[role.inspectionStations[1].fixture].at,cycle});
const actionLabel='Acknowledge '+role.recordKind+' record';
const fixtures = mounted
  .filter((p) => p.role === 'furnishing')
  .map(({ asset, at, purpose, label }) => {
    const live = asset.startsWith('live:');
    const variants = MANUAL_FIVE_PACK_CATALOG.filter((r) => r.symbol === asset);
    if (!live) assert.equal(variants.length, 1, 'Ambiguous or unknown fixture ' + asset);
    const expected = live ? BLOCK[asset.slice(5).toUpperCase()] : variants[0].numericId;
    assert(Number.isSafeInteger(expected), asset);
    return { at: at.map((v, i) => v + plot.origin[i]), asset, purpose: purpose ?? label, expected, live };
  });
assert(fixtures.length, 'No furnishing in the original source');
assert.equal(fixtures.length,role.fixtures.length);
for(const f of fixtures){
  const match = role.fixtures.find(t => t.at.every((v,i)=>v+plot.origin[i]===f.at[i]));
  assert(match);
  assert.equal(match.block ?? match.numericId,f.expected);
  if(!f.live) {
    assert.equal(match.asset,f.asset);
    f.orientation=match.orientation;
  }
}
const route=workers[0].route;
const station=route.at(-1);
const adjacentStations=[172].map(n=>{
  const hits=[];
  for(const f of fixtures.filter(f=>f.expected===n)){
    route.forEach((p,i)=>{
      const cell=p.map(Math.floor);
      if(cell[1]===f.at[1]&&Math.abs(cell[0]-f.at[0])+Math.abs(cell[2]-f.at[2])===1)hits.push({at:f.at,index:i});
    });
  }
  assert(hits.length,'No adjacent station for '+n);
  return {numericId:n,hits};
});
assert.equal(role.publicService,'inventory-inspection');
assert.deepEqual(new Set(role.inspectionStations.map(({fixture})=>role.fixtures[fixture].numericId)),new Set([172]));
for(const stop of role.inspectionStations){
  const original=role.fixtures[stop.fixture];
  const at=original.at.map((v,i)=>v+plot.origin[i]);
  assert(adjacentStations.find(x=>x.numericId===original.numericId).hits.some(h=>
    h.index===stop.waypoint&&h.at.join()===at.join()));
  const deco=fixtures.find(f=>f.at.join()===at.join());
  assert.equal(deco.purpose,stop.label);
}
const point = role.publicCell.map((x, i) => x + plot.origin[i]),
  workerId = scope.site + ':' + role.key + ':inventory-clerk',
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
    sourceContractSha256: source.contract, overrides,
    runnerSha256: sha(await readFile(new URL(import.meta.url))),
    browserDependency:identity,
    node: process.version,
    screenshots: {},
    nativeReportSha256: sha(await readFile(nativeDir + '/native-report.json')),
    nativeSummarySha256: sha(await readFile(nativeDir + '/summary.json')),
    source: source.source,
    sourceVersion: source.version,
    pairSha256: sha(raw),
    manifestSha256: seal,
    nativeWorkers: workers,
    adjacentStations,
    role,
    steps: [],
    errors: [],
    candidateOnly: true,
    jobReady: false,
    poolCredit: false,
    pendingIndependentReview: true,
    installed: false,
    admitted: false,
  },
  start = performance.now();
await mkdir(out);
const dir = (n) => resolve(out, n),
  profile = dir('profile'),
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
      return res.writeHead(200, { 'content-type': 'text/html' }).end('<title>Inventory inspection preboot</title>');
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
const custody = await startColdCustody(profile, origin);
let context,
  page,
  stopped = false,
  ledger;
const wait = (fn, arg, timeout = 45000) =>
  page.waitForFunction(fn, arg, { timeout, polling: 100 }).then((h) => h.jsonValue());
async function launch(label) {
  context = await chromium.launchPersistentContext(profile, {
    executablePath,
    headless: true,
    viewport: { width: 628, height: 354 },
    isMobile: true,
    hasTouch: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-crash-reporter'],
  });
  page = context.pages()[0] ?? (await context.newPage());
  report.browserVersion = context.browser()?.version();
  page.setDefaultTimeout(90000);
  page.on('crash', () => report.errors.push('Renderer crashed'));
  page.on('pageerror', (e) => {console.error(e.message);report.errors.push(e.message);});
  await custody.begin(page, label);
  if (label === 'cold')
    await page.addInitScript(
      (key) => (globalThis.initialInspectionWorkday = localStorage.getItem(key)),
      'mythwrought-mountain-v8-isolated-v1:' + savedKey,
    );
}
async function boot() {
  await context.setOffline(true);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  const disconnected = {offline:true, latency:0, downloadThroughput:-1, uploadThroughput:-1};
  await cdp.send('Network.emulateNetworkConditions', disconnected);
  const rsp = await custody.navigate(page, origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert(rsp?.fromServiceWorker());
  assert.equal(sha(await rsp.body()), assets['./']);
  // A new main frame can get a fresh network status on service-worker navigation.
  await cdp.send('Network.emulateNetworkConditions', disconnected);
  await cdp.send('Network.overrideNetworkState', disconnected);
  const offline = await wait(() => !navigator.onLine, null, 135000);
  assert.equal(offline,true);
  (report.boots ??= []).push({fromServiceWorker:rsp.fromServiceWorker(), offline:true, originStopped:stopped, htmlSha256:sha(await rsp.body())});
  await wait(
    (s) => {
      const t = window.__mythwroughtTest,
        p = t?.fourBiomeProfile();
      return p?.seed === s.seed && p.generator === s.generator && t.ordinarySettlementStatus().saveLease;
    },
    scope,
    170000,
  );
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
async function owners() {
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  assert.deepEqual(receipt, { placementSha256, pavedStageSha256: pavingSha256, plots: final.plots });
  const x = await page.evaluate(
    async ({ seed, road, fixtures, options }) => {
      const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs');
      const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const t = window.__mythwroughtTest;
      const banks = readVillagePlacementSave(mountainV8Storage(localStorage), seed, options);
      const pack2 = JSON.parse(banks.pack2[0]).cells;
      return {
        banks,
        road: road.map((at) => t.block(...at)),
        fixtures: fixtures.map((f) => ({
          ...f,
          id: f.live || f.asset.startsWith('pack2:') ? t.block(...f.at) : t.manual14Block(...f.at)?.numericId,
          ...(f.asset.startsWith('pack2:') ? {facing:pack2.find(c=>c.slice(0,3).join()===f.at.join() && c[3]===f.expected)?.[4].rotation} : !f.live ? {facing:t.manual14Block(...f.at)?.orientation} : {}),
        })),
      };
    },
    { seed: scope.seed, road: final.road.map((r) => r.at), fixtures,
      options: {includePack3: Object.hasOwn(final.staged,'pack3'),
        includeConstructionFence: Object.hasOwn(final.staged,'constructionFence')} },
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
  for (const r of x.fixtures) {
    assert.equal(r.id, r.expected, 'Fixture mismatch ' + JSON.stringify(r));
    if (!r.live) assert.equal(r.facing,r.orientation);
  }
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
// Only the grounded visitor uses the stock camera. The game controls the clerk.
assert.equal(report.source,'r1:greenhouse:desert:small:004');
assert.equal(report.sourceVersion,'bab1adf0685a91fc6bcbd509b0ad80bc95bf28ea1732d07893c5371f0802f632');
assert.equal(report.pairSha256,'f3a9a358769ef043b8191f1dbfdc9eba6aeaf91435753f24ecda3dedcf12646f');
assert.deepEqual([plot.origin,plot.turns],[[192355,10,-149455],0]);
assert.deepEqual(overrides,[]);
assert.equal(mounted.length,17047);
report.development='0d877b0578aabd1c469ed6a2ca013a1f2f1ad944';
report.rootReservationSha256='31acc859a44300b91e111086ace1a46780d038d9285d02a7e5a9ab292bab1507';
report.rendererSha256=sha(await readFile('src/terrain-mesh-composition.mjs'));
assert.equal(report.rendererSha256,'5554e76ca735e0a74a0f8567710bcd95ad19731525cb14049e9e447927f018e2');
const clear=new Set(bp.walkable.map(String)),aisle=[192429,11,-149435];
const local=cell=>cell.map((n,i)=>n-plot.origin[i]);
const floorOK=cell=>clear.has(local(cell).join())&&!route.some(p=>p.map(Math.floor).join()===cell.join());
assert(floorOK(aisle));
assert(route.every(p=>[0,2].every(i=>Math.abs(Math.floor(p[i]/16)-Math.floor(aisle[i]/16))<=1)));
report.clerkViews=[];report.cameraAttempts=[];
async function cameraSnapshot(){
 return page.evaluate(site=>{
   const t=window.__mythwroughtTest,worker=t.ordinaryVillageWorkday('inventory-clerk',site);
   const {tracked,visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames}=t.mobAcceptanceSnapshot(worker?.actor?.id);
   const {resident,bodyClear,active}=t.flightInfo(),pose=t.m5ObservedPose();
   const ground=t.block(Math.floor(pose.x),Math.floor(pose.feet)-1,Math.floor(pose.z));
   return {pose,ground,resident,bodyClear,active,offline:!navigator.onLine,worker,duty:t.ordinaryInventoryInspection(site),
     mob:{tracked:tracked&&{id:tracked.id,species:tracked.species.id,position:tracked.position,state:tracked.state,visual:tracked.visual,grounded:tracked.grounded},
      visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames},frame:t.civVisualWitnessFrame(),atMs:Date.now()};
 },scope.site);
}
const readClerk=()=>page.evaluate(site=>window.__mythwroughtTest.ordinaryVillageWorkday('inventory-clerk',site),scope.site);
async function clerkPhoto(label,cell){
 assert(floorOK(cell),'nonwalkable camera '+cell);
 const priorFrame=await page.evaluate(at=>{
   const t=window.__mythwroughtTest;
   t.startCivVisualWitness();
   const prior=Number(document.querySelector('#scene').dataset.renderedFrames);
   t.teleportCave(...at);return prior;
 },cell);
 const attempt={label,cell,priorFrame};report.cameraAttempts.push(attempt);
 try {
  const status=await wait(([site,x,y,z,prior])=>{
    const t=window.__mythwroughtTest,p=t.m5ObservedPose(),f=t.flightInfo(),w=t.ordinaryVillageWorkday('inventory-clerk',site);
    if(Math.hypot(p.x-x-.5,p.z-z-.5)>1)return {returned:true};
    if(w?.actor?.grounded){
      const [a,b,c]=w.actor.position;t.aimAt(a-.5,b+.48,c-.5);
    }
    const frame=t.civVisualWitnessFrame();
    return f.resident&&f.bodyClear&&p.onGround&&!p.creative&&Math.abs(p.feet-y)<.06&&w?.actor?.grounded&&frame?.frame>prior+9&&
      frame.graphics?.shaderReady&&!frame.graphics?.lost&&{id:w.actor.id};
  },[scope.site,...cell,priorFrame],48000);
  if(status.returned){attempt.returned=true;return false}
  const target=await page.evaluate(async site=>{
    const t=window.__mythwroughtTest;
    const [x,y,z]=t.ordinaryVillageWorkday('inventory-clerk',site).actor.position;
    t.aimAt(x-.5,y+.48,z-.5);
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    return [x,y+.98,z];
  },scope.site);
  const before=await cameraSnapshot(),file=label+'.png',snapTime=Date.now();
  const bytes=await page.screenshot({path:dir(file),timeout:25000});
  const after=await cameraSnapshot();
  const rows=[{at:cell.map((n,i)=>i===1?n-1:n)},{at:[Math.floor(target[0]),10,Math.floor(target[2])]}];
  const handoff=visualFrameHandoff(rows,before.frame,{target,priorFrame});
  const usable=s=>s.offline&&s.ground===role.floor&&s.pose.onGround&&!s.pose.creative&&s.resident&&s.bodyClear&&!s.active&&
   s.worker?.id===workerId&&s.worker.restored===stopped&&s.worker.actor?.grounded&&s.mob.tracked?.id===s.worker.actor.id&&
   s.mob.tracked?.species===workerId&&s.mob.visible&&s.mob.drawn>0&&s.mob.drawCalls>0&&!s.mob.contextLost&&!s.mob.glError;
  attempt.ok=!!(usable(before)&&usable(after)&&handoff.ready&&before.worker.actor.id===after.worker.actor.id);
  const view={file,sha256:sha(bytes),cell,localCell:local(cell),priorFrame,target,contextRows:rows,snapTime,before,after,handoff,originStopped:stopped,tracked:attempt.ok};
  report.screenshots[file]=view.sha256;report.clerkViews.push(view);
  await note('visitor camera '+label+' '+JSON.stringify([cell,attempt.ok,handoff.reason,before.worker?.actor?.position]));
  return attempt.ok;
 }catch(e){attempt.failure=String(e.message).slice(0,280);console.log('camera retry',attempt.failure);return false}
 finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
}
async function portraitSeries(cold){
 await page.setViewportSize({width:940,height:528});
 const views=cold?[[192412,11,-149444],[192412,11,-149442],[192418,11,-149444],[192411,11,-149443]]:
 [[192439,11,-149436],[192437,11,-149430],[192434,11,-149436],[192432,11,-149430]];
 let good=0;
 for(const [i,initial] of views.entries()){
   let cell=initial;
   if(i){
    const live=(await readClerk())?.actor?.position;
    if(live){
     const [x,,z]=live.map(Math.floor),moves=cold?[[3,-2],[-3,-1],[-2,-3],[2,-3]]:[[-2,3],[-1,-3],[-3,2]];
     if(Math.hypot(initial[0]-x,initial[2]-z)>4.7||i>1){
      const alt=moves.map(([a,b])=>[x+a,11,z+b]).find(q=>floorOK(q)&&!report.cameraAttempts.some(e=>String(e.cell)===String(q)));
      if(alt)cell=alt;
     }
    }
   }
   if(await clerkPhoto((cold?'cold-clerk-':'warm-clerk-')+(i+1),cell))good++;
   if(good>=2)break;
 }
 assert(good,'No authenticated grounded camera');
}

async function seat(cell=point) {
  await page.setViewportSize({ width: 320, height: 180 });
  await page.evaluate((at) => {
    const t=window.__mythwroughtTest;
    t.teleportCave(...at);
    t.aimAt(at[0],at[1]-2,at[2]);
  }, cell);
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
  }, cell, 90000);
}
const workday = () =>
  page.evaluate(async (key) => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    return mountainV8Storage(localStorage).getItem(key);
  }, savedKey);
async function worker() {
  return wait(
    ({ site, id, intent, stops, point, aisle }) => {
      const t = window.__mythwroughtTest,
        w = t?.ordinaryVillageWorkday('inventory-clerk', site);
      // A normal encounter can send the observer back to spawn. Only repeat
      // the original visitor arrival. Never touch the worker or its clock.
      const pose=t.m5ObservedPose(), status=document.querySelector('#status')?.textContent;
      if(pose.x===.5 && pose.z===.5 && pose.onGround && !pose.creative &&
          status?.includes('returned safely to spawn') && (!window.lastArrival||performance.now()-window.lastArrival>5000)){
        window.lastArrival=performance.now();
        const target=window.sunJoined?point:aisle;
        (window.visitorReturns??=[]).push({pose,status,point:target,time:performance.now()});
        t.teleportCave(...target);
        t.aimAt(target[0],target[1]-2,target[2]);
      }
      if(!window.sunJoined&&w?.id===id&&w.completedCycles>=1&&w.actor?.grounded&&
          Math.hypot(...w.actor.position.map((x,i)=>x-stops.at(-1).point[i]))<8) {
        window.sunJoined={pose,point,time:performance.now(),worker:w};
        t.teleportCave(...point);
        t.aimAt(point[0],point[1]-2,point[2]);
      }
      // Observe each change of duty and one position per second without advancing the simulation.
      if (!window.nextProgress || performance.now()>window.nextProgress) {
        window.nextProgress=performance.now()+12000;
        window.workerProgress([Math.round(performance.now()),w?.id,w?.actor?.position,w?.intent,w?.completedCycles,t.ordinaryVillageAcceptance(site).tradeAvailable]);
      }
      if (w?.id === id) {
        const trace = (window.inspectionWorkerObservations ??= []);
        const closest=(window.inspectionWorkerStations ??= {});
        const location=w.actor?.position ?? w.distant?.position;
        if (location && (w.actor?.grounded || w.distant)) {
          for (const stop of stops) {
            const distance=Math.hypot(...location.map((x,i)=>x-stop.point[i]));
            if (!closest[stop.waypoint] || closest[stop.waypoint].distance>distance) {
              closest[stop.waypoint]={...stop,distance,elapsedMs:Math.round(performance.now()),
                position:location.slice(),intent:w.intent,completedCycles:w.completedCycles,
                mode:w.distant?'unloaded-route':'grounded-actor'};
            }
          }
        }
        const prior = trace.at(-1);
        const elapsedMs = Math.round(performance.now());
        if (
          !prior ||
          prior.intent !== w.intent ||
          prior.completedCycles !== w.completedCycles ||
          elapsedMs - prior.elapsedMs >= 1000
        ) {
          trace.push({
            elapsedMs,
            intent: w.intent,
            completedCycles: w.completedCycles,
            position: location?.slice(),
            unloaded: Boolean(w.distant),
            grounded: w.actor?.grounded,
          });
        }
      }
      return (
        w?.id === id &&
        w.actor?.grounded &&
        w.intent === intent &&
        w.completedCycles >= 1 &&
        !t.ordinaryVillageAcceptance(site).tradeAvailable &&
        t.ordinaryInventoryInspection(site)?.offer &&
        w
      );
    },
    { site: scope.site, id: workerId, intent: role.intents.rest[role.publicShift], point, aisle,
      stops:role.inspectionStations.map(stop=>({...stop,point:route[stop.waypoint]})) },
    Math.max(420000, route.length * 5900),
  );
}
async function revisitIfReturned() {
  const evidence=await page.evaluate(()=>({
    pose:window.__mythwroughtTest.m5ObservedPose(),status:document.querySelector('#status')?.textContent,
    time:performance.now()
  }));
  const {pose,status}=evidence;
  if(pose.x!==.5||pose.z!==.5||pose.creative||!status?.includes('returned safely to spawn')) return false;
  report.visitorReturns.push({...evidence,point});
  await seat();
  await note('visitor returned to the same original station after creature encounter');
  return true;
}
async function snapshot(){
  const snap=await page.evaluate(({site,actionLabel})=>{
    const t=window.__mythwroughtTest;
    return {
      pose:t.m5ObservedPose(), acceptance:t.ordinaryVillageAcceptance(site),
      duty:t.ordinaryInventoryInspection(site), worker:t.ordinaryVillageWorkday('inventory-clerk',site),
      confirmationVisible:Array.from(document.querySelectorAll('button')).some(b=>
        b.textContent.trim()===actionLabel && !b.disabled && b.getClientRects().length>0),
    };
  },{...scope,actionLabel});
  assert.deepEqual(snap.acceptance.citizens,[workerId]);
  assert.equal(snap.acceptance.tradeAvailable,false);
  return snap;
}
function checkWorkday(raw,handoff) {
  const {payload,checksum}=JSON.parse(raw);
  assert.equal(checksum,saveFingerprint(payload));
  const saved=JSON.parse(payload);
  assert.equal(saved.id,workerId);
  assert.equal(saved.placement,placementSha256);
  assert.deepEqual(saved.handoff,handoff);
  assert.deepEqual(saved.inspection,expectedRecord(saved.movement.completedCycles));
  assert(saved.movement.completedCycles>=handoff.cycle);
  assert(routePosition(saved.movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));
  return saved;
}
async function capture(file, actor) {
  await page.setViewportSize({ width: 836,height:470 });
  if (actor) {
    await page.evaluate(async ([x, y, z]) => {
      window.__mythwroughtTest.aimAt(x - 0.5, y + 0.72, z - 0.5);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }, actor.position);
  }
  report.screenshots[file] = sha(await page.screenshot({ path: dir(file) }));
}
try {
  await launch('warm');
  await new Promise(resolve => setTimeout(resolve, 750));
  await custody.navigate(page, origin + '/preboot');
  await page.evaluate(async () => {
    localStorage.setItem('mythwrought-v010-render-preset','economy');
    await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' });
  });
  await wait(() => navigator.serviceWorker.controller?.state === 'activated', null, 125000);
  assert(
    await recoverScopedSettlementFixture(page, {
      identity: scope,
      placement,
      paving,
      expected: [placementSha256, pavingSha256],
      name,
    }),
  );
  await note('installed service worker and recovered native road pair');
  await boot();
  report.installed = true;
  await note('offline shell and save lease active');
  report.warmOwners = await owners();
  await note('exact source site, paved road and owner banks loaded');
  ledger=await readOrdinaryServiceLedger(page,scope);
  assert.deepEqual(JSON.parse(ledger).receipts.map(r=>r.request.source),['civ:placement','civ:road']);
  report.ledgerBeforeSha256=sha(ledger);
  await portraitSeries(false);
  report.aisleStance=await seat(aisle);
  await note('grounded visitor at original central aisle after camera preflight');
  await page.exposeFunction('workerProgress', (data)=>console.log('worker',JSON.stringify(data)));
  report.inspectionWorkday = await worker();
  report.aisleExit=await page.evaluate(()=>window.sunJoined);
  report.inspectionStance=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  report.warmTrace = await page.evaluate(() => window.inspectionWorkerObservations);
  report.visitorReturns=await page.evaluate(()=>window.visitorReturns??[]);
  report.closestStations = await page.evaluate(() => window.inspectionWorkerStations);
  assert.equal(report.inspectionWorkday.restored, false);

  assert(Math.hypot(...report.inspectionWorkday.actor.position.map((x,i)=>x-station[i]))<.19);
  assert.equal(report.inspectionWorkday.placementRevision,1);
  assert.equal(report.inspectionWorkday.registrationRevision,1);
  const button=page.getByRole('button',{name:actionLabel,exact:true});
  for(let i=0;i<4;i++){
    if(await revisitIfReturned()){
      report.inspectionWorkday=await worker();
      report.warmTrace=await page.evaluate(()=>window.inspectionWorkerObservations);
      report.closestStations=await page.evaluate(()=>window.inspectionWorkerStations);
    }
    await button.waitFor({state:'visible',timeout:35000});
    await capture('counter.png',report.inspectionWorkday.actor);
    report.beforeHandoff=await snapshot();
    if(report.beforeHandoff.duty.offer) break;
  }
  assert(report.beforeHandoff.duty.offer && !report.beforeHandoff.duty.handoff);
  assert.equal(report.beforeHandoff.worker.id,workerId);
  assert.equal(report.beforeHandoff.confirmationVisible,true);
  const offer=report.beforeHandoff.duty.offer;
  assert.deepEqual(offer.record,expectedRecord(offer.cycle));
  assert.deepEqual(report.beforeHandoff.duty.record,offer.record);
  assert.deepEqual([offer.canonicalId,offer.sourceVersion,offer.service,offer.point,offer.cycle,offer.label],
    [source.source,source.version,'inventory-inspection',point,report.inspectionWorkday.completedCycles,role.building]);
  await page.evaluate(()=>{
    const el=document.querySelector('#status');
    const observer=new MutationObserver(()=>{
      if (el.textContent.startsWith('You acknowledge the ')) {
        window.observedInspectionConfirmation=el.textContent;
        observer.disconnect();
      }
    });
    observer.observe(el,{childList:true,characterData:true,subtree:true});
  });
  await note('original inventory clerk completed a full cycle and offered a visitor handoff');
  for(let i=0;i<3;i++) {
    try { await button.tap({timeout:60000}); break; }
    catch(error){
      // A slow renderer may have already committed the actual tap.
      // Never confirm twice. The normal message, receipt and UI checks still apply.
      if(await page.evaluate(site=>Boolean(window.__mythwroughtTest.ordinaryInventoryInspection(site)?.handoff),scope.site)) break;
      if(!await revisitIfReturned())throw error;
      const current=await worker();
      assert.equal(current.id,report.inspectionWorkday.id);
      assert.equal(current.completedCycles,report.inspectionWorkday.completedCycles);
      await capture('counter.png',current.actor);
      report.beforeHandoff=await snapshot();
      assert(report.beforeHandoff.duty.offer && !report.beforeHandoff.duty.handoff);
    }
  }
  const confirmed = await wait(site=>window.__mythwroughtTest.ordinaryInventoryInspection(site)?.handoff,scope.site,30000);
  report.handoff=confirmed;
  report.confirmationMessage=await wait(()=>window.observedInspectionConfirmation,null,6000);
  assert.equal(report.confirmationMessage,'You acknowledge the '+role.recordKind+' record with the clerk at '+role.building+'.');
  assert.deepEqual(confirmed,{canonicalId:source.source,sourceVersion:source.version,point,cycle:report.inspectionWorkday.completedCycles});
  await button.waitFor({state:'hidden',timeout:15000});
  await revisitIfReturned();
  await capture('confirmed.png');
  if(await revisitIfReturned()) await capture('confirmed.png');
  report.afterHandoff=await snapshot();
  assert.deepEqual(report.afterHandoff.duty.handoff,confirmed);
  assert(!report.afterHandoff.duty.offer);
  assert.equal(report.afterHandoff.confirmationVisible,false);
  assert.equal(await readOrdinaryServiceLedger(page,scope),ledger);
  await note('player confirmed the inspection record without inventory or commerce changes');
  await page.locator('#menu').tap();
  if ((await page.locator('#advancedMenu').getAttribute('open')) === null)
    await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  assert(
    await wait(
      () => document.querySelector('#status')?.textContent === 'World edits verified and saved',
      null,
      33000,
    ),
  );
  report.saved = 'World edits verified and saved';
  const warm = await workday();
  assert(warm);
  const stateAtSave=checkWorkday(warm,confirmed);
  assert.equal(await readOrdinaryServiceLedger(page,scope),ledger);
  report.savedMovement=stateAtSave.movement;
  report.workdaySha256 = sha(warm);
  report.ledgerSha256 = sha(ledger);
  await capture('saved.png');
  await writeFile(dir('ledger.json'), ledger);
  await writeFile(dir('workday.json'), warm);
  await note('normal Settings Save retained the exact inventory clerk workday and visitor handoff');
  await retireSavedTab(page, origin);
  await context.close();
  context = null;
  await custody.closed('warm');
  await stop();
  stopped = true;
  await assert.rejects(
    fetch(origin, { signal: AbortSignal.timeout(4000) }),
    (e) => e.cause?.code === 'ECONNREFUSED',
  );
  await launch('cold');
  await note('origin stopped, connection refused, fresh Chromium process');
  await boot();
  await note('cold cache and save lease active');
  const restored = await page.evaluate(() => globalThis.initialInspectionWorkday);
  assert.equal(restored, warm);
  checkWorkday(restored,confirmed);
  const coldOwners = await owners(),
    coldLedger = await readOrdinaryServiceLedger(page, scope);
  assert.deepEqual(coldOwners, report.warmOwners);
  assert.equal(coldLedger, ledger);
  await writeFile(dir('cold-ledger.json'), coldLedger);
  await writeFile(dir('cold-workday.json'), restored);
  report.coldStance = await seat();
  const recovered = await wait(
    ({ site, id }) => {
      const w = window.__mythwroughtTest?.ordinaryVillageWorkday('inventory-clerk', site);
      return w?.id === id && w.actor?.grounded && w;
    },
    { site: scope.site, id: workerId },
    80000,
  );
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger);
  assert.equal(recovered.restored, true);
  assert(recovered.completedCycles>=confirmed.cycle);
  await revisitIfReturned();
  const coldSnapshot=await snapshot();
  assert.deepEqual(coldSnapshot.duty.handoff,confirmed);
  assert.deepEqual(coldSnapshot.duty.record,expectedRecord(coldSnapshot.worker.completedCycles));
  assert.equal(coldSnapshot.worker.id,workerId);
  assert.equal(coldSnapshot.acceptance.phase,'reopened');
  const gpu = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.equal(gpu.glError, 0);
  assert.equal(gpu.contextLost, false);
  report.cold = {
    originState: 'ECONNREFUSED',
    worker: recovered,
    snapshot:coldSnapshot,
    handoff:coldSnapshot.duty.handoff,
    owners: coldOwners,
    exactLedger: true,
    exactInitialWorkday: true,
    workdaySha256: sha(restored),
    ledgerSha256: sha(coldLedger),
    sameWorker: recovered.id === workerId,
    exactOwners: true,
    offline: true,
    glError: gpu.glError,
    contextLost: gpu.contextLost,
  };
  await capture('cold-counter.png', recovered.actor);
  await portraitSeries(true);
  assert.equal(await readOrdinaryServiceLedger(page,scope),ledger);
  assert.deepEqual(await owners(),report.warmOwners);
  await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(3000)}),e=>e.cause?.code==='ECONNREFUSED');
  report.finalStoppedCheck='ECONNREFUSED';
  report.coldCache=await page.evaluate(async names=>{
    const entries={};
    for(const name of names){
      const hit=await caches.match(new URL(name,location.href).href);
      if(hit)entries[name]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await hit.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
    }
    return {entries,offline:!navigator.onLine,controller:navigator.serviceWorker.controller?.scriptURL,caches:await caches.keys()};
  },Object.keys(assets).filter(n=>['./','./src/main.mjs','./src/terrain-mesh-composition.mjs','./src/civilization/original-inventory-inspection.mjs',
  './src/civilization/workplace-citizen.mjs','./src/civilization/desert-village-workplaces.mjs','./src/mobs/live-game.mjs'].includes(n)||n.includes(report.sourceVersion)));
  for(const [path,pin] of Object.entries(report.coldCache.entries))assert.equal(pin,assets[path]);
  assert.equal(report.coldCache.entries['./src/terrain-mesh-composition.mjs'],report.rendererSha256);
  assert(report.coldCache.offline);
  await note('stopped origin and actual restored clerk views checked');
  await retireSavedTab(page, origin);
  await context.close();
  context = null;
  await custody.closed('cold');
  const c=custody.data;
  const audit={launcherSha256:c.launcherSha256,sessions:await readSessions(profile),documentHistory:await readDocumentHistory(profile,c)};
  checkColdCustody(c,audit);
  const auditBytes=JSON.stringify(audit,null,2)+'\n';
  await writeFile(dir('visit-audit.json'),auditBytes);
  report.visitAuditSha256=sha(auditBytes);
  assert.deepEqual(report.errors, []);
  await note('actual stopped-origin offline worker, handoff, unchanged ledger and owner banks restored');
  report.verified = true;
  report.installedFunctional = true;
} catch (e) {
  report.failure = e.stack ?? e.message;
  try {
    await page.screenshot({ path: dir('failure.png'), timeout: 4000 }).catch(() => {});
    report.failureState = await page.evaluate(
      (site) => ({
        worker: window.__mythwroughtTest?.ordinaryVillageWorkday('inventory-clerk', site),
        warmTrace: window.inspectionWorkerObservations,
        duty: window.__mythwroughtTest?.ordinaryInventoryInspection?.(site),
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
  report.custody = custody.data;
  report.wallSeconds = (performance.now() - start) / 1000;
  await writeFile(dir('report.json'), JSON.stringify(report, null, 2));
  if (!report.verified) process.exitCode = 1;
}
