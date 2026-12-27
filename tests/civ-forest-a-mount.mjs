// Run from the patched canonical checkout. Only --capture may open a browser.
// The detached M5 shell is read by hash. The historical profile is never opened.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {connect} from 'node:net';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile,realpath} from 'node:fs/promises';
import {extname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {describeProceduralSettlement} from '../src/civilization/settlement-identity.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {installedBrowserDependency} from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import {preflightInstalledDispatch,planInstalledDispatch} from '../tools/civilization/prestige-installed-dispatch.mjs';
import {checkAOwner,checkMountLedger,mountSchema,openForestBuild,parentPins,runner,runnerPin,visualOnly} from '../tools/civilization/forest-a-mount.mjs';
import {planForestA,visualManifest} from '../tools/civilization/forest-a-plan.mjs';
import {readForestGeometry,forestGeometry,assertForestGeometry} from '../tools/civilization/forest-a-geometry.mjs';
import {forestVisit} from '../tools/civilization/forest-a-visit.mjs';
import {captureForestPixels} from '../tools/civilization/forest-a-pixels.mjs';
import {assessForestFrame} from '../tools/civilization/forest-a-visual-proof.mjs';
import {checkScreens,checkVisualDispatch,checkObservation} from '../tools/civilization/reviewed-forest-a-mount.mjs';
import {sha} from '../tools/civilization/shop-cohort-roles.mjs';
import {trackShopPlayer} from '../tools/civilization/shop-survival.mjs';
import {readOrdinaryServiceLedger} from './helpers/civ-ordinary-service-ledger.mjs';
import {freshPrestigeProfile,observePrestigeShell} from './helpers/civ-prestige-install.mjs';
import {retireSavedTab,startColdCustody} from './helpers/civ-prestige-cold-custody-observed.mjs';
import {assertPrestigeQualificationLaunch,recoverScopedSettlementFixture,armPrestigeQualification,verifyPrestigeQualification} from './helpers/civ-reviewed-offline-stage.mjs';
import {visualProgressWindow} from './helpers/civ-prestige-visual-progress.mjs';
import {visualFrameHandoff} from './helpers/civ-prestige-visual-handoff.mjs';

const same=assert.deepStrictEqual,encode=o=>Buffer.from(JSON.stringify(o));
const readOwner=async(c,job)=>checkAOwner(job,{...c.owner,snapshotBytes:await readFile(c.snapshot),archiveBytes:await readFile(c.archive)});
const stageReader=stage=>async path=>readFile(join(stage,path));
export async function prepareVisual(c,authorize=false,launch=false){
  const stage=await realpath(c.stage);
  const {job,assets,manifestBytes,files}=await openForestBuild(c.role,stageReader(stage));
  const owner=authorize?await readOwner(c,job):undefined;
  // The detached catalog imports its own pending catalog-pins.mjs. Verify
  // every staged asset against the reviewed manifest before loading that code.
  const catalogModule='src/civilization/ordinary-desert-production.mjs';
  const input={stage,runner,runnerSha256:runnerPin(),manifestSha256:visualManifest,
    dynamicDependencies:{[catalogModule]:assets['./'+catalogModule]}};
  for(const [path,hash]of Object.entries(assets)){
    const file=join(stage,path==='./'?'index.html':path);
    same(await realpath(file),file,'Aliased stage asset');
    assert.equal(sha(await readFile(file)),hash,'Changed visual asset '+path);
  }
  const dispatch=planInstalledDispatch(input);
  checkVisualDispatch(dispatch,assets);
  const closure={runner,runnerSha256:input.runnerSha256,manifestSha256:visualManifest,pins:dispatch.pins};
  const {openOrdinaryDesertProduction}=await import(pathToFileURL(join(stage,catalogModule)).href);
  const {catalog}=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async url=>new Response(await readFile(join(stage,'assets/civilization',new URL(url).pathname.slice(1))))});
  const {canonicalId,sourceVersion}=job.plot,entry=catalog.get(canonicalId);
  same([entry.sourceVersion,entry.placement,entry.settlements],[sourceVersion,job.entry.placement,['village']]);
  const source=await catalog.loadBlueprint(canonicalId,{settlement:'village',version:sourceVersion});
  same(source,JSON.parse(job.input.sourceBytes));
  const checked=await planForestA(job.input,manifestBytes),geometry=await forestGeometry(job);
  same(geometry.owners,checked.owners);
  const {plan,preflightSha256=null}=checked;
  const pins={...parentPins(job),runnerSha256:runnerPin(),manifestSha256:visualManifest,dispatchSha256:sha(closure),
    planSha256:sha(plan),preflightSha256,geometrySha256:sha(geometry)};
  if(authorize){
    same(c.pins,pins,'Reviewed plan or dispatch changed');
    assert.match(c.chromiumSha256??'',/^[a-f0-9]{64}$/);
    same(await readOwner(c,job),owner);
  }
  let dependencies;
  if(launch){
    assert(authorize);
    ({dependencies}=preflightInstalledDispatch({...input,modules:c.modules,chromium:c.chromium,playwright:c.playwright}));
  }
  return {job,checked,stage,owner,assets,files,closure,geometry,pins,dependencies};
}

