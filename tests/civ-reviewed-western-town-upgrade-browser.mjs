import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const [priorPath,nextPath,reportPath,...extra]=process.argv.slice(2);
assert.ok(priorPath&&nextPath&&reportPath&&!extra.length,'Pass the exact v560 and v570 checkouts and a report path.');
const roots=[priorPath,nextPath].map(path=>resolve(path));
const expectedHeads=['3c212975679f9735b10189fa9f458433c34329a7','10d7c5117017cc677ab956ae142a0842cd3ad0a0'];
const releaseNames=['20261212-reviewed-western-town-combined-rc1','20261212-eastern-desert-town-combined-rc1'];
const importAt=(index,path)=>import(pathToFileURL(resolve(roots[index],path)));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const releases=await Promise.all(roots.map(async(root,i)=>{
  const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
  assert.equal(git('rev-parse','HEAD'),expectedHeads[i]);
  assert.equal(git('status','--porcelain'),'');
  const manifest=JSON.parse(await readFile(resolve(root,'nonblock-stage-assets.json'),'utf8'));
  const assets=new Map();
  for(const [route,digest] of Object.entries(manifest.assets)){
    const pathname=route==='./'?'/index.html':new URL(route,'http://localhost').pathname;
    const raw=await readFile(resolve(root,'.'+pathname));
    const bytes=sha(raw)===digest?raw:Buffer.from(raw.toString('utf8').replaceAll('\r\n','\n'));
    assert.equal(sha(bytes),digest,route);
    assets.set(pathname,bytes);
  }
  return {root,assets,version:manifest.version,entries:Object.keys(manifest.assets).length};
}));
const [{review},{review:east},{GAMEPLAY_DB,GAMEPLAY_STORE},{V8_STORAGE_PREFIX},{SELECTED_SEED_KEY,worldSlotKey}]=await Promise.all([
  importAt(0,'assets/civilization/negative1247-v55-western-desert-town/review.mjs'),
  importAt(1,'assets/civilization/negative1247-v55-eastern-desert-town/review.mjs'),
  importAt(0,'src/age-of-integration/gameplay-transactions.mjs'),
  importAt(0,'src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  importAt(0,'src/seeds.mjs'),
]);
const {route,court}=JSON.parse(await readFile(resolve(roots[0],
  'docs/developer-checkpoints/evidence/2026-12-12/v560-western-cinnabar-route.json'),'utf8'));
let live=releases[0];
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css',
  '.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.gz':'application/gzip'};
const server=createServer(async(request,response)=>{
  try {
    const route=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
    const pathname=route==='/'?'/index.html':route;
    const path=resolve(live.root,'.'+pathname);
    if(!path.startsWith(live.root+sep)){response.writeHead(403).end();return;}
    const bytes=live.assets.get(pathname)??await readFile(path);
    response.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream','Cache-Control':'no-store'}).end(bytes);
  } catch {response.writeHead(404).end();}
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const origin='http://127.0.0.1:'+server.address().port+'/';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport:{width:720,height:360}, isMobile:true, hasTouch:true });
const page = await context.newPage(), report={ scope:review.scope, alternateScope:east.scope, chromium:browser.version(), errors:[], releases:releases.map(({version,entries},i)=>({version,entries,head:expectedHeads[i]})) };
const historical={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const arrivalId='settlement--1247--4-4', marketId='cinnabar-market--1247--4-4';
const quest='Explore Cinnabar Town', questId='discovery:quest:cinnabar-town';
const menu=async()=>{if(!await page.locator('#closeHelp').isVisible())await page.locator('#menu').tap({timeout:90000});};
const tap=name=>page.getByRole('button',{name,exact:true}).tap();
const wait=(fn,arg,timeout=180000)=>page.waitForFunction(fn,arg,{timeout,polling:125});
const active=async ()=>{
  const ready=await wait(({seed,generator})=>{
    const notice=document.querySelector('#notice')?.textContent;
    if(notice?.startsWith('World creation refused'))return notice;
    return window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator&&
      window.__mythwroughtTest.m5ObservedPose().seed===seed;
  },review.scope,480000).then(handle=>handle.jsonValue());
  assert.equal(ready,true);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:480000});
};
const settled=(scope=review.scope)=>page.evaluate(async scope=>{
  const {readReviewedSettlementReceipts}=await import('/src/civilization/reviewed-settlement-startup.mjs');
  return readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true});
},scope);
const readQuest=(id=arrivalId)=>page.evaluate(({database,table,key})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(database);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result,transaction=db.transaction(table);
    const result=transaction.objectStore(table).get(key);
    transaction.oncomplete=()=>{db.close();resolve(result.result??null);};
    transaction.onabort=()=>{db.close();reject(transaction.error);};
  };
}),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,table:GAMEPLAY_STORE,
  key:JSON.stringify(['world:'+review.scope.seed,review.scope.generator,'civ-adventure:'+id])});

