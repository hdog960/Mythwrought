import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const [v552, v555, reportPath, ...extra] = process.argv.slice(2);
assert.ok(v552 && v555 && reportPath && !extra.length,
  'Pass the exact detached v552 and v555 checkouts and a report output path.');
const roots = [resolve(v552), resolve(v555)];
const heads = ['55e891abc3193e5ce3a40c2aa4d14310062f4b16', 'eb0dcd617daad1e470be3d8aa4b61f92e17a6fe5'];
for (const [index, root] of roots.entries()) {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), heads[index]);
  assert.equal(git('status', '--porcelain'), '', 'Use untouched receiving bytes');
}
const [{review},{desertCityHomes},{tavernWorkday},{SELECTED_SEED_KEY,worldSlotKey},{V8_STORAGE_PREFIX}] = await Promise.all([
  import(pathToFileURL(resolve(roots[0],'assets/civilization/seed32231-v55-desert-city/review.mjs'))),
  import(pathToFileURL(resolve(roots[0],'assets/civilization/seed32231-v55-desert-city/residents.mjs'))),
  import(pathToFileURL(resolve(roots[1],'assets/civilization/seed32231-v55-desert-city/tavern-workday.mjs'))),
  import(pathToFileURL(resolve(roots[0],'src/seeds.mjs'))),
  import(pathToFileURL(resolve(roots[0],'src/manual-biomes/mountain-v8-isolated-storage.mjs'))),
]);
let root = roots[0];
const releases = ['20261212-reviewed-32231-residents-rc1','20261212-harbors-underquay-rc1'];
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json',
  '.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.gz':'application/gzip'};
