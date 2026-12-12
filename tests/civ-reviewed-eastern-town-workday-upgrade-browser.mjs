import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const [priorPath, nextPath, reportPath, ...extra] = process.argv.slice(2);
const verifyFullCommute = extra[0] === '--commute';
assert.ok(priorPath && nextPath && reportPath && extra.length === Number(verifyFullCommute),
  'Pass exact v578 and v587 checkouts and a report path. Add --commute to follow the full new workday from home.');
const releases = [
  {root:resolve(priorPath), head:'54e93293407e433c738dff1ca2a841fe55fd68a9', build:'20261212-golden-counterweight-eastern-residents-combined-rc1'},
  {root:resolve(nextPath), head:'198166132aa4863b6c178f83994f4f00481fe534', build:'20261212-needlewalk-and-eastern-saffroncup-combined-rc1'},
];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const routePath = asset => asset === './' ? '/index.html' : new URL(asset, 'http://localhost/').pathname;
const importAt = (index, path) => import(pathToFileURL(resolve(releases[index].root, path)));

async function exactAsset(root, path, expected) {
  const raw = await readFile(resolve(root, '.' + path));
  if (!expected || hash(raw) === expected) return raw;
  const normalized = Buffer.from(raw.toString('utf8').replaceAll('\r\n', '\n'));
  assert.equal(hash(normalized), expected, path);
  return normalized;
}

for (const release of releases) {
  const git = (...args) => execFileSync('git', ['-C', release.root, ...args], {encoding:'utf8'}).trim();
  assert.equal(git('rev-parse','HEAD'), release.head);
  assert.equal(git('status','--porcelain'), '');
  const manifest = JSON.parse(await readFile(resolve(release.root,'nonblock-stage-assets.json'),'utf8'));
  release.assets = new Map(Object.entries(manifest.assets).map(([name, digest]) => [routePath(name), digest]));
  release.assetEntries = Object.keys(manifest.assets).length;
  release.version = manifest.version;
  for (const [name, digest] of release.assets) await exactAsset(release.root, name, digest);
}

const directory = 'assets/civilization/negative1247-v55-eastern-desert-town/';
const [{review},{easternDesertTownHomes},{tavernWorkday},{SELECTED_SEED_KEY,worldSlotKey},{V8_STORAGE_PREFIX}]=await Promise.all([
  importAt(0,directory+'review.mjs'),importAt(0,directory+'residents.mjs'),importAt(1,directory+'saffroncup-workday.mjs'),
  importAt(0,'src/seeds.mjs'),importAt(0,'src/manual-biomes/mountain-v8-isolated-storage.mjs'),
]);
const resident=easternDesertTownHomes.find(({id})=>id===tavernWorkday.residentId);
assert.ok(resident);
const ids=easternDesertTownHomes.map(({id})=>id).sort();
const prefix=V8_STORAGE_PREFIX+'mythwrought-civ-'+resident.id;
const oldKey=prefix+'-workday-v1:'+review.scope.seed;
const staffKey=prefix+':saffroncup-ledger-workday-v1:'+review.scope.seed;
const originalBedside=tavernWorkday.route[0];
assert.deepEqual(originalBedside,resident.route.at(-1));
const publicStance=tavernWorkday.standing.map((value,axis)=>axis===1?value:value+.5);
const history={key:worldSlotKey(179),selection:SELECTED_SEED_KEY,value:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json',
  '.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.gz':'application/gzip'};

let live=releases[0];
const server=createServer(async(request,response)=>{
  try{
    const current=live;
    const raw=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
    const name=raw==='/'?'/index.html':raw;
    const path=resolve(current.root,'.'+name);
    if(!path.startsWith(current.root+sep)){response.writeHead(403).end();return;}
    const bytes=await exactAsset(current.root,name,current.assets.get(name));
    response.writeHead(200,{'Content-Type':mime[extname(name)]??'application/octet-stream','Cache-Control':'no-store'}).end(bytes);
  }catch{response.writeHead(404).end();}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin='http://127.0.0.1:'+server.address().port+'/';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:720,height:360},isMobile:true,hasTouch:true});
const page=await context.newPage();
const report={scope:review.scope,chromium:browser.version(),errors:[],verifyFullCommute,
  releases:releases.map(({head,build,version,assetEntries})=>({head,build,version,assetEntries}))};
