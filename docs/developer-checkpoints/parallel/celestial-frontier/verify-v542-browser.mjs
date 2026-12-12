import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

const root=resolve(process.argv[2]);
const offlineOnly=process.argv.includes('--offline-only');
const spec=path=>pathToFileURL(resolve(root,path));
const {FourRegionWorld,fourRegionProfile}=await import(spec('src/manual-biomes/profile-world.mjs'));
const {WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR:generator}=await import(spec('src/environment-ground.mjs'));
const {SELECTED_SEED_KEY,worldSlotKey}=await import(spec('src/seeds.mjs'));
const {V8_STORAGE_PREFIX}=await import(spec('src/manual-biomes/mountain-v8-isolated-storage.mjs'));
const seed=27206;
const world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
const route=world.celestialFrontierArchipelago;
assert.equal(route.id,'lattice-sound');
const {approach,islands,spans}=route;

const report={canonical:'4d68f7ff859b359c6f0b008b8c521e4c959a89c8',
  generator,upper:world.upperSourceProfile,seed,route:route.id,
  scope:'Exact unmodified canonical v542 source on loopback, software WebGL, one setup at the original dry launch',
  approach,crossings:[],errors:[],requestsFailed:[]};
const mime={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript',
  '.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png',
  '.webp':'image/webp'};
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    const file=resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
    if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
    const payload=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'}).end(payload);
  }catch(error){res.writeHead(error.code==='ENOENT'?404:500).end();}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:640,height:300},hasTouch:true,isMobile:true});
const page=await context.newPage();
report.browser=browser.version();
page.setDefaultTimeout(70000);
page.on('pageerror',error=>report.errors.push(error.message));
page.on('requestfailed',req=>{
  if(report.requestsFailed.length<30)report.requestsFailed.push([req.url().replace(origin,''),req.failure()?.errorText]);
});
page.on('dialog',dialog=>dialog.accept());
const mark=stage=>{report.stage=stage;console.log(stage);};
const wait=(predicate,arg)=>page.waitForFunction(predicate,arg,{timeout:90000,polling:25});
const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
async function walk(axis,target){
  const initial=await pose(),sign=Math.sign(target-initial[axis]);
  if(Math.abs(target-initial[axis])<.06)return initial;
  const yaw=axis==='x'?Math.PI/2*sign:sign>0?0:Math.PI;
  await page.evaluate(turn=>window.__mythwroughtTest.setOrientation(turn,0),yaw);
  await page.keyboard.down('w');
  try{
    await page.evaluate(({axis,target,sign})=>new Promise((resolve,reject)=>{
      const deadline=performance.now()+60000;
      function sample(){
        const position=window.__mythwroughtTest.m5ObservedPose();
        if(sign*(position[axis]-target)>=-.035){
          document.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW',bubbles:true}));
          resolve();
        }else if(performance.now()>=deadline){
          reject(new Error('Survival walk did not reach '+axis+'/'+target+' at '+JSON.stringify(position)));
        }else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }),{axis,target,sign});
  }finally{await page.keyboard.up('w');}
  const after=await pose();
  assert.equal(after.creative,false);
  assert.ok(Math.abs(after[axis]-target)<.65,JSON.stringify({axis,target,after}));
  return after;
}
const oldKey=worldSlotKey(179),oldSave=JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]});
const slotKey=V8_STORAGE_PREFIX+worldSlotKey(seed);

