// Minimap hotfix: current production -> candidate, same installed app, rollback and preserved map sidecars.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {GAME_RELEASE} from '../src/app-update.mjs';
import {VEILREACH_GENERATOR,M8_MOUNTAIN_GENERATOR} from '../src/environment-ground.mjs';

assert.ok(process.env.PHYSICS_PREVIOUS_ROOT,'Exact previous app checkout is required');
const prior=resolve(process.env.PHYSICS_PREVIOUS_ROOT);
const candidate=process.cwd();
const marker=html=>html.match(/data-mw-release="([^"]+)"/)?.[1];
const priorRelease=marker(await readFile(resolve(prior,'index.html'),'utf8'));
assert.equal(priorRelease,'20261128-minimap-flight-v1');
assert.equal(GAME_RELEASE,'20261128-physics-v1');
const priorGenerator=['20261127-veilreach-v1','20261128-veilreach-launch-v2','20261128-unified-veilreach-v2','20261128-minimap-flight-v1'].includes(priorRelease)?VEILREACH_GENERATOR:M8_MOUNTAIN_GENERATOR;
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript',
  '.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json',
  '.svg':'image/svg+xml','.png':'image/png'};
let source=prior, rejectMap=false, rejected=0;
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost'),path=url.pathname;
    if(rejectMap&&path==='/src/exploration-map.mjs'&&url.searchParams.has('mw-cache-install')){rejected++;return res.writeHead(503).end();}
    const file=resolve(source,path==='/'?'index.html':'.'+decodeURIComponent(path));
    if(!file.startsWith(source+sep))return res.writeHead(404).end();
    const bytes=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream',
      'Cache-Control':'no-store'}).end(bytes);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle',
  '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:956,height:440},isMobile:true,hasTouch:true});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('dialog',dialog=>dialog.accept());
const state=()=>page.evaluate(()=>window.__mythwroughtTest.fourBiomeProfile());
const settle=()=>page.waitForFunction(()=>
  Number(document.querySelector('#scene')?.dataset.loadedChunks)>=18,undefined,{timeout:120000});
