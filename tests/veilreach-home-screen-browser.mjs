// Serve the current candidate and the exact preceding app in one installation.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,extname,join,sep} from 'node:path';
import {createRequire} from 'node:module';
import {GAME_RELEASE} from '../src/app-update.mjs';
import {VEILREACH_GENERATOR,VEILREACH_V1_GENERATOR,M8_MOUNTAIN_GENERATOR,WORLD_ASCENSION_PEAKS_GENERATOR,
  WORLD_ASCENSION_LOWEST_STAIR_GENERATOR,WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR} from '../src/environment-ground.mjs';

const {chromium,webkit}=createRequire(import.meta.url)('playwright');

assert.ok(process.env.VEILREACH_PREVIOUS_ROOT,'Exact previous app checkout is required');
const prior=resolve(process.env.VEILREACH_PREVIOUS_ROOT);
const candidate=process.cwd();
const upgradeOnly=process.argv.includes('--upgrade-only');
const webkitUpgrade=process.argv.includes('--webkit');
const completeOnly=process.argv.includes('--complete-only');
const deviceReport=process.argv.includes('--device-report');
const rotatedSave=process.argv.includes('--rotated-save');
assert.ok(!rotatedSave||upgradeOnly&&!deviceReport,'Use --rotated-save with the isolated installed upgrade scope');
assert.ok(!webkitUpgrade||upgradeOnly,'Use --webkit with --upgrade-only for the installed upgrade rehearsal');
const withheldAssetOption=process.argv.find(arg=>arg.startsWith('--withhold-asset='));
assert.ok(!completeOnly||upgradeOnly&&!withheldAssetOption,'Use --complete-only with --upgrade-only and no withheld asset');
const withheldAsset=withheldAssetOption?.slice('--withhold-asset='.length) ?? 'src/veilreach/native-volume-mounted.mjs';
const manifest=JSON.parse(await readFile('nonblock-stage-assets.json','utf8'));
const entries=Object.entries(manifest.assets).filter(([name])=>
  !['./src/nonblock/stage-offline.mjs','./sw-nonblock-stage.js'].includes(name));
assert.ok(completeOnly||entries.some(([name])=>name==='./'+withheldAsset),'Withhold an asset from the installed shell');
const marker=html=>html.match(/data-mw-release="([^"]+)"/)?.[1];
const priorRelease=marker(await readFile(resolve(prior,'index.html'),'utf8'));
assert.ok(priorRelease&&priorRelease!==GAME_RELEASE);
const priorGenerator=rotatedSave?WORLD_ASCENSION_LOWEST_STAIR_GENERATOR:
  priorRelease==='20261129-veilreach-corrective-v2'?VEILREACH_GENERATOR:
  ['20261127-veilreach-v1','20261128-veilreach-launch-v2',
  '20261128-unified-veilreach-v2','20261128-minimap-flight-v1','20261128-physics-v1'].includes(priorRelease)?VEILREACH_V1_GENERATOR:M8_MOUNTAIN_GENERATOR;
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript',
  '.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json',
  '.svg':'image/svg+xml','.png':'image/png'};
const scope='/Mythwrought/';
let source=prior,withholdCandidateAsset=false,withheldRequests=0;
let originDisconnected=false;
const retryRequests={ worker:0, assets:0, missing:[] };
const offlineRequests=new Set();
const server=createServer(async(req,res)=>{
  if(originDisconnected){
    if(offlineRequests.size<30)offlineRequests.add(req.url);
    return req.socket.destroy();
  }
  let retriedAsset=null;
  try{
    const url=new URL(req.url,'http://localhost'),pathname=url.pathname;
    if(!pathname.startsWith(scope))return res.writeHead(404).end();
    const path=decodeURIComponent(pathname.slice(scope.length));
    if(source===candidate&&withholdCandidateAsset&&path===withheldAsset){
      withheldRequests++;
      return res.writeHead(404).end();
    }
    if(source===candidate&&!withholdCandidateAsset){
      if(path==='sw-m5.js')retryRequests.worker++;
      if(url.searchParams.has('mw-cache-install')){retryRequests.assets++;retriedAsset=path;}
    }
    const file=resolve(source,path||'index.html');
    if(!file.startsWith(source+sep))return res.writeHead(404).end();
    const bytes=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream',
      'Cache-Control':'no-store'}).end(bytes);
  }catch{
    if(retriedAsset)retryRequests.missing.push(retriedAsset);
    res.writeHead(404).end();
  }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const appUrl='http://127.0.0.1:'+server.address().port+scope+'?production-ui=1';