async function visit([x,feet,z]){
  await menu();
  await page.evaluate(([x,feet,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),feet,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,feet,z]);
  await page.locator('#closeHelp').tap();
  await wait(([x,y,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-y)<.035&&Math.hypot(p.x-x,p.z-z)<.25;
  },[x,feet,z]);
}

async function walkMarket(){
  const turns=route.filter((point,index)=>index===0||index===route.length-1||
    point.some((value,axis)=>value-route[index-1][axis]!==route[index+1][axis]-value));
  for(const [index,point] of turns.slice(1).entries()){
    const prior=turns[index], last=index===turns.length-2;
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y+1.55,z),point);
    await page.keyboard.down('w');
    try{
      await page.waitForFunction(({point:[x,y,z],prior,last})=>{
        const p=window.__mythwroughtTest.m5ObservedPose();
        if(last)return document.querySelector('#status').textContent==='Cinnabar market recorded in the Adventure Journal';
        const dx=x-prior[0],dz=z-prior[2];
        const progress=(p.x-x)*dx+(p.z-z)*dz;
        return p.onGround&&Math.abs(p.feet-y)<.04&&progress>=-.24*Math.hypot(dx,dz);
      },{point,prior,last},{timeout:30000,polling:'raf'});
    }finally{await page.keyboard.up('w');}
  }
}