async function confirmStopped(origin){
  const code=await new Promise(done=>{
    const socket=connect({host:'127.0.0.1',port:Number(new URL(origin).port)});
    const end=code=>{socket.destroy();done(code);};
    socket.setTimeout(2000);
    socket.once('error',e=>end(e.code)).once('connect',()=>end('live')).once('timeout',()=>end('timeout'));
  });
  same(code,'ECONNREFUSED');return code;
}
async function shellServer(stage,assets){
  const mime={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript',
    '.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.gz':'application/gzip'};
  const server=createServer(async(req,res)=>{
    try{
      const path=new URL(req.url,'http://127.0.0.1').pathname;
      assert.equal(req.method,'GET');
      if(path==='/preboot'){
        await new Promise(r=>setTimeout(r,650));
        return res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>Forest exterior</title>');
      }
      const key='.'+path;
      assert(Object.hasOwn(assets,key)&&!key.includes('..'));
      const file=path==='/'?'index.html':key;
      const raw=await readFile(join(stage,file));
      same(sha(raw),assets[key]);
      res.writeHead(200,{'content-type':mime[extname(file)]??'application/octet-stream','cache-control':'no-store'}).end(raw);
    }catch{res.writeHead(404).end();}
  });
  await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
  return {origin:'http://127.0.0.1:'+server.address().port,async stop(){
    if(server.listening)await new Promise(r=>{server.close(r);server.closeAllConnections();});
  }};
}

async function health(player){
  const {health,incident,status}=await player.evaluate(p=>({...p.read(),status:p.coldHealth()}));
  same([health,incident,status],[100,undefined,'ready'],'Unsafe visual observation');
  return {health,incident:incident??null};
}
async function scene(page,player,{job,geometry},store){
  const measured=await readForestGeometry(page,job);
  const geometrySha256=assertForestGeometry(geometry,measured);
  same(await store(encode(measured)),geometrySha256);
  const ledger=Buffer.from(await readOrdinaryServiceLedger(page,job.scope));
  const ledgerSha256=checkMountLedger(job,ledger);
  same(await store(ledger),ledgerSha256);
  const state=await page.evaluate(()=>{
    const t=window.__mythwroughtTest,{glError,contextLost}=t.mobAcceptanceSnapshot(),{seed,generator}=t.fourBiomeProfile();
    return {lease:t.ordinarySettlementStatus().saveLease,offline:!navigator.onLine,seed,generator,
      glError,lost:contextLost,faults:t.gpuUploadFaults()};
  });
  return {geometrySha256,ledgerSha256,...state,...await health(player)};
}
async function photograph(page,player,checked){
  const [{label,seat,target}]=checked.plan.views;
  await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
  try{
    await page.waitForFunction(()=>!!window.__mythwroughtTest.civVisualWitnessFrame(),null,{timeout:5000});
    const priorFrame=await page.evaluate(({seat,target})=>{
      const t=window.__mythwroughtTest,prior=t.civVisualWitnessFrame().frame;
      t.teleportCave(...seat);t.aimAt(...target.map(v=>v-.5));return prior;
    },{seat,target});
    const limit=visualProgressWindow(Date.now()),sustained=[];
    let last=priorFrame;
    while(Date.now()<limit.deadline){
      await page.waitForTimeout(120);
      await health(player);
      const frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());
      if(!frame||last===frame.frame)continue;
      assert(frame.frame>last);last=frame.frame;
      const w=visualFrameHandoff(checked.rows,frame,{target,priorFrame});
      limit.observe(w,Date.now());
      if(!w.ready||w.offscreen.length){sustained.length=0;continue;}
      assessForestFrame(checked,frame,priorFrame);
      sustained.push(frame);
      if(sustained.length===3)break;
    }
    assert(sustained.length===3&&Date.now()<=limit.deadline,'Whole-source draw unavailable');
    const {png,frame,readbackSha256,stats}=await captureForestPixels(page);
    sustained.push(frame);
    const actual=assessForestFrame(checked,frame,priorFrame);
    const screen=await page.screenshot({timeout:10000,type:'png'});
    const next=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());
    assert(next.frame>=frame.frame);assessForestFrame(checked,next,priorFrame);
    const faults=await page.evaluate(()=>window.__mythwroughtTest.gpuUploadFaults());
    return {png,screen,pixels:stats,readbackSha256,capture:{label,seat,target,priorFrame,sustained,frame,
      ...actual,ready:actual.witness.ready,imageSha256:sha(png),faults}};
  }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
}