const browser=webkitUpgrade?null:await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--enable-webgl','--use-gl=angle',
  '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const screen={viewport:{width:956,height:440},isMobile:true,hasTouch:true};
const webkitProfile=webkitUpgrade?await mkdtemp(join(tmpdir(),'mythwrought-installed-webkit-')):null;
const context=webkitProfile?await webkit.launchPersistentContext(webkitProfile,{...screen,
  executablePath:process.env.WEBKIT_EXECUTABLE_PATH||undefined}):await browser.newContext(screen);
const page=context.pages()[0]??await context.newPage(),errors=[];
const failedRequests=new Set(),browserErrors=new Set();
page.on('pageerror',e=>errors.push(e.message));
page.on('requestfailed',request=>{
  if(failedRequests.size<30)failedRequests.add(request.url()+' '+request.failure()?.errorText);
});
page.on('console',message=>{
  if(message.type()==='error'&&browserErrors.size<15)browserErrors.add(message.text());
});
page.on('dialog',dialog=>dialog.accept());
const state=()=>page.evaluate(()=>window.__mythwroughtTest.fourBiomeProfile());
const settle=()=>page.waitForFunction(()=>
  Number(document.querySelector('#scene')?.dataset.loadedChunks)>=18,undefined,{timeout:120000});
async function setOffline(value){
  if(webkitUpgrade){
    // WPE automation's offline setting blocks service-worker navigations.
    // Disconnect the HTTP origin so WebKit still dispatches the fetch event.
    originDisconnected=value;
    if(value)assert.equal(await page.evaluate(async()=>{
      try{await fetch('/offline-origin-probe',{cache:'no-store'});return false;}
      catch{return true;}
    }),true);
  }else await context.setOffline(value);
}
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
const isolatedSave=seed=>page.evaluate(async seed=>{
  const storageUrl=new URL('./src/manual-biomes/mountain-v8-isolated-storage.mjs',location.href);
  const {mountainV8Storage}=await import(storageUrl.href);
  const storage=mountainV8Storage(localStorage),slot='mythwrought-v002-world-'+seed;
  return [storage.getItem(slot),storage.getItem(slot+'-four-biomes-profile-v1')];
},seed);
const oldSave=()=>isolatedSave(2026);
async function readRotatedSave(){
  const seed=181,generator=WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR;
  await page.waitForFunction(({seed,generator})=>{
    const profile=window.__mythwroughtTest?.fourBiomeProfile();
    return profile?.seed===seed&&profile.generator===generator&&document.querySelector('#notice').hidden;
  },{seed,generator},{timeout:150000});
  const source=await page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsSource());
  assert.deepEqual([source.id,source.graph,source.socket],['fd:v1:181:0:0','fd1:82607a89532faf29',[457,-173,380]]);
  const bytes=await isolatedSave(seed);
  assert.ok(bytes.every(Boolean));
  return {source,bytes};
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
  await page.goto(appUrl,{waitUntil:'domcontentloaded'});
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
  const saved=await oldSave();
  assert.ok(saved.every(Boolean));
  assert.ok(JSON.parse(saved[0]).edits.some(row=>row.join(',')==='450,256,450,3'));
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),undefined,{timeout:120000});
  const priorFiles=await cacheInventory(priorRelease);
  assert.ok(priorFiles.length>320);
  await reload();
  assert.equal(await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),priorRelease);
  assert.deepEqual(await oldSave(),saved,'Historical save after online reload of the previous app');
  console.log('Prior Home Screen shell ready',priorRelease,priorFiles.length);

  let rotated;
  if(rotatedSave){
    await page.goto(appUrl+'&alpha-preview',{waitUntil:'domcontentloaded'});
    await settle();
    await page.locator('#menu').click();
    await page.locator('#seedInput').fill('181');
    await page.locator('#switchWorld').click();
    rotated=await readRotatedSave();
  }

  source=candidate;
  if(!completeOnly){
    // An incomplete package must preserve the previous-good shell.
    withholdCandidateAsset=true;
    await page.reload({waitUntil:'domcontentloaded'});
    const failureDeadline=Date.now()+120000;
    while(Date.now()<failureDeadline){
      const retained=await page.evaluate(async release=>{
        const worker=await navigator.serviceWorker.getRegistration();
        return !await caches.has('mythwrought-m5-shell-'+release)&&!worker?.installing&&!worker?.waiting;
      },GAME_RELEASE);
      if(withheldRequests&&retained)break;
      await page.waitForTimeout(450);
    }
    assert.ok(withheldRequests>0,'The deliberately withheld asset was requested: '+withheldAsset);
    assert.deepEqual(await cacheInventory(GAME_RELEASE),[]);
    assert.deepEqual(await cacheInventory(priorRelease),priorFiles);
    assert.deepEqual(await oldSave(),saved,'Historical save after refusing the incomplete install');
    await setOffline(true);
    await reload();
    assert.equal(await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),priorRelease);
    assert.deepEqual(await oldSave(),saved,'Historical save after offline fallback to the previous app');
    if(rotated)assert.deepEqual(await readRotatedSave(),rotated,'Rotated save after offline fallback');
    console.log('PASS missing candidate dependency preserves the previous offline installation',withheldAsset);
    withholdCandidateAsset=false;
    await setOffline(false);
  }

  // An ordinary online reopen checks for the complete package on this install.
  await page.reload({waitUntil:'domcontentloaded'});
  // Request an online update from the existing registration. Chromium can
  // suppress a repeated implicit check after reload.
  await page.evaluate(async()=>{
    const worker=await navigator.serviceWorker.getRegistration();
    if(!worker)throw Error('Previous Home Screen registration was lost');
    if(!worker.installing&&!worker.waiting)await worker.update();
  });
  // A new script byte starts the install while this launch can still render
  // the previous shell. Wait for the candidate cache, then cold-open it.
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
  assert.equal(verified,entries.length,JSON.stringify(retryRequests));
  assert.deepEqual(await cacheInventory(priorRelease),priorFiles);
  await setOffline(true);
  await reload();
  assert.equal(await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),GAME_RELEASE);
  assert.deepEqual(await oldSave(),saved);
  assert.equal((await state()).generator,rotated?WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR:priorGenerator);
  if(rotated)assert.deepEqual(await readRotatedSave(),rotated,'Rotated save after complete offline upgrade');
  console.log('Upgraded same installation and preserved historical edit bytes offline',verified);
  if(deviceReport){
    await page.locator('#menu').click();
    await page.locator('#advancedMenu > summary').click();
    assert.equal(await page.locator('#gameBuild').textContent(),'Build '+GAME_RELEASE);
    await page.locator('#runAudit').click();
    await page.waitForFunction(()=>document.querySelector('#auditReport')?.value.length>0);
    const report=(await page.locator('#auditReport').inputValue()).split('\n');
    assert.ok(report.includes('Build '+GAME_RELEASE));
    assert.ok(report.includes('World 2026 · '+priorGenerator));
    assert.ok(report.some(line=>line.startsWith('Save check: Current world matches stored edits')));
    assert.deepEqual(await oldSave(),saved);
  }

  assert.deepEqual(errors,[]);
  if(upgradeOnly){
    const version=(browser??context.browser())?.version()??await page.evaluate(()=>navigator.userAgent);
    console.log(JSON.stringify({priorRelease,release:GAME_RELEASE,[webkitUpgrade?'webkit':'chromium']:version,
      ...(webkitProfile?{persistentWebKitProfile:true}:{}),
      ...(withheldAssetOption?{withheldAsset}:{}),
      ...(deviceReport?{offlineDeviceReportMatchedBuildAndWorld:true}:{}),
      ...(rotated?{rotatedSeed:181,rotatedProfilePreserved:true,originalRotatedDungeon:rotated.source}:{}),
      historicalGenerator:priorGenerator,retainedPreviousAssets:priorFiles.length,verifiedCandidateAssets:verified,
      ...(!completeOnly?{incompleteCandidateRefused:true,previousColdOfflineBoot:true}:{}),
      updatedColdOfflineBoot:true,historicalBytesPreserved:true}));
  }else await verifyNewWorldAndMixedModules(saved);
}catch(error){
  try{
    console.error('Home Screen failure state',await page.evaluate(()=>{
      const scene=document.querySelector('#scene')?.dataset;
      const saveKeys=Object.keys(localStorage).filter(key=>key.includes('mythwrought')&&key.includes('2026')).sort();
      return { profile:window.__mythwroughtTest?.fourBiomeProfile(), release:document.querySelector('[data-mw-release]')?.getAttribute('data-mw-release'),
        distanceVertices:scene?.veilreachDistanceVertices, nativeRenderer:scene?.veilreachMounted, pendingChunks:scene?.pendingChunks,
        notice:document.querySelector('#notice:not([hidden])')?.textContent, saveKeys };
    }),{errors,failedRequests:[...failedRequests],offlineRequests:[...offlineRequests],browserErrors:[...browserErrors]});
  }catch{}
  throw error;
}finally{
  if(browser)await browser.close();
  else await context.close();
  if(webkitProfile)await rm(webkitProfile,{recursive:true,force:true});
  await new Promise(r=>server.close(r));
}