const wait=(callback,args,timeout=480000)=>page.waitForFunction(callback,args,{timeout,polling:200});
const read=key=>page.evaluate(key=>localStorage.getItem(key),key);
const advancedMenu=page.locator('#advancedMenu');
const closeHelp=page.locator('#closeHelp');
const menu=async()=>{if(!await closeHelp.isVisible())await page.locator('#menu').tap({timeout:90000});};
const advanced=async()=>{await menu();if(await advancedMenu.getAttribute('open')===null)await advancedMenu.locator('summary').tap({timeout:90000});};
async function select(seed){await menu();await page.locator('#seedInput').fill(String(seed));await page.locator('#switchWorld').tap({timeout:90000});}
async function save(){
  await advanced();
  await page.locator('#save').tap({timeout:90000});
  await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:90000});
}
async function ready(){
  await wait(({seed,generator})=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator&&
    window.__mythwroughtTest?.m5ObservedPose()?.seed===seed,review.scope);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:480000});
  const observed=await wait(count=>{
    const rows=window.__mythwroughtTest.stockEasternDesertTownResidents();
    return rows.length===count?rows.map(({id})=>id).sort():null;
  },ids.length).then(handle=>handle.jsonValue());
  assert.deepEqual(observed,ids);
}
async function standAt([x,y,z]){
  await menu();
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,y,z]);
  await closeHelp.tap({timeout:90000});
  await wait(([x,y,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-y)<.04&&Math.hypot(p.x-x,p.z-z)<.2;
  },[x,y,z]);
}
const readTown=()=>page.evaluate(async scope=>{
  const [{readReviewedSettlementReceipts},{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([
    import('/src/civilization/reviewed-settlement-startup.mjs'),import('/src/civilization/placement-save-repair.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  return {town:await readReviewedSettlementReceipts({...scope,indexedDB,verifyCurrent:()=>true}),
    save:readVillagePlacementSave(mountainV8Storage(localStorage),scope.seed,{includePack3:false})};
},review.scope);
const waitStaffed=(restored=false)=>wait(restored=>{
  const day=window.__mythwroughtTest.stockEasternTownPublican?.();
  return day?.access&&day.citizen.actor?.grounded&&(!restored||day.citizen.restored)?day:null;
},restored,600000).then(handle=>handle.jsonValue());

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  report.stage='install the exact v578 worker and save the original Eastern residential assignment';
  await page.addInitScript(({selection,key,value})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,value);
  },history);
  await page.goto(origin+'?alpha-preview&frontier-qualification=cloudwell-tube',{waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await select(27206);
  await wait(()=>window.__mythwroughtTest?.fourBiomeProfile()?.generator==='mythwrought-world-ascension-v73'&&Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  assert.ok((await page.goto(origin+'?alpha-preview&civ-qualification=reviewed-eastern-desert-town',{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await wait(()=>Boolean(window.__mythwroughtTest));
  await select(review.scope.seed);
  await ready();
  const native=await readTown();
  assert.deepEqual(JSON.parse(native.town.placement.outcome).placements,review.selection);
  assert.deepEqual([native.town.placement.revision,native.town.paving.revision],[1,2]);
  await standAt(originalBedside);
  await wait(id=>window.__mythwroughtTest.stockEasternDesertTownResidents().some(row=>row.id===id&&row.actor?.grounded),resident.id);
  await save();
  const oldWorkday=await read(oldKey);
  assert.ok(oldWorkday);
  assert.equal(JSON.parse(JSON.parse(oldWorkday).payload).id,resident.id);
  assert.equal(await read(staffKey),null);
  assert.deepEqual(await readTown(),native);
  report.exactHistoricalWorkdayBeforeUpdate=true;
  console.log('Saved the original v578 resident and both Eastern town receipts');

  report.stage='update the same installed town from v578 to v587';
  live=releases[1];
  await context.setOffline(false);
  await advanced();
  await page.locator('#checkGameUpdate').tap({timeout:90000});
  await page.locator('meta[name="mythwrought-release"][content="'+live.build+'"]').waitFor({state:'attached',timeout:300000});
  await wait(build=>navigator.serviceWorker.controller&&caches.has('mythwrought-m5-shell-'+build),live.build);
  await ready();
  assert.deepEqual(await readTown(),native);
  assert.equal(await read(oldKey),oldWorkday);
  report.exactNativeTownAndHistoricalWorkdayAfterUpdate=true;
  console.log('The installed update preserved the historic resident and both town receipts');

  report.stage='recover both the historical resident workday and the new staffed ledger';
  await context.setOffline(true);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  if(verifyFullCommute){
    await standAt(originalBedside);
    await wait(()=>window.__mythwroughtTest.stockEasternTownPublican()?.citizen?.intent==='walk-to-tavern-ledger');
    console.log('The commissioned publican began the original commute');
  }
  await standAt(publicStance);
  report.staffed=await waitStaffed();
  assert.equal(report.staffed.citizen.id,resident.id);
  console.log('Grounded at the original v587 staffed ledger while offline');
  await save();
  const newWorkday=await read(staffKey);
  assert.ok(newWorkday);
  assert.equal(JSON.parse(JSON.parse(newWorkday).payload).id,resident.id);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await ready();
  assert.deepEqual(await readTown(),native);
  assert.equal(await read(oldKey),oldWorkday);
  assert.equal(await read(staffKey),newWorkday);
  assert.equal(await read(history.key),history.value);
  await standAt(publicStance);
  report.restored=await waitStaffed(true);
  assert.deepEqual(report.restored.access.point,tavernWorkday.standing);
  await page.locator('#miniMapButton').tap({timeout:90000});
  const tavernMarker=page.locator('#navLandmarkList').locator('option[value="saffroncup-shade-tavern--1247-2-3"]');
  assert.equal(await tavernMarker.textContent({timeout:90000}),'Saffroncup Shade Tavern');
  report.exactTavernMarker=true;
  assert.deepEqual(report.errors,[]);
  report.residents=ids.length;
  report.placements=review.selection.length;
  report.exactColdNativeTownAndBothWorkdays=true;
  report.pass=true;
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({
    pose:window.__mythwroughtTest?.m5ObservedPose?.(),
    publican:window.__mythwroughtTest?.stockEasternTownPublican?.(),
    release:document.querySelector('meta[name="mythwrought-release"]')?.content,
  })).catch(()=>null);
  throw error;
}finally{
  await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
  await browser.close();
  server.close();
}