async function observe(context,custody,server,prepared,run,store){
  const {job,assets}=prepared,{origin}=server,{scope,expected}=job;
  assert.notEqual(origin,job.custody.origin);
  same(context.pages().map(p=>p.url()),['about:blank']);
  const [page]=context.pages();
  page.on('pageerror',e=>run.errors.push(e.message));
  page.on('crash',()=>run.errors.push('renderer crash'));
  assert(await armPrestigeQualification(page,origin,scope,expected));
  await custody.begin(page,'warm');
  custody.observeNavigation(origin+'/preboot');
  const start=await page.goto(origin+'/preboot');
  assert(start.status()===200&&!start.fromServiceWorker());
  run.empty=await page.evaluate(async()=>[localStorage.length,(await indexedDB.databases()).length,(await caches.keys()).length]);
  same(run.empty,[0,0,0]);
  let timer;
  try{
    run.shell=await Promise.race([page.evaluate(observePrestigeShell,assets),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Shell unavailable')),180000);})]);
  }finally{clearTimeout(timer);}
  same([run.shell.state,run.shell.verified],['activated',Object.keys(assets).length-2]);
  same(await page.evaluate(async()=>[localStorage.length,(await indexedDB.databases()).length]),[0,0]);
  const {placement,paving}=JSON.parse(job.input.pairBytes);
  const {name}=describeProceduralSettlement({id:scope.site,classification:'village',biome:job.entry.biome});
  assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected,name}));
  checkMountLedger(job,await readOrdinaryServiceLedger(page,scope));
  same(await page.evaluate(k=>localStorage.getItem(k),V8_STORAGE_PREFIX+job.workdayKey),null);
  await server.stop();run.originClosed=await confirmStopped(origin);
  await context.setOffline(true);
  const cdp=await context.newCDPSession(page),offline={offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1};
  await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',offline);
  run.stoppedMs=Date.now();
  const url=origin+'/?alpha-preview';
  custody.observeNavigation(url);
  const begin=performance.now();
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  await cdp.send('Network.emulateNetworkConditions',offline);await cdp.send('Network.overrideNetworkState',offline);
  run.document={url:response.url(),status:response.status(),offline:await page.evaluate(()=>!navigator.onLine),
    serviceWorker:response.fromServiceWorker(),htmlSha256:sha(await response.body())};
  same(run.document,{url,status:200,offline:true,serviceWorker:true,htmlSha256:assets['./']});
  await page.waitForFunction(({seed,generator})=>{
    const t=window.__mythwroughtTest,w=t?.fourBiomeProfile();
    if(w&&(w.seed!==seed||w.generator!==generator))throw Error('Unexpected settlement');
    return !navigator.onLine&&w?.seed===seed&&t.ordinarySettlementStatus().saveLease;
  },scope,{timeout:Math.max(1,30000-(performance.now()-begin))});
  run.leaseMs=performance.now()-begin;assert(run.leaseMs<30000);run.installed=true;
  assert(await verifyPrestigeQualification(page,scope,expected));
  const player=await page.evaluateHandle(trackShopPlayer);
  await page.waitForFunction(()=>{const m=window.__mythwroughtTest.mobStatus();return m?.health===100&&Number.isFinite(m.elapsed)&&m.elapsed>=0;},null,{timeout:15000});
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
  run.before=await scene(page,player,prepared,store);
  run.captures=[];
  for(const view of prepared.checked.plan.views){
    const checked={...prepared.checked,plan:{...prepared.checked.plan,views:[view]},...(prepared.checked.broad&&{broad:{...prepared.checked.broad,cameraCohorts:[[view]]}})};
    const {png,screen,capture,pixels,readbackSha256}=await photograph(page,player,checked);
    const row={capture,pixels,readbackSha256,screenSha256:sha(screen)};
    checkScreens(job,checked,row,png,screen);
    run.captures.push(row);
    await store(png);await store(screen);
  }
  assert.equal(run.captures.length,2);
  run.after=await scene(page,player,prepared,store);
  same(context.pages().length,1);
  await retireSavedTab(page,origin);
}