async function verifyNewWorldAndMixedModules(saved){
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
  },{generator:WORLD_ASCENSION_PEAKS_GENERATOR,seed:180,release:GAME_RELEASE},{timeout:120000});
  await settle();
  assert.equal((await state()).seed,180);
  // The native renderer culls the sky behind the stock spawn camera.
  // Aim the local acceptance camera at the inherited seed-180 crown.
  await page.evaluate(()=>window.__mythwroughtTest.aimAt(57,105,39));
  await page.waitForFunction(()=>+document.querySelector('#scene')?.dataset.veilreachDistanceVertices>0,
    undefined,{timeout:120000});
  const visible=await page.evaluate(()=>{
    const d=document.querySelector('#scene').dataset;
    return [+d.veilreachDistanceVertices,+d.upperMeshVertices];
  });
  assert.ok(visible[0]>0&&visible[1]===0);
  assert.deepEqual(await oldSave(),saved);
  await context.setOffline(true);
  await reload();
  assert.equal((await state()).generator,WORLD_ASCENSION_PEAKS_GENERATOR);
  assert.equal((await state()).seed,180);
  assert.equal(await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),GAME_RELEASE);
  await page.waitForFunction(()=>{
    const mounted=JSON.parse(document.querySelector('#scene')?.dataset.veilreachMounted??'null');
    return mounted?.mode==='native-v2'&&mounted.drawable&&mounted.allocatedBytes<=884736;
  },undefined,{timeout:120000});
  assert.deepEqual(await oldSave(),saved);
  assert.deepEqual(errors,[]);
  console.log('PASS World Ascension from normal New World and offline Home Screen reload',visible);

  // Move the local test camera onto the generated entrance's retained floor
  // so the offline game selects and uploads its own resident sections.
  assert.equal(await page.evaluate(()=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(85,-3,144);
    return game.block(66,6,151);
  }),0);
  await page.waitForFunction(()=>{
    const d=document.querySelector('#scene').dataset;
    return d.chunkCenter?.includes('|0,-1|cave:')&&Number(d.loadedChunks)===25;
  },undefined,{timeout:120000});
  assert.deepEqual(await oldSave(),saved);
  assert.deepEqual(errors,[]);
  console.log('PASS generated Underworld cave seam streams offline with 25 owners');

  const ice=[119,5,347],water=[119,4,347];
  const pond=()=>page.evaluate(({ice,water})=>{
    const game=window.__mythwroughtTest;
    return [game.block(...ice),game.block(...water)];
  },{ice,water});
  await page.evaluate(ice=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(ice[0],ice[1]+1,ice[2]);
    game.aimAt(...ice);
  },ice);
  await page.waitForFunction(key=>document.querySelector('#scene').dataset.targetBlock===key,ice.join(','));
  assert.deepEqual(await pond(),[275,76]);
  await page.locator('#dig').tap();
  await page.waitForFunction(ice=>window.__mythwroughtTest.block(...ice)===0,ice);
  assert.deepEqual(await pond(),[0,76]);
  await page.locator('#menu').click();
  await page.locator('#advancedMenu > summary').click();
  await page.locator('#save').click();
  await reload();
  assert.deepEqual(await pond(),[0,76]);
  assert.deepEqual(await oldSave(),saved);
  assert.deepEqual(errors,[]);
  console.log('PASS original Mine control exposes natural pond water and saves the edit offline');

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
  await mixedPage.goto(appUrl,{waitUntil:'domcontentloaded'});
  await mixedPage.waitForFunction(()=>+document.querySelector('#scene')?.dataset.loadedChunks>=18,
    undefined,{timeout:120000});
  assert.ok(moduleVersions.length>0&&moduleVersions.every(version=>version===GAME_RELEASE));
  assert.deepEqual(mixedErrors,[]);
  console.log('PASS original startup with an older unpinned module response available',moduleVersions);
  await cacheMix.close();
}