const server=createServer(async (request,response)=>{
  try {
    const pathname=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
    const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if(!file.startsWith(root+sep)){response.writeHead(403).end();return;}
    const bytes=await readFile(file);
    response.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-store'}).end(bytes);
  } catch {response.writeHead(404).end();}
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const origin='http://127.0.0.1:'+server.address().port+'/';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:720,height:360},isMobile:true,hasTouch:true});
const page=await context.newPage();
const report={scope:review.scope,chromium:browser.version(),releases,errors:[]};
const historical={key:worldSlotKey(179),selection:SELECTED_SEED_KEY,value:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const resident=desertCityHomes.find(row=>row.id===tavernWorkday.residentId);
const reach=resident.route.at(-1);
const legacyKey=V8_STORAGE_PREFIX+'mythwrought-civ-'+resident.id+'-workday-v1:'+review.scope.seed;
const ledgerKey=V8_STORAGE_PREFIX+'mythwrought-civ-'+resident.id+':duneflute-ledger-workday-v1:'+review.scope.seed;
const wait=(callback,arg,timeout=480000)=>page.waitForFunction(callback,arg,{timeout,polling:200});
const read=key=>page.evaluate(key=>localStorage.getItem(key),key);
const updateMenu=page.locator('#advancedMenu');
const closeHelp=page.locator('#closeHelp');
const menu=async()=>{if(!(await closeHelp.isVisible()))await page.locator('#menu').tap();};
const select=async seed=>{await menu();await page.locator('#seedInput').fill(String(seed));await page.locator('#switchWorld').tap();};
const advanced=async()=>{await menu();if(await updateMenu.getAttribute('open')===null)await updateMenu.locator('summary').tap();};
async function save(){
  await advanced();
  await page.locator('#save').tap({timeout:90000});
  await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:90000});
}
async function ready(){
  await wait(({seed,generator})=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator&&
    window.__mythwroughtTest?.m5ObservedPose()?.seed===seed,review.scope);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:480000});
}
async function go([x,feet,z]){
  await menu();
  await page.evaluate(([x,feet,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),feet,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,feet,z]);
  await closeHelp.tap();
  await wait(([x,feet,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&Math.abs(p.feet-feet)<.025&&Math.hypot(p.x-x,p.z-z)<.1;
  },[x,feet,z],90000);
}
async function world(){
  return page.evaluate(async scope=>{
    const [{readReviewedSettlementReceipts},{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([
      import('/src/civilization/reviewed-settlement-startup.mjs'),import('/src/civilization/placement-save-repair.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    ]);
    return {receipts:await readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true}),
      save:readVillagePlacementSave(mountainV8Storage(localStorage),scope.seed,{includePack3:false})};
  },review.scope);
}
const staff=async(restored)=>wait(({id,counter,restored})=>{
  const row=window.__mythwroughtTest.stockDunefluteCityPublican?.();
  return row?.id===id&&row.registrationRevision===1&&row.placementRevision===1&&row.intent==='staff-tavern-ledger'&&
    row.actor?.grounded&&(!restored||row.restored)&&Math.hypot(...row.actor.position.map((value,i)=>value-counter[i]))<.21?row:null;
},{id:resident.id,counter:tavernWorkday.counter,restored},240000).then(handle=>handle.jsonValue());
page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try {
  await page.addInitScript(({selection,key,value})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,value);
  },historical);
  report.stage='install original v552 and create its reviewed city offline';
  await page.goto(origin+'?alpha-preview&frontier-qualification=cloudwell-tube',{waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await select(27206);
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&
    Boolean(navigator.serviceWorker.controller));
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'),releases[0]);
  await context.setOffline(true);
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification=reviewed-v55',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  await select(review.scope.seed);
  await ready();
  report.stage='save the original west-bedroom home workday on unmodified v552';
  await wait(count=>window.__mythwroughtTest.stockDesertCityResidents().length===count,20);
  await go(resident.route.at(-5));
  report.legacyResident=await wait(({id,reach})=>{
    const row=window.__mythwroughtTest.stockDesertCityResidents().find(row=>row.id===id);
    return row?.actor?.grounded&&row.intent==='walk-to-home-door'&&
      Math.hypot(row.actor.position[0]-reach[0],row.actor.position[2]-reach[2])>.8?row:null;
  },{id:resident.id,reach},240000).then(handle=>handle.jsonValue());
  await save();
  const legacy=await read(legacyKey);
  assert.ok(legacy);
  assert.equal(await read(ledgerKey),null);
  const legacyState=JSON.parse(JSON.parse(legacy).payload);
  assert.equal(legacyState.id,resident.id);
  assert.equal(legacyState.placement,review.placementSha256);
  const initial=await world();
  assert.ok(initial.save&&initial.receipts);
  assert.deepEqual(initial.receipts.scope,review.scope);
  report.legacyWorkday=legacy;

  report.stage='upgrade the same installation through the existing game update control';
  root=roots[1];
  await context.setOffline(false);
  await advanced();
  await page.locator('#checkGameUpdate').tap();
  await page.locator('meta[name="mythwrought-release"][content="'+releases[1]+'"]').waitFor({state:'attached',timeout:300000});
  await wait(release=>navigator.serviceWorker.controller&&
    caches.has('mythwrought-m5-shell-'+release),releases[1]);
  await ready();
  assert.equal(await read(legacyKey),legacy);
  assert.equal(await read(ledgerKey),null);
  assert.deepEqual(await world(),initial);

  report.stage='observe and save the new staffed workday in the upgraded offline install';
  await context.setOffline(true);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  await go(tavernWorkday.standing.map((n,i)=>i===1?n:n+.5));
  report.publican=await staff(false);
  await save();
  const ledger=await read(ledgerKey);
  assert.ok(ledger);
  assert.equal(await read(legacyKey),legacy);
  assert.equal(JSON.parse(JSON.parse(ledger).payload).id,resident.id);
  assert.deepEqual(await world(),initial);
  report.ledgerWorkday=ledger;
  report.stage='cold recover both workday records and the original paired city receipts';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  assert.equal(await read(legacyKey),legacy);
  assert.equal(await read(ledgerKey),ledger);
  assert.deepEqual(await world(),initial);
  await go(tavernWorkday.standing.map((n,i)=>i===1?n:n+.5));
  report.restored=await staff(true);
  assert.equal(await read(historical.key),historical.value);
  assert.deepEqual(report.errors,[]);
  report.receipts=[initial.receipts.placement.revision,initial.receipts.paving.revision];
  report.placementSha256=review.placementSha256;
  report.pavedStageSha256=review.pavedStageSha256;
  report.sameInstallUpgrade=true;
  report.exactBothWorkdaysOffline=true;
  report.exactCityAndHistoricalSave=true;
  report.pass=true;
} catch(error) {
  report.failure=error.message;
  report.observed=await page.evaluate(({legacyKey,ledgerKey})=>({
    release:document.querySelector('meta[name="mythwrought-release"]')?.content,
    update:document.querySelector('#gameUpdateStatus')?.textContent,
    seed:window.__mythwroughtTest?.m5ObservedPose()?.seed,
    savePanelOpen:document.querySelector('#advancedMenu')?.open,
    workdays:[legacyKey,ledgerKey].map(key=>localStorage.getItem(key)!==null),
  }),{legacyKey,ledgerKey}).catch(()=>null);
  throw error;
} finally {
  await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
  await browser.close();
  server.close();
}
