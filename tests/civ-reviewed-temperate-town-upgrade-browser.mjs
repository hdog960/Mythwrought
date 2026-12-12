import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const [priorPath,nextPath,reportPath,...extra]=process.argv.slice(2);
assert.ok(priorPath&&nextPath&&reportPath&&!extra.length,'Pass the exact v563 and v566 checkouts and a report path.');
const roots=[priorPath,nextPath].map(path=>resolve(path));
const expectedHeads=['984b2e77636e8fa46f9fe36bdc6dbbf7e0a6d09f','26fd260182353e3c8d0128199944c1823a944fcb'];
const releaseNames=['20261212-reviewed-temperate-town-combined-rc1','20261212-temperate-residents-combined-rc1'];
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
const [{review},{review:snow},{temperateTownHomes},{SELECTED_SEED_KEY,worldSlotKey},{V8_STORAGE_PREFIX}]=await Promise.all([
  importAt(0,'assets/civilization/seed27193-v55-temperate-town/review.mjs'),
  importAt(0,'assets/civilization/seed27193-v55-snow/review.mjs'),
  importAt(1,'assets/civilization/seed27193-v55-temperate-town/residents.mjs'),
  importAt(0,'src/seeds.mjs'),importAt(0,'src/manual-biomes/mountain-v8-isolated-storage.mjs'),
]);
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
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:720,height:360},isMobile:true,hasTouch:true});
const page=await context.newPage();
const report={scope:review.scope,chromium:browser.version(),errors:[],releases:releases.map(({version,entries},i)=>({version,entries,head:expectedHeads[i]}))};
const historic={key:worldSlotKey(179),selection:SELECTED_SEED_KEY,value:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const wait=(callback,arg,timeout=480000)=>page.waitForFunction(callback,arg,{timeout,polling:200});
const read=key=>page.evaluate(key=>localStorage.getItem(key),key);
const advancedMenu=page.locator('#advancedMenu');
const closeHelp=page.locator('#closeHelp');
const menu=async()=>{if(!await closeHelp.isVisible())await page.locator('#menu').tap({timeout:90000});};
const advanced=async()=>{await menu();if(await advancedMenu.getAttribute('open')===null)await advancedMenu.locator('summary').tap({timeout:90000});};
const select=async seed=>{await menu();await page.locator('#seedInput').fill(String(seed));await page.locator('#switchWorld').tap({timeout:90000});};
const save=async()=>{await advanced();await page.locator('#save').tap({timeout:90000});await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:90000});};
async function ready(){
  await wait(({seed,generator})=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator&&
    window.__mythwroughtTest?.m5ObservedPose()?.seed===seed,review.scope);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:480000});
}
const readTown=()=>page.evaluate(async ({scope,snow})=>{
  const [{readReviewedSettlementReceipts},{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([
    import('/src/civilization/reviewed-settlement-startup.mjs'),import('/src/civilization/placement-save-repair.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const from=scope=>readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true});
  return {town:await from(scope),snow:await from(snow),save:readVillagePlacementSave(mountainV8Storage(localStorage),scope.seed,{includePack3:false})};
},{scope:review.scope,snow:snow.scope});
const ids=temperateTownHomes.map(row=>row.id).sort();
const resident=temperateTownHomes[0];
const residentKey=V8_STORAGE_PREFIX+'mythwrought-civ-'+resident.id+'-workday-v1:'+review.scope.seed;
async function registered(){
  const rows=await wait(n=>{
    const rows=window.__mythwroughtTest.stockTemperateTownResidents();
    return rows.length===n?rows:null;
  },ids.length).then(handle=>handle.jsonValue());
  assert.deepEqual(rows.map(row=>row.id).sort(),ids);
  assert.ok(rows.every(row=>row.registrationRevision===1&&row.placementRevision===1));
  return rows;
}
async function goHome(){
  const point=resident.route.at(-5);
  await menu();
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),point);
  await closeHelp.tap({timeout:90000});
  await wait(([x,y,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-y)<.04&&Math.hypot(p.x-x,p.z-z)<.15;
  },point);
}
const residentAtHome=async cold=>wait(({id,cold})=>{
  const row=window.__mythwroughtTest.stockTemperateTownResidents().find(item=>item.id===id);
  return row?.actor?.grounded&&(!cold||row.restored)&&row.intent==='walk-to-home-door'?row:null;
},{id:resident.id,cold},240000).then(handle=>handle.jsonValue());
page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try {
  await page.addInitScript(({selection,key,value})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,value);
  },historic);
  report.stage='install v563 and save the original reviewed town offline';
  await page.goto(origin+'?alpha-preview&frontier-qualification=cloudwell-tube',{waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await select(27206);
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&Boolean(navigator.serviceWorker.controller));
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'),releaseNames[0]);
  await context.setOffline(true);
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification=reviewed-temperate-town',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  await select(review.scope.seed);
  await ready();
  const prior=await readTown();
  assert.ok(prior.town&&prior.save);
  assert.deepEqual(prior.town.scope,review.scope);
  assert.deepEqual(JSON.parse(prior.town.placement.outcome).placements,review.selection);
  assert.equal(prior.snow,null);
  assert.equal(await read(residentKey),null);
  await save();
  assert.deepEqual(await readTown(),prior);

  report.stage='upgrade the same installed town through the public update control';
  live=releases[1];
  await context.setOffline(false);
  await advanced();
  await page.locator('#checkGameUpdate').tap({timeout:90000});
  await page.locator('meta[name="mythwrought-release"][content="'+releaseNames[1]+'"]').waitFor({state:'attached',timeout:300000});
  await wait(release=>navigator.serviceWorker.controller&&caches.has('mythwrought-m5-shell-'+release),releaseNames[1]);
  await ready();
  assert.deepEqual(await readTown(),prior);
  report.registered=(await registered()).length;

  report.stage='save the new resident in the upgraded offline town';
  await context.setOffline(true);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  await goHome();
  report.resident=await residentAtHome(false);
  await save();
  const cursor=await read(residentKey);
  assert.ok(cursor);
  const workday=JSON.parse(JSON.parse(cursor).payload);
  assert.equal(workday.id,resident.id);
  assert.equal(workday.placement,review.placementSha256);
  assert.deepEqual(await readTown(),prior);

  report.stage='cold recover the updated population and original town';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  assert.equal(await read(residentKey),cursor);
  await registered();
  assert.deepEqual(await readTown(),prior);
  await goHome();
  report.restored=await residentAtHome(true);
  assert.equal(await read(residentKey),cursor);
  assert.equal(await read(historic.key),historic.value);
  assert.deepEqual(report.errors,[]);
  report.workday=workday;
  report.receipts=[prior.town.placement.revision,prior.town.paving.revision];
  report.placementSha256=review.placementSha256;
  report.pavedStageSha256=review.pavedStageSha256;
  report.exactInstalledTownAndHistoricalSave=true;
  report.exactColdWorkday=true;
  report.pass=true;
} catch(error) {
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({release:document.querySelector('meta[name="mythwrought-release"]')?.content,
    update:document.querySelector('#gameUpdateStatus')?.textContent,pose:window.__mythwroughtTest?.m5ObservedPose(),
    population:window.__mythwroughtTest?.stockTemperateTownResidents?.().length})).catch(()=>null);
  throw error;
} finally {
  await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
  await browser.close();
  server.close();
}