try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },{selection:SELECTED_SEED_KEY,key:oldKey,save:oldSave});
  mark('Create the rehearsal profile from the stock seed control');
  await page.goto(origin+'/?alpha-preview&frontier-qualification=lattice-wildlife');
  await wait(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene').dataset.loadedChunks)>=15);
  await page.locator('#menu').click();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').click();
  await wait(id=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===id,generator);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  report.release=await page.locator('meta[name=mythwrought-release]').getAttribute('content');
  if(!offlineOnly){
  await page.locator('#menu').click();
  await page.locator('#skySetDay').click();
  await page.evaluate(({x,z,lower})=>window.__mythwroughtTest.teleportCave(Math.floor(x),lower,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),approach);
  const close=page.locator('#closeHelp');
  if(await close.isVisible())await close.click();
  await page.locator('#scene').focus();
  await wait(()=>document.querySelector('#status').textContent.includes('Jump to ascend'));
  await page.evaluate(()=>{
    const draw=document.querySelector('#scene');
    window.frontierSamples=[];
    window.frontierMaxActorDraws=0;
    let previous;
    function sample(now){
      const frame=draw.dataset.renderedFrames;
      if(frame!==previous&&window.frontierSamples.length<15000){
        previous=frame;
        window.frontierMaxActorDraws=Math.max(window.frontierMaxActorDraws,Number(draw.dataset.mobDrawCalls??0));
        window.frontierSamples.push([now,+draw.dataset.loadedChunks,+draw.dataset.upperGpuOwners,+draw.dataset.upperGpuBytes]);
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  mark('Ascend from the native dry lift');
  await page.keyboard.press('Space');
  await wait(upper=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-upper)<.035,approach.upper);
  report.ascent=await pose();
  report.release=await page.locator('meta[name=mythwrought-release]').getAttribute('content');
  await walk('x',islands[0].x+.5);
  const actor=await wait(()=>window.__mythwroughtTest.latticeWildlife()?.grounded?
    window.__mythwroughtTest.latticeWildlife():null).then(handle=>handle.jsonValue());
  assert.equal(actor.species.id,'frontier-verdant-driftstilt');
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x,y+.65,z),actor.position);
  await wait(()=>Number(document.querySelector('#scene').dataset.mobDrawCalls)>0);
  report.actor={species:actor.species.id,origin:actor.origin};
  let previous=islands[0];
  for(const index of [1,4,1,2,5,4,3,0]){
    const next=islands[index];
    const span=spans.find(row=>row.from===previous.id&&row.to===next.id||row.from===next.id&&row.to===previous.id);
    assert.ok(span,next.id);
    mark('Cross the native span to '+next.id);
    await walk(span.axis,next[span.axis]+.5);
    await wait(floor=>{
      const p=window.__mythwroughtTest.m5ObservedPose();
      return p.onGround&&Math.abs(p.feet-floor-1)<.035;
    },next.floor);
    report.crossings.push({from:previous.id,to:next.id,pose:await pose()});
    previous=next;
  }
  mark('Return through the archipelago downwind');
  await walk('x',approach.x-.05);
  if(Math.abs((await pose()).x-approach.x)>.29)await walk('x',approach.x+.02);
  await page.keyboard.press('Space');
  await wait(lower=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&Math.abs(p.feet-lower)<.035;
  },approach.lower);
  report.returned=await pose();
  assert.equal(new Set(report.crossings.map(row=>[row.from,row.to].sort().join("/"))).size,7);

  report.performance=await page.evaluate(()=>{
    const samples=window.frontierSamples;
    const deltas=samples.slice(1).map((row,index)=>row[0]-samples[index][0]);
    const sorted=[...deltas].sort((a,b)=>a-b);
    const select=p=>sorted[Math.floor((sorted.length-1)*p)];
    const max=index=>Math.max(...samples.map(row=>row[index]));
    return {frames:samples.length,measuredFps:1000*deltas.length/(samples.at(-1)[0]-samples[0][0]),
      p50:select(.5),p95:select(.95),p99:select(.99),worst:sorted.at(-1),owners:max(1),upperOwners:max(2),upperBytes:max(3),actorDraws:window.frontierMaxActorDraws};
  });
  const caps=report.performance;
  assert.ok(caps.frames>60&&caps.owners<=25&&caps.upperOwners>0&&caps.upperOwners<=8&&caps.upperBytes<=7077888&&caps.actorDraws>0);
  }
  mark('Save and recover both slots from the installed worker');
  if(!await page.locator('#advancedMenu').isVisible())await page.locator('#menu').click();
  if(!await page.locator('#advancedMenu').evaluate(menu=>menu.open))await page.locator('#advancedMenu summary').click();
  await page.locator('#save').click();
  report.saveHealth=await page.locator('#saveHealth').textContent();
  const liveSlot=await page.evaluate(key=>localStorage.getItem(key),slotKey);
  assert.ok(liveSlot,report.saveHealth);
  await context.setOffline(true);
  const response=await page.reload({waitUntil:'domcontentloaded',timeout:90000});
  assert.equal(response.fromServiceWorker(),true);
  await wait(id=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===id,generator);
  const nativeCell=[islands[4].x,islands[4].floor,islands[4].z];
  assert.equal(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),nativeCell),world.get(...nativeCell));
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),slotKey),liveSlot);
  assert.deepEqual(report.errors,[]);
  assert.equal(report.release,'20261212-lattice-native-wildlife-rc1');
  report.offline=true;
  report.pass=true;
}finally{
  await writeFile(resolve(process.env.FRONTIER_EVIDENCE_DIR??'.',offlineOnly?'v542-exact-offline.json':'v542-exact-frame-and-offline.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
  await new Promise(done=>server.close(done));
}
