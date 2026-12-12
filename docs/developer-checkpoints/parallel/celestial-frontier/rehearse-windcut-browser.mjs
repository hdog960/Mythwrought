import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';


const root=resolve(process.argv[2]);
const {chromium}=createRequire(resolve(root,'package.json'))('playwright');
const seed=Number(process.argv[3]??27070);
const offlineOnly=process.argv.includes('--offline-only');
const spec=relative=>pathToFileURL(resolve(root,relative));
const {FourRegionWorld,fourRegionProfile}=await import(spec('src/manual-biomes/profile-world.mjs'));
const {WORLD_ASCENSION_FRONTIER_REHEARSAL_GENERATOR:generator}=await import(spec('src/environment-ground.mjs'));
const {windcutVent}=await import(spec('src/veilreach-expansion/windcut-lift.mjs'));
const {SELECTED_SEED_KEY,worldSlotKey}=await import(spec('src/seeds.mjs'));
const begin=performance.now();
const world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
const nativeStartupMs=Math.round(performance.now()-begin);
const gate=world.celestialFrontierGate,vent=windcutVent(gate);
const {ravine,site}= {ravine:world.celestialFrontierRavine,site:world.generatedDungeonSite};
assert.ok(gate&&ravine&&site);
const timing={nativeStartupMs};
const report={base:'b047197df057a33638982b5134b74cea58fa41ac',seed,generator,scope:'disposable loopback integration rehearsal with one surface position fixture',
  gate,ravine,socket:site.socket,connection:site.connection,timing,errors:[],failures:[]};
const mime={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json',
  '.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    const file=resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
    if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
    const data=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'}).end(data);
  }catch(error){res.writeHead(error.code==='ENOENT'?404:500).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-gl=angle',
  '--use-angle=swiftshader','--enable-unsafe-swiftshader']});
report.browser=browser.version();
const context=await browser.newContext({viewport:{width:640,height:300},hasTouch:true,isMobile:true});
const page=await context.newPage();
page.setDefaultTimeout(45000);
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:100000,polling:50});
const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
const marker=page.locator('#navLandmarkList option[value="windcut-updraft"]');
const oldKey=worldSlotKey(179),oldSave=JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]});
page.on('pageerror',error=>report.errors.push(error.message));
page.on('requestfailed',req=>{if(report.failures.length<24)report.failures.push([req.url().replace(origin,''),req.failure()?.errorText]);});
page.on('dialog',dialog=>dialog.accept());
const step=stage=>{report.stage=stage; console.log(stage);};

async function walk(axis,target,yaw,key='w'){
  const before=await pose();
  const sign=Math.sign(target-before[axis]);
  await page.evaluate(yaw=>window.__mythwroughtTest.setOrientation(yaw,0),yaw);
  await page.keyboard.down(key);
  try{
    await wait(({axis,target,sign})=>sign*(window.__mythwroughtTest.m5ObservedPose()[axis]-target)>=0,{axis,target,sign});
  }finally{await page.keyboard.up(key);}
  const end=await pose();
  assert.equal(end.creative,false);
  assert.ok(Math.abs(end[axis]-target)<.55,JSON.stringify({axis,target,end}));
  return end;
}

try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },{selection:SELECTED_SEED_KEY,key:oldKey,save:oldSave});
  step('Open the stock loopback app');
  await page.goto(origin+'/?alpha-preview&frontier-qualification=survey-rehearsal');
  await wait(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene').dataset.loadedChunks)>=15);
  step('Create the new profile using the ordinary seed control');
  await page.locator('#menu').click();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').click();
  await wait(generator=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator,generator);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'),'frontier-local-survey-rehearsal');

  step('Stand on the surveyed launch and open the ordinary map');
  await page.locator('#menu').click();
  await page.evaluate(({x,z,lower})=>{
    const g=window.__mythwroughtTest;
    g.teleportCave(Math.floor(x),lower,Math.floor(z),{offsetZ:z-Math.floor(z)});
    g.setOrientation(0,0);
  },{...vent,lower:gate.launch});
  await page.locator('#closeHelp').click();
  await wait(()=>document.querySelector('#status').textContent.includes('Jump to ascend'));
  const frames=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
  await wait(f=>Number(document.querySelector('#scene').dataset.renderedFrames)>f+30,frames);
  await page.locator('#miniMapButton').click();
  assert.equal(await marker.textContent({timeout:10000}),'Windcut Updraft');
  await page.locator('#closeExploration').click();

  if(!offlineOnly){
  step('Climb and walk Windcut Hollow on the stock controller');
  await page.locator('#scene').focus();
  await page.keyboard.press('Space');
  await wait(upper=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-upper)<.012,vent.upper);
  await walk('z',gate.z-6.65,0);
  await walk('x',gate.x+15.35,Math.PI/2);
  report.chamber=await walk('z',gate.z+6.35,0);
  assert.ok(report.chamber.onGround&&Math.abs(report.chamber.feet-gate.floor-1)<.04);
  assert.equal(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),[gate.x+15,gate.floor+2,gate.z]),0);
  await walk('x',gate.x+.63,-Math.PI/2);
  report.exit=await walk('z',vent.z+.16,Math.PI);
  await page.keyboard.press('Space');
  await wait(lower=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&Math.abs(p.feet-lower)<.03;
  },gate.launch);
  report.returned=await pose();
  report.stream=await page.locator('#scene').evaluate(e=>Object.fromEntries(['loadedChunks','upperGpuOwners','upperGpuBytes']
    .map(key=>[key,Number(e.dataset[key])])));
  assert.ok(report.stream.loadedChunks<=25&&report.stream.upperGpuOwners<=8&&report.stream.upperGpuBytes<=7077888);

  }
  step('Reopen offline and verify the landmark and prior slot');
  await page.locator('#menu').click();
  if(!await page.locator('#advancedMenu').evaluate(menu=>menu.open))await page.locator('#advancedMenu summary').click();
  await page.locator('#save').click();
  await context.setOffline(true);
  const response=await page.reload({waitUntil:'domcontentloaded'});
  assert.ok(response.fromServiceWorker());
  await wait(g=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===g,generator);
  await page.locator('#miniMapButton').click();
  assert.equal(await marker.textContent({timeout:10000}),'Windcut Updraft');
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
  assert.deepEqual(report.errors,[]);
  report.offline=true;
  report.priorSlotByteEqual=true;
  report.marker='Windcut Updraft';
  report.pass=true;
}finally{
  await writeFile(resolve(process.env.FRONTIER_EVIDENCE_DIR??'.','frontier-browser-rehearsal-'+seed+(offlineOnly?'-offline':'')+'.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
  await new Promise(r=>server.close(r));
}
