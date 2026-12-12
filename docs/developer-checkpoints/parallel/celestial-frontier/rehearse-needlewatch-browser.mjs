import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';


const root=resolve(process.argv[2]);
const {chromium}=createRequire(resolve(root,'package.json'))('playwright');
const seed=Number(process.argv[3]??27206);
const offlineOnly=process.argv.includes('--offline-only');
const spec=relative=>pathToFileURL(resolve(root,relative));
const {FourRegionWorld,fourRegionProfile}=await import(spec('src/manual-biomes/profile-world.mjs'));
const {WORLD_ASCENSION_NEEDLEWATCH_REHEARSAL_GENERATOR:generator}=await import(spec('src/environment-ground.mjs'));
const {windcutVent}=await import(spec('src/veilreach-expansion/windcut-lift.mjs'));
const {SELECTED_SEED_KEY,worldSlotKey}=await import(spec('src/seeds.mjs'));
const begin=performance.now();
const world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
const nativeStartupMs=Math.round(performance.now()-begin);
const gate=world.celestialFrontierGate,vent=windcutVent(gate);
const {ravine,site}= {ravine:world.celestialFrontierRavine,site:world.generatedDungeonSite};
assert.ok(gate&&ravine&&site);
const timing={nativeStartupMs};
const report={base:'5247b1abe71fd68cd8cbbe7127701ea63dedb3e0',frontier:'ca5d4107422fe5cd021719e3b38d614fe72ce0c0',seed,generator,scope:'disposable loopback integration rehearsal with one Windcut sill position fixture',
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
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:150000,polling:50});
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
  step('Open the Needlewatch rehearsal');
  await page.goto(origin+'/?alpha-preview&frontier-qualification=needlewatch-rehearsal');
  await wait(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene').dataset.loadedChunks)>=15);
  await page.locator('#menu').click();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').click();
  await wait(generator=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===generator,generator);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'),'needlewatch-local-rehearsal');
  const {relay,vault,needlewalk}=world.rehearsalNeedlewatch;
  assert.ok(relay&&vault&&needlewalk);
  report.site={relay:relay.entrance,vault:vault.hiddenDoor,needlewalk};
  await page.locator('#menu').click();
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,y,z),[gate.x,gate.floor+1,gate.z]);
  await page.locator('#closeHelp').click();
  await wait(()=>window.__mythwroughtTest.flightInfo().resident);
  await page.locator('#scene').focus();
  await page.evaluate(()=>{
    window.needlewatchFrames=[];
    const draw=document.querySelector('#scene');
    let last='';
    function sample(){
      if(draw.dataset.renderedFrames!==last&&window.needlewatchFrames.length<10000){
        last=draw.dataset.renderedFrames;
        window.needlewatchFrames.push([+draw.dataset.loadedChunks,+draw.dataset.upperGpuOwners,+draw.dataset.upperGpuBytes]);
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });

  step('Walk from Windcut across the Needlewalk span');
  report.crossing=await walk('x',needlewalk.x+.6,-Math.PI/2);
  assert.ok(report.crossing.onGround&&Math.abs(report.crossing.feet-gate.floor-1)<.04);
  await walk('x',relay.entrance[0]+.65,-Math.PI/2);
  step('Enter the supported Relay');
  report.relay=await walk('z',relay.entrance[2]-1.45,Math.PI);
  assert.ok(report.relay.onGround&&Math.abs(report.relay.feet-relay.entrance[1])<.04);
  await walk('z',needlewalk.z+.37,0);
  await walk('x',needlewalk.x+.34,Math.PI/2);
  step('Descend into the native Survey Vault');
  await walk('z',needlewalk.z+7.2,0);
  await wait(feet=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&Math.abs(p.feet-feet)<.04;
  },needlewalk.floor-4);
  report.vault=await pose();
  assert.notEqual(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),vault.hiddenDoor),0);
  await walk('z',needlewalk.z+.46,Math.PI);
  await wait(feet=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-feet)<.03,needlewalk.floor+1);
  report.returned=await pose();
  report.stream=await page.evaluate(()=>{
    const records=window.needlewatchFrames;
    return {frames:records.length,owners:Math.max(...records.map(r=>r[0])),
      upper:Math.max(...records.map(r=>r[1])),upperBytes:Math.max(...records.map(r=>r[2]))};
  });
  assert.ok(report.stream.frames>60&&report.stream.owners<=25&&report.stream.upper>0&&
    report.stream.upper<=8&&report.stream.upperBytes<=7077888);

  step('Save, reopen offline and check the sealed stone and prior world slot');
  await page.locator('#menu').click();
  if(!await page.locator('#advancedMenu').evaluate(menu=>menu.open))await page.locator('#advancedMenu summary').click();
  await page.locator('#save').click();
  await context.setOffline(true);
  const response=await page.reload({waitUntil:'domcontentloaded'});
  assert.ok(response.fromServiceWorker());
  await wait(g=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===g,generator);
  assert.notEqual(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),vault.hiddenDoor),0);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
  assert.deepEqual(report.errors,[]);
  report.pass=true;
  report.offline=true;
}finally{
  await writeFile(resolve(process.env.FRONTIER_EVIDENCE_DIR??'.','needlewatch-browser-rehearsal.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
  await new Promise(r=>server.close(r));
}