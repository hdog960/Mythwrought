// --preflight is read-only. --run requires the separately reserved raw native pair and Root pins.
// node --experimental-vm-modules tests/civ-mixed-shop-cohort-browser.mjs MODE CONFIG RESERVATION_SHA QUEUE_REVISION
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {resolve,join,dirname,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {describeProceduralSettlement} from '../src/civilization/settlement-identity.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {preflightInstalledDispatch,planInstalledDispatch} from '../tools/civilization/prestige-installed-dispatch.mjs';
import {installedBrowserDependency} from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import {verifyShopNative,shopOwnerPair} from '../tools/civilization/shop-cohort-native.mjs';
import {sha,mountShopRoles,planExterior,checkWorkerDay,verifyRoleVisit} from '../tools/civilization/shop-cohort-roles.mjs';
import {checkForgeDispatch} from '../tools/civilization/forest-pair-forge.mjs';
import {verifyForestLedger} from '../tools/civilization/forest-pair-commerce.mjs';
import {verifyShopLedger} from '../tools/civilization/shop-cohort-commerce.mjs';
import {shopRunner,production,assetName,checkShopBuild,bScope,verifyShopCohort,forestCertificate} from '../tools/civilization/reviewed-shop-cohort.mjs';
import {checkCustomer} from '../tools/civilization/bakery-duty-watch.mjs';
import {trackShopPlayer} from '../tools/civilization/shop-survival.mjs';
import {coldLimit} from '../tools/civilization/workday-observer.mjs';
import {readShopOwners,visitShop} from './helpers/civ-mixed-shop-service.mjs';
import {readOrdinaryServiceLedger} from './helpers/civ-ordinary-service-ledger.mjs';
import {installPrestigeShell} from './helpers/civ-prestige-install.mjs';
import {readDocumentHistory,retireSavedTab} from './helpers/civ-prestige-cold-custody-observed.mjs';
import {assertPrestigeQualificationLaunch,armPrestigeQualification,verifyPrestigeQualification,recoverScopedSettlementFixture} from './helpers/civ-reviewed-offline-stage.mjs';

const same=assert.deepStrictEqual, encode=o=>Buffer.from(JSON.stringify(o));
export async function shopPreflight(config,reservationSha256,queueRevision,live=false){
  const {folder,reservation,snapshot,archive,manifestSha256,runnerSha256}=config;
  const nativeBytes=await readFile(join(folder,'native.json')),pairBytes=await readFile(join(folder,'pair.json'));
  const owner={reservationBytes:await readFile(reservation),snapshotBytes:await readFile(snapshot),archiveBytes:await readFile(archive)};
  const n=verifyShopNative({nativeBytes,pairBytes,owner,reservationSha256,queueRevision});
  const input={stage:process.cwd(),runner:shopRunner,manifestSha256,runnerSha256,modules:config.modules,
    chromium:config.chromium,playwright:config.playwright};
  const dispatch=(live?preflightInstalledDispatch:planInstalledDispatch)(input);
  const manifest=await readFile('nonblock-stage-assets.json'),{assets}=JSON.parse(manifest);
  assert.equal(sha(manifest),manifestSha256);
  const decision=await readFile(production+'decision.json'),approvals=await readFile(production+'production-approvals.json.gz');
  const archives=await Promise.all(n.plots.map(p=>readFile(assetName(p))));
  const sources=checkShopBuild(n,assets,decision,approvals,archives);
  const {catalog}=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async url=>new Response(await readFile('assets/civilization/'+new URL(url).pathname.slice(1)))});
  for(const [i,p] of n.plots.entries()){
    const entry=catalog.get(p.canonicalId);
    same([entry?.sourceVersion,entry?.placement,entry?.settlements],[p.sourceVersion,n.members[i].contract,['village']]);
    const bp=await catalog.loadBlueprint(p.canonicalId,{settlement:'village',version:p.sourceVersion});
    assert.equal(sha(bp),p.sourceVersion);
  }
  const {world,roles}=await mountShopRoles(n,sources);
  for(const r of roles){
    if(r.forge)r.building=catalog.get(r.plot.canonicalId).name??'Enchanted Forest Blacksmith';
    r.scene=planExterior(world,r,n,manifestSha256);
  }
  const broad=roles[0].scene.broad,extra=[];
  if(broad){
    const bytes=encode(broad);
    checkForgeDispatch(n,broad,bytes,live?config.forgePreflightSha256:sha(bytes),manifest,sources[0]);
    extra.push(bytes);
  }
  return {n,roles,assets,dispatch,owner,decision,inputs:[...extra,nativeBytes,pairBytes,manifest,decision,approvals,...archives,...sources,owner.reservationBytes]};
}