const reload=async()=>{
  const response=await page.reload({waitUntil:'domcontentloaded'});
  assert.ok(response.fromServiceWorker());
  await settle();
};
const cacheInventory=release=>page.evaluate(async release=>{
  const name='mythwrought-m5-shell-'+release;
  if(!await caches.has(name))return [];
  return (await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname).sort();
},release);
const oldSave=()=>page.evaluate(async()=>{
  const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
  const storage=mountainV8Storage(localStorage),slot='mythwrought-v002-world-2026';
  return [storage.getItem(slot),storage.getItem(slot+'-four-biomes-profile-v1')];
});
const mapBytes=()=>page.evaluate(async()=>{
 const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
 const s=mountainV8Storage(localStorage),seed=2026;
 return [s.getItem('mythwrought-exploration-v1-'+seed),s.getItem('mythwrought-navigation00-observations-v1-'+seed)];
});
// Discovery is intentionally monotonic during normal live reloads. Preserve
// every previous exact observation; never require a live map to stop growing.
function assertMapPreserved(before,after){
 assert.equal(before.length,2);assert.equal(after.length,2);
 const [fog0,map0]=before.map(JSON.parse),[fog1,map1]=after.map(JSON.parse);
 for(const fog of [fog0,fog1]){
  assert.equal(fog.version,1);assert.equal(fog.seed,2026);assert.equal(fog.cellSize,4);
  assert.ok(Array.isArray(fog.cells)&&fog.cells.every(c=>typeof c==='string'));
  assert.equal(new Set(fog.cells).size,fog.cells.length);
 }
 for(const map of [map0,map1]){
  assert.equal(map.version,1);assert.equal(map.seed,2026);
  assert.ok(Array.isArray(map.tiles)&&Array.isArray(map.marks));
  assert.ok(map.tiles.every(t=>Array.isArray(t)&&t.length===4&&Number.isInteger(t[0])&&Number.isInteger(t[1])));
  assert.equal(new Set(map.tiles.map(t=>t[0]+','+t[1])).size,map.tiles.length);
 }
 const cells=new Set(fog1.cells),tiles=new Map(map1.tiles.map(t=>[t[0]+','+t[1],t]));
 for(const cell of fog0.cells)assert.ok(cells.has(cell),'Historical fog cell lost: '+cell);
 for(const tile of map0.tiles)assert.deepEqual(tiles.get(tile[0]+','+tile[1]),tile,'Historical observed color/height changed');
 assert.deepEqual(map1.marks,map0.marks,'Unexpected historical landmark changes in this fixture');
}
try{
  await page.addInitScript(()=>{
    const original=crypto.getRandomValues.bind(crypto);
    globalThis.__releaseFixtureSeed=2026;
    crypto.getRandomValues=a=>{
      if(a instanceof Int32Array&&a.length===1){
        a[0]=globalThis.__releaseFixtureSeed;
        return a;
      }
      return original(a);
    };
  });
  await page.goto(origin+'/?production-ui=1',{waitUntil:'domcontentloaded'});
  await settle();
  assert.equal((await state()).generator,priorGenerator);
  assert.equal(await page.evaluate(()=>{
    const game=window.__mythwroughtTest;
    return game.editBiomeCell(450,-80,450,0)&&game.editBiomeCell(450,256,450,3);
  }),true);
  await page.locator('#menu').click();
  await page.locator('#advancedMenu > summary').click();
  await page.locator('#save').click();
  await page.locator('#closeHelp').click();
  // Historical v1 sidecars, injected as a storage migration fixture, not fabricated gameplay evidence.
  await page.evaluate(async()=>{
   const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
   const s=mountainV8Storage(localStorage),seed=2026;
   s.setItem('mythwrought-exploration-v1-'+seed,JSON.stringify({version:1,seed,cellSize:4,cells:['120,120','121,120']}));
   s.setItem('mythwrought-navigation00-observations-v1-'+seed,JSON.stringify({version:1,seed,tiles:[[120,120,'#abcdef',7],[121,120,'#123456',140]],marks:[]}));
  });
  const saved=await oldSave(),historicalMap=await mapBytes();
  assert.ok(historicalMap.every(Boolean));
  assert.ok(saved.every(Boolean));
  assert.ok(JSON.parse(saved[0]).edits.some(row=>row.join(',')==='450,256,450,3'));
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),undefined,{timeout:120000});
  const priorFiles=await cacheInventory(priorRelease);
  assert.ok(priorFiles.length>320);
  await reload();
  assert.equal(await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),priorRelease);
  const settledPriorMap=await mapBytes();
  assertMapPreserved(historicalMap,settledPriorMap);
  console.log('Prior Home Screen shell ready',priorRelease,priorFiles.length);

  // A normal launch boots the old shell first. The game's startup check
  // requests an update, then the next launch uses the activated worker.
  source=candidate;rejectMap=true;
  await page.reload({waitUntil:'domcontentloaded'});
  const failureDeadline=Date.now()+120000;
  while(Date.now()<failureDeadline){
    const gone=await page.evaluate(async name=>{const r=await navigator.serviceWorker.getRegistration();return !await caches.has(name)&&!r?.installing&&!r?.waiting;},'mythwrought-m5-shell-'+GAME_RELEASE);
    if(rejected>0&&gone)break;
    await page.waitForTimeout(400);
  }
  assert.ok(rejected>0,'missing Physics asset was not exercised');
  assert.deepEqual(await cacheInventory(GAME_RELEASE),[]);
  assert.deepEqual(await cacheInventory(priorRelease),priorFiles);
  await context.setOffline(true);await reload();
  assert.equal(await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),priorRelease);
  assert.deepEqual(await oldSave(),saved);
  const rollbackMap=await mapBytes();
  assertMapPreserved(historicalMap,rollbackMap);
  assertMapPreserved(settledPriorMap,rollbackMap);
  console.log('PASS missing map module rolls back to previous-good installed shell');
  await context.setOffline(false);rejectMap=false;
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();}).catch(()=>{});
  // A new script byte starts the install while this launch can still render
  // the previous shell. Wait for the candidate cache, then cold-open it.
  const manifest=JSON.parse(await readFile('nonblock-stage-assets.json','utf8'));
  const entries=Object.entries(manifest.assets).filter(([name])=>
    !['./src/nonblock/stage-offline.mjs','./sw-nonblock-stage.js'].includes(name));
  const deadline=Date.now()+120000;
  let verified=0;
  while(Date.now()<deadline){
    const inventory=await cacheInventory(GAME_RELEASE);
    const workerReady=await page.evaluate(async()=>{
      const r=await navigator.serviceWorker.getRegistration();
      return Boolean(navigator.serviceWorker.controller&&r?.active&&!r.installing&&!r.waiting);
    });
    if(inventory.length===entries.length&&workerReady){
      verified=await page.evaluate(async({release,entries})=>{
        const cache=await caches.open('mythwrought-m5-shell-'+release);
        for(const [name,digest] of entries){
          const hit=await cache.match(new URL(name,location.href));
          if(!hit)throw Error('Missing cached '+name);
          const bytes=await crypto.subtle.digest('SHA-256',await hit.arrayBuffer());
          const hex=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
          if(hex!==digest)throw Error('Cached asset mismatch '+name);
        }
        return entries.length;
      },{release:GAME_RELEASE,entries});
      break;
    }
    await page.waitForTimeout(450);
  }
  assert.equal(verified,entries.length);
  assert.deepEqual(await cacheInventory(priorRelease),priorFiles);
  await context.setOffline(true);
  await reload();
  assert.equal(await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),GAME_RELEASE);
  assert.deepEqual(await oldSave(),saved);
  assert.equal((await state()).generator,priorGenerator);
  const upgradedMap=await mapBytes();
  assertMapPreserved(historicalMap,upgradedMap);
  assertMapPreserved(rollbackMap,upgradedMap);
  console.log('PASS historical fog and observed heights retained');
  console.log('Upgraded same installation and preserved historical edit bytes offline',verified);

  await context.setOffline(false);
  await page.evaluate(()=>{globalThis.__releaseFixtureSeed=180;});
  await page.locator('#menu').click();
  await page.locator('#newWorld').click();
  // The prior release already uses Veilreach. Generator equality alone
  // can resolve against the OLD page while asynchronous admission runs.
  // Require the exact new seed and the newly loaded source before continuing.
  await page.waitForFunction(({generator,seed,release})=>{
    const profile=window.__mythwroughtTest?.fourBiomeProfile();
    return profile?.generator===generator&&profile.seed===seed&&
      document.querySelector('meta[data-mw-release]')?.getAttribute('data-mw-release')===release&&
      document.querySelector('#notice')?.hidden;
  },{generator:VEILREACH_GENERATOR,seed:180,release:GAME_RELEASE},{timeout:120000});
  await settle();
  assert.equal((await state()).seed,180);
  const visible=await page.evaluate(()=>{
    const d=document.querySelector('#scene').dataset;
    return [+d.veilreachDistanceVertices,+d.upperMeshVertices];
  });
  assert.ok(visible[0]>0&&visible[1]===0);
  assert.deepEqual(await oldSave(),saved);
  await context.setOffline(true);
  await reload();
  assert.equal((await state()).generator,VEILREACH_GENERATOR);
  assert.equal((await state()).seed,180);
  assert.equal(await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),GAME_RELEASE);
  assert.deepEqual(await oldSave(),saved);
  assertMapPreserved(upgradedMap,await mapBytes());
  assert.deepEqual(errors,[]);
  console.log('PASS Veilreach from normal New World and offline Home Screen reload',visible);
  const cacheMix=await browser.newContext({viewport:{width:956,height:440},serviceWorkers:'block'});
  const mixedPage=await cacheMix.newPage(),mixedErrors=[];
  mixedPage.on('pageerror',error=>mixedErrors.push(error.message));
  const staleBody=await readFile(resolve(prior,'src/environment-ground.mjs'),'utf8');
  const moduleVersions=[];
  await mixedPage.route('**/src/environment-ground.mjs*',route=>{
    const version=new URL(route.request().url()).searchParams.get('mw-release');
    moduleVersions.push(version);
    return version===GAME_RELEASE?route.continue():route.fulfill({
      body:staleBody,contentType:'text/javascript'
    });
  });
  await mixedPage.goto(origin+'/?production-ui=1',{waitUntil:'domcontentloaded'});
  await mixedPage.waitForFunction(()=>+document.querySelector('#scene')?.dataset.loadedChunks>=18,
    undefined,{timeout:120000});
  assert.ok(moduleVersions.length>0&&moduleVersions.every(version=>version===GAME_RELEASE));
  assert.deepEqual(mixedErrors,[]);
  console.log('PASS original startup with an older unpinned module response available',moduleVersions);
  await cacheMix.close();
}finally{
  await browser.close();
  await new Promise(r=>server.close(r));
}