const readNative=()=>page.evaluate(async ({seed,includePack3})=>{
  const [{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([
    import('/src/civilization/placement-save-repair.mjs'),import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const raw=new TextEncoder().encode(JSON.stringify(readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3})));
  const digest=await crypto.subtle.digest('SHA-256',raw);
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
},{seed:review.scope.seed,includePack3:review.includePack3});
const eastArrival='settlement--1247-2-3';
async function advanced(){
  await menu();
  const controls=page.locator('#advancedMenu');
  if(await controls.getAttribute('open')===null)await controls.locator('summary').tap({timeout:90000});
}
async function exactWest(town,quest,native){
  assert.deepEqual(await settled(),town);
  assert.equal(await readNative(),native);
  assert.equal(await readQuest(),quest);
  assert.equal(await settled(east.scope),null);
  assert.equal(await readQuest(eastArrival),null);
}
page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },historical);
  report.stage='install the exact worker';
  await page.goto(origin+'?alpha-preview&frontier-qualification=cloudwell-tube',{waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await menu();
  await page.locator('#seedInput').fill('27206');
  await page.locator('#switchWorld').tap();
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&Boolean(navigator.serviceWorker.controller));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.build,releaseNames[0]);
  await context.setOffline(true);
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification=reviewed-v55',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  report.stage='commission the exact native Western town offline';
  await menu();
  await page.locator('#seedInput').fill(String(review.scope.seed));
  await page.locator('#switchWorld').tap();
  await active();
  const town=await settled();
  assert.deepEqual(town.scope,review.scope);
  assert.deepEqual([town.placement.revision,town.paving.revision],[1,2]);
  assert.deepEqual(JSON.parse(town.placement.outcome).placements,review.selection);
  console.log('The stock owner commissioned all thirteen Western Desert buildings offline');

  report.stage='accept the original Cinnabar quest and walk to the market';
  await visit(route[1]);
  assert.equal(await page.getByRole('button',{name:quest,exact:true}).isVisible(),false);
  await visit(route[0]);
  await tap(quest);
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).waitFor();
  const started=JSON.parse(await readQuest());
  assert.equal(started.revision,1);
  assert.equal(started.receipts[0].claim,questId);
  await walkMarket();
  const pose=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const visited=JSON.parse(await readQuest());
  assert.equal(visited.revision,2);
  assert.deepEqual(JSON.parse(visited.receipts[1].outcome).point,court);
  await tap('Adventure Journal');
  await tap('Complete '+quest);
  const marketQuest=page.getByRole('article').filter({has:page.getByRole('heading',{name:quest,exact:true})});
  await marketQuest.getByText('completed',{exact:true}).waitFor();
  const run=await readQuest();
  assert.deepEqual(JSON.parse(run).receipts.map(row=>row.claim),[questId,marketId,questId+':complete']);
  await page.getByRole('region',{name:'Adventure journal'}).getByRole('button',{name:'Close',exact:true}).tap();
  report.stage='reopen the original town and completed quest offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.equal(await readQuest(),run);
  assert.deepEqual(await settled(),town);
  await advanced();
  await page.locator('#save').tap({timeout:90000});
  await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:90000});
  const westernNative=await readNative();
  await exactWest(town,run,westernNative);

  report.stage='upgrade the installed Western Desert Town to v570';
  live=releases[1];
  await context.setOffline(false);
  await advanced();
  await page.locator('#checkGameUpdate').tap({timeout:90000});
  await page.locator('meta[name="mythwrought-release"][content="'+releaseNames[1]+'"]').waitFor({state:'attached',timeout:300000});
  await wait(release=>navigator.serviceWorker.controller&&caches.has('mythwrought-m5-shell-'+release),releaseNames[1],300000);
  await active();
  await exactWest(town,run,westernNative);

  report.stage='request the same-seed Eastern site with the upgraded worker offline';
  await context.setOffline(true);
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification=reviewed-eastern-desert-town',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  await exactWest(town,run,westernNative);
  await menu();
  await page.locator('#seedInput').fill(String(review.scope.seed));
  await page.locator('#switchWorld').tap({timeout:90000});
  await active();
  await exactWest(town,run,westernNative);
  report.exactAfterSameSeedEastSelection=true;
  report.westernNativeSha256=westernNative;
  report.stage='verify original Western map markers and historical save';
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap({timeout:90000});
  await page.locator('#miniMapButton').tap();
  for(const [id,label] of [[arrivalId,'Cinnabar Town'],[marketId,'Cinnabar Split Yard Exchange']]){
    assert.equal(await page.locator('#navLandmarkList option[value="'+id+'"]').textContent({timeout:15000}),label);
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.save);
  assert.deepEqual(report.errors,[]);
  report.placementSha256=review.placementSha256;
  report.pavedStageSha256=review.pavedStageSha256;
  report.placements=review.selection.length;
  report.questReceipts=JSON.parse(run).receipts;
  report.marketPose=pose;
  report.groundedMarketWitness=JSON.parse(visited.receipts[1].outcome);
  report.browserAppliedNativeCohort=true;
  report.exactColdOrdinarySave=true;
  report.pass=true;
  console.log('The upgraded Western Desert Town and completed Cinnabar quest survived the offline Eastern selection');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,
    notice:document.querySelector('#notice')?.textContent,
    pose:window.__mythwroughtTest?.m5ObservedPose(),worker:window.__mythwroughtTest?.stockCinnabarWorker?.()})).catch(()=>null);
  throw error;
}finally{
  await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
  await browser.close();
  server.close();
}