async function run(config,reservationSha256,queueRevision,prepared){
  const {n,roles,assets,dispatch,owner,decision,inputs}=prepared;
  const {scope,expected,placement,paving,ownerStamp}=n;
  const {name}=describeProceduralSettlement({id:scope.site,classification:'village',biome:n.rows[0].biome});
  const {chromium,executablePath,identity}=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
  assert.equal(identity.version,dispatch.dependencies.playwright);
  assert.equal(executablePath,dispatch.dependencies.chromium);
  assert.equal(process.env.MW_PRESTIGE_QUALIFICATION,'1');
  const directory=resolve(config.output),out=name=>join(directory,name);
  assertPrestigeQualificationLaunch();
  await mkdir(directory);await mkdir(out('objects'));
  const store=async bytes=>{
    const pin=sha(bytes),file=out('objects/'+pin);
    try{await writeFile(file,bytes,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;same(await readFile(file),Buffer.from(bytes));}
    return pin;
  };
  for(const buf of inputs)await store(buf);
  for(const [path,pin] of Object.entries(dispatch.pins)){
    if(path.startsWith('tests/')||path.startsWith('tools/'))assert.equal(await store(await readFile(path)),pin);
  }
  for(const r of roles){
    const folder=out(r.role.key);await mkdir(folder);
    r.imageFile=file=>join(folder,file);
    r.keepImage=async v=>assert.equal(await store(await readFile(r.imageFile(v.imageName))),v.imageSha256);
  }
  const report={schema:'mythwrought.installed-shop-cohort.v1',scope,ownerStamp,expected,nativeSha256:n.nativeSha256,pairSha256:n.pairSha256,
    browser:identity,manifestSha256:config.manifestSha256,decisionSha256:sha(decision),dispatchSha256:await store(encode(dispatch)),
    candidateOnly:true,admitted:false,installed:false,completed:false,steps:[],errors:[],boots:[],qualifications:[],
    roles:roles.map(r=>({...r.identity,...(r.forge?{forgePreflightSha256:config.forgePreflightSha256}:{}),visualPlan:r.scene.checked.plan,images:{},trades:[]}))};
  const start=performance.now();
  const note=async phase=>{
    report.steps.push({phase,ms:Math.round(performance.now()-start)});
    console.log(JSON.stringify(report.steps.at(-1)));
    await writeFile(out('progress.json'),encode(report));
  };
  const mime = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.js': 'text/javascript',
    '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      // Keep the preboot commit distinct in Chromium History, as in the stock bakery launcher.
      if (path === '/preboot') await new Promise(done=>setTimeout(done,650));
      if (path === '/preboot') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Shop pair</title>');
      const key = '.' + path;
      assert.ok(Object.hasOwn(assets, key));
      const body = await readFile(path === '/' ? 'index.html' : key);
      assert.equal(sha(body), assets[key]);
      res.writeHead(200, { 'content-type': path === '/' ? 'text/html' : mime[extname(path)] ?? 'application/octet-stream',
        'cache-control': 'no-store' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((ready, fail) => server.once('error', fail).listen(0, '127.0.0.1', ready));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const stop = () => new Promise(done => { server.close(done); server.closeAllConnections(); });
  let context, page, profile, custody;
  const wait = (fn, arg, timeout = 60000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }).then(h => h.jsonValue());
  async function launch(label, fresh) {
    if (label === 'warm') ({ profile, custody } = fresh);
    context = await chromium.launchPersistentContext(profile, { executablePath, headless: true,
      viewport: {width:932,height:520}, isMobile: true, hasTouch: true,
      args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-crash-reporter'] });
    page = context.pages()[0] ?? await context.newPage();
    assert(await armPrestigeQualification(page,origin,scope,expected));
    page.on('pageerror', e => { report.errors.push(e.message); console.error(e.message); });
    page.on('console', msg => { if (msg.type() === 'warning' && /workplace/i.test(msg.text())) console.warn(msg.text()); });
    page.on('crash', () => report.errors.push('renderer crashed'));
    await custody.begin(page, label);
    if(label==='cold')await page.addInitScript(keys=>{globalThis.initialShopWorkdays=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));},roles.map(r=>V8_STORAGE_PREFIX+r.identity.workdayKey));
    return page;
  }
  let player;
  const dayKeys=roles.map(r=>V8_STORAGE_PREFIX+r.identity.workdayKey);
  const readDays=()=>page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),dayKeys);
  const ledger=()=>readOrdinaryServiceLedger(page,scope);
  async function boot(phase){
    const cold=phase==='cold';
    await context.setOffline(true);
    const cdp=await context.newCDPSession(page),offline={offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1};
    await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',offline);
    custody.observeNavigation(origin+'/?alpha-preview');
    const began=performance.now(),until=began+coldLimit;
    const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
    assert(response?.fromServiceWorker());assert.equal(sha(await response.body()),assets['./']);
    await cdp.send('Network.emulateNetworkConditions',offline);await cdp.send('Network.overrideNetworkState',offline);
    await wait(({seed,generator})=>{
      const t=window.__mythwroughtTest,world=t?.fourBiomeProfile();
      if(world&&(world.seed!==seed||world.generator!==generator))throw Error('wrong world');
      return !navigator.onLine&&world?.seed===seed&&t.ordinarySettlementStatus().saveLease;
    },scope,cold?Math.max(1,until-performance.now()):180000);
    if(cold){report.coldReadyMs=performance.now()-began;assert(report.coldReadyMs<coldLimit);}
    report.boots.push({phase,originStopped:cold,offline:true,fromServiceWorker:true,htmlSha256:sha(await response.body())});
    const q=await verifyPrestigeQualification(page,scope,expected);assert(q);report.qualifications.push(q);
    player=await page.evaluateHandle(trackShopPlayer);
    if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
    if(cold)await checkCustomer(player,scope.seed,'before-cold-counter');
    else if(roles[0].baker)await page.evaluate(({site,id})=>{
      const trace=globalThis.bakerTrace=[];
      setInterval(()=>{
        const w=window.__mythwroughtTest.ordinaryVillageWorkday('baker',site);
        if(w?.id!==id||!w.actor)return;
        const p=trace.at(-1),elapsedMs=Math.round(performance.now());
        if(!p||p.intent!==w.intent||p.completedCycles!==w.completedCycles||elapsedMs-p.elapsedMs>=1000)
          trace.push({intent:w.intent,completedCycles:w.completedCycles,grounded:w.actor.grounded,position:w.actor.position.slice(),elapsedMs});
      },150);
    },{site:scope.site,id:roles[0].workerId});
    return until;
  }
  async function close(label){
    await retireSavedTab(page,origin);await context.close();context=null;await custody.closed(label);
  }
  try{
    await installPrestigeShell({origin,server,assets,report,launch});
    same(await page.evaluate(async()=>[localStorage.length,(await indexedDB.databases()).length]),[0,0]);
    assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected,name}));
    await page.evaluate(async()=>{
      const {RENDER_PREF}=await import('/src/render-budget.mjs');
      const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      mountainV8Storage(localStorage).setItem(RENDER_PREF,'economy');
    });
    await boot('warm');report.installed=true;
    report.warmOwners=await readShopOwners(page,n,roles);
    assert.equal(JSON.parse(await ledger()).receipts.length,2,'Non-pristine settlement');
    await note('one installed world and two shops');
    report.initialWarmHealth=await checkCustomer(player,scope.seed,'before-warm-first-approach');
    await note('actual initial player health and elapsed verified');
    for(const [i,r] of roles.entries()){
      await visitShop({page,player,r,run:report.roles[i],store,note});
      await note('completed '+r.workerId);
    }
    await checkCustomer(player,scope.seed,'before-save',roles[1].counter);
    const paid=await ledger();
    if(!await page.locator('#save').isVisible()){
      await page.locator('#menu').tap();
      if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
    }
    await page.locator('#save').tap();
    await wait(()=>document.querySelector('#status')?.textContent==='World edits verified and saved');
    report.saved='World edits verified and saved';
    report.saveImage=await store(await page.screenshot());
    const saved=await ledger(),days=await readDays();
    assert.equal(saved,paid);
    report.ledgerSha256=await store(Buffer.from(saved));
    for(const [i,role] of roles.entries()){
      const run=report.roles[i],raw=days[dayKeys[i]];
      run.savedCycles=checkWorkerDay(raw,role,placement);
      run.workdaySha256=await store(Buffer.from(raw));
    }
    await (roles[0].forge?verifyForestLedger:verifyShopLedger)({scope,placement,paving,ledger:Buffer.from(saved),roles:report.roles});
    report.savedOwners=await readShopOwners(page,n,roles);
    await checkCustomer(player,scope.seed,'after-save',roles[1].counter);
    await note('one Settings Save');await close('warm');await stop();
    report.originClosed=await fetch(origin,{signal:AbortSignal.timeout(4000)}).then(()=> 'open',e=>e.cause?.code);
    assert.equal(report.originClosed,'ECONNREFUSED');
    await launch('cold');const until=await boot('cold');
    const restored=await page.evaluate(()=>globalThis.initialShopWorkdays);
    same(restored,days);
    const cold=await ledger();assert.equal(cold,saved);report.coldLedgerSha256=sha(cold);
    // The butcher is last at Save and first after restart. Its 30s lease budget is never reset.
    for(const i of [1,0]){
      const r=roles[i],row=report.roles[i];
      row.coldWorkdaySha256=sha(restored[dayKeys[i]]);
      await visitShop({page,player,r,run:row,store,note,coldUntil:until});
      verifyRoleVisit(r,row,placement,days[dayKeys[i]]);
      assert.equal(await ledger(),saved,'Cold visit mutated the shared ledger');
    }
    report.coldOwners=await readShopOwners(page,n,roles);
    const gpu=await page.evaluate(()=>{
      const t=window.__mythwroughtTest,{glError,contextLost}=t.mobAcceptanceSnapshot();
      return {glError,contextLost,faults:t.gpuUploadFaults()};
    });
    same(gpu,{glError:0,contextLost:false,faults:[]});Object.assign(report,gpu);
    await checkCustomer(player,scope.seed,'cold-final');
    await close('cold');same(report.errors,[]);
    const coldAuditSha256=await store(encode({sessions:custody.data.launches[1].sessions,
      launcherSha256:custody.data.launcherSha256,documentHistory:await readDocumentHistory(profile,custody.data)}));
    report.completed=true;await note('one cold world and both restored workers');
    const reportSha256=await store(encode(report));
    const ownerPairSha256=await store(encode(shopOwnerPair(n.nativeBytes,n.pairBytes,reportSha256)));
    const proof={site:scope.site,ownerPairSha256,nativeSha256:n.nativeSha256,reportSha256,manifestSha256:config.manifestSha256,
      reservationSha256,queueRevision,coldAuditSha256};
    if(roles[0].forge){
      proof.roleProofSha256=await Promise.all([0,1].map(i=>store(encode(forestCertificate(n,proof,report,i)))));
    }
    const scopes=roles.map((_,i)=>bScope(n,proof,i));
    const readArtifact=pin=>pin===ownerStamp.snapshotSha256?owner.snapshotBytes:pin===ownerStamp.archiveSha256?
      owner.archiveBytes:readFile(out('objects/'+pin));
    const result=await verifyShopCohort({scope:scopes[0],proof,readArtifact,reservationSha256,queueRevision});
    await writeFile(out('candidate.json'),encode({proof,scopes,result}),{flag:'wx'});
  }catch(error){
    await writeFile(out('incomplete.json'),encode({...report,completed:false,failure:error.stack}),{flag:'wx'});
    throw error;
  }finally{
    if(context)await context.close().catch(()=>{});
    if(server.listening)await stop();
  }
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [mode,path,pin,rev,...other]=process.argv.slice(2);
  assert(['--preflight','--run'].includes(mode)&&path&&/^[0-9a-f]{64}$/.test(pin)&&/^[1-9]\d*$/.test(rev)&&!other.length,
    'Expected --preflight|--run CONFIG ROOT_RESERVATION_SHA CURRENT_REVISION');
  const config=JSON.parse(await readFile(path)),revision=Number(rev);
  for(const key of ['folder','snapshot','archive','reservation','output','modules','chromium']){
    if(config[key])config[key]=resolve(dirname(path),config[key]);
  }
  const live=mode==='--run';
  const prepared=await shopPreflight(config,pin,revision,live);
  const forgePreflight=prepared.roles[0].scene.broad;
  if(!live)console.log(JSON.stringify({installed:false,scope:prepared.n.scope,
    ...(forgePreflight?{forgePreflight,forgePreflightSha256:sha(encode(forgePreflight))}:{}),roles:prepared.roles.map(r=>({
    ...r.identity,stops:r.path.stops.length,sceneOwners:r.scene.checked.owners.length,views:r.scene.checked.plan.views.length}))}));
  else await run(config,pin,revision,prepared);
}