export async function captureReviewed(c,bytes,approval){
  same(sha(bytes),approval,'Independent config approval required');
  same(JSON.parse(bytes),c);
  assert(process.env.MW_PRESTIGE_QUALIFICATION==='1','Explicit private qualification required');
  const prepared=await prepareVisual(c,true,true);
  const {job,stage,assets,owner,pins,files,closure,checked,geometry,dependencies}=prepared;
  const {chromium,executablePath,identity}=installedBrowserDependency({requireFromLauncher:createRequire(join(stage,runner))});
  same([identity.version,executablePath,identity.executableSha256],
    [dependencies.playwright,dependencies.chromium,c.chromiumSha256]);
  const out=resolve(c.output),objects=join(out,'objects');
  assertPrestigeQualificationLaunch();
  await mkdir(out,{mode:0o700});await mkdir(objects,{mode:0o700});
  const store=async data=>{
    const p=sha(data),file=join(objects,p);
    try{await writeFile(file,data,{flag:'wx',mode:0o600});}
    catch(e){if(e.code!=='EEXIST')throw e;same(await readFile(file),data);}
    return p;
  };
  const run={schema:mountSchema,mode:visualOnly,parent:parentPins(job),owner,manifestSha256:visualManifest,
    runnerSha256:runnerPin(),configSha256:approval,browser:identity,errors:[],installed:false,
    dispatchSha256:await store(encode(closure)),planSha256:await store(encode(checked.plan)),
    preflightSha256:checked.broad?await store(encode(checked.broad)):null};
  try{
    for(const file of files)await store(file);
    same(run.planSha256,pins.planSha256);same(run.dispatchSha256,pins.dispatchSha256);
    const profile=await freshPrestigeProfile();
    same(await readOwner(c,job),owner);
    const server=await shellServer(stage,assets);
    run.origin=server.origin;
    try{
      const custody=await startColdCustody(profile,server.origin);
      const context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,deviceScaleFactor:1,
        viewport:{width:932,height:520},isMobile:true,hasTouch:true,
        args:['--disable-background-networking','--enable-webgl','--use-gl=angle','--use-angle=swiftshader',
          '--enable-unsafe-swiftshader','--disable-crash-reporter']});
      try{await observe(context,custody,server,prepared,run,store);}finally{await context.close();}
      await custody.closed('warm');
      run.visit=await forestVisit(profile,custody.data);
    }finally{await server.stop();}
    await confirmStopped(run.origin);
    same(await readOwner(c,job),owner);
    checkObservation(job,run,owner,assets,geometry,await readFile(join(objects,run.before.ledgerSha256)));
    const runSha256=await store(encode(run));
    const result={parent:run.parent,fields:{forestVisualMount:{schema:mountSchema,runSha256},
      visualImages:run.captures.flatMap(v=>[v.capture.imageSha256,v.screenSha256])},reviewPending:true,visualCredit:false,admitted:false};
    await writeFile(join(out,'candidate.json'),JSON.stringify(result,null,2),{flag:'wx',mode:0o600});
    return result;
  }catch(e){
    await writeFile(join(out,'incomplete.json'),encode({run,failure:e.message,visualCredit:false}),{flag:'wx',mode:0o600});
    throw e;
  }
}

export async function main(args){
  const [mode,value,last]=args;
  if(mode==='--plan'||mode==='--preflight'){
    assert.equal(args.length,mode==='--plan'?3:2);
    const bytes=mode==='--preflight'?await readFile(value):null;
    const c=bytes?JSON.parse(bytes):{role:value,stage:last};
    const {pins,owner,checked,geometry}=await prepareVisual(c,!!bytes);
    return {schema:'mythwrought.forest-a-mount-plan.v1',pins,owner,configSha256:bytes?sha(bytes):undefined,
      plan:checked.plan,physical:{owners:geometry.owners.length,source:geometry.source.length,
        road:geometry.road.length,extras:geometry.extras.length},installed:false,visualCredit:false,grantsPlacementAuthority:false};
  }
  assert(mode==='--capture'&&args.length===3,'Expected --plan ROLE STAGE, --preflight CONFIG or --capture CONFIG REVIEWED_SHA');
  const bytes=await readFile(value);
  return captureReviewed(JSON.parse(bytes),bytes,last);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{console.log(JSON.stringify(await main(process.argv.slice(2)),null,2));}
  catch(e){console.error(JSON.stringify({refused:true,visualCredit:false,error:e.message.slice(0,500)}));process.exitCode=1;}
}
