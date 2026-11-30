// Actual original game loop / streaming / meshing / sky / camera, served on a
// fresh loopback origin. ONLY the startup world is substituted, read-only.
// No production source modification, save profile, UI button or vista owner.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import path from 'node:path';
import {mountRegionalPeaks,mountReleasedPeaks} from './shattered-peaks-fixture-source.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const measure=process.argv.includes('--performance');
const flight=process.argv.includes('--flight');
const ascentMode=process.argv.includes('--forgotten-ascent'), ridgeMode=process.argv.includes('--ground-route');
const brokenMode=process.argv.includes('--broken-stair');
const shrineMode=process.argv.includes('--skyward-shrine');
const crossingMode=process.argv.includes('--heavens-crossing');
const cathedralMode=process.argv.includes('--glass-cathedral');
const hallMode=process.argv.includes('--echoing-hall');
const crownMode=process.argv.includes('--obsidian-crown');
const sanctuaryMode=process.argv.includes('--crystal-sanctuary');
const stoneVaultMode=process.argv.includes('--vault-of-stone');
const scopedLandmark=cathedralMode||hallMode||crownMode||sanctuaryMode||stoneVaultMode;
const groundRoute=ascentMode||ridgeMode||brokenMode||shrineMode||crossingMode||scopedLandmark;
assert.ok([measure,flight,ascentMode,ridgeMode,brokenMode,shrineMode,crossingMode,cathedralMode,hallMode,crownMode,sanctuaryMode,stoneVaultMode].filter(Boolean).length<=1,'Choose one Shattered Peaks control');
const study=measure||flight||groundRoute;
const root=process.cwd(),out=study?path.resolve(process.env.RUNNER_TEMP??'artifacts',
 flight?'shattered-peaks-upper-flight':ascentMode?'shattered-peaks-forgotten-ascent':
  ridgeMode?'shattered-peaks-ground-route':brokenMode?'shattered-peaks-broken-stair':
   shrineMode?'shattered-peaks-skyward-shrine':crossingMode?'shattered-peaks-heavens-crossing':
    cathedralMode?'shattered-peaks-glass-cathedral':hallMode?'shattered-peaks-echoing-hall':
     crownMode?'shattered-peaks-obsidian-crown':sanctuaryMode?'shattered-peaks-crystal-sanctuary':
      stoneVaultMode?'shattered-peaks-vault-of-stone':'shattered-peaks-sp13-performance'):
 path.resolve('artifacts/shattered-peaks-session6');
const release=scopedLandmark&&process.env.UNIFIED_GAME_SOURCE?path.resolve(process.env.UNIFIED_GAME_SOURCE):root;
if(release!==root)assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd:release,encoding:'utf8'}).trim(),
 'e237994d21538461584ce29cffd3ba770f8c71a4');
const donor=release===root?'./manual-biomes/':'/__peaks/src/manual-biomes/';
await mkdir(out,{recursive:true});
const ridge={x:-3082,y:204,z:-3059},crest={x:-3083,y:220,z:-3049};
let broken,shrine,crossing,vault,shapeRange;
const landmark=({x,feet,z})=>({x,y:feet-1,z});
if(brokenMode){
 const seed=179,site={x:-433,z:-141,turn:0};
 const [{ShatteredPeaksStrataWorld},{surveyBrokenStair}]=await Promise.all([
  import('../../src/manual-biomes/shattered-peaks-strata.mjs'),
  import('../../src/manual-biomes/shattered-peaks-broken-stair.mjs')
 ]);
 broken=surveyBrokenStair(new ShatteredPeaksStrataWorld(seed),site);
 assert.equal(broken?.steps,4);
 shapeRange={seed,approach:landmark(broken.route[0]),peak:landmark(broken.route.at(-1))};
}
if(shrineMode){
 const seed=33571,site={x:-3138,z:-3088,axis:'x'};
 const [{ShatteredPeaksStrataWorld},{surveySkywardShrine}]=await Promise.all([
  import('../../src/manual-biomes/shattered-peaks-strata.mjs'),
  import('../../src/manual-biomes/shattered-peaks-skyward-shrine.mjs')
 ]);
 shrine=surveySkywardShrine(new ShatteredPeaksStrataWorld(seed),site);
 assert.equal(shrine?.cells.length,40);
 const station=([x,feet,z])=>({x,feet,z});
 shrine={...shrine,route:shrine.route.toReversed().map(station)};
 shapeRange={seed,approach:landmark(shrine.route[0]),peak:landmark(shrine.route.at(-1))};
}
if(crossingMode){
 const seed=179,site={x:-423,z:-161,axis:'x',span:11};
 const [{ShatteredPeaksStrataWorld},{surveyHeavensCrossing,openHeavensCrossingWitness},{collides,raycast}]=await Promise.all([
  import('../../src/manual-biomes/shattered-peaks-strata.mjs'),
  import('../../src/manual-biomes/shattered-peaks-heavens-crossing.mjs'),
  import('../../src/voxel.mjs')
 ]);
 const terrain=new ShatteredPeaksStrataWorld(seed),plan=surveyHeavensCrossing(terrain,site);
 assert.equal(plan?.cells.length,74);
 const world=openHeavensCrossingWitness(terrain,plan);
 const view={camera:[-427,23,-169],target:[-421,28,-162]};
 const [a,feet,b]=view.camera,eye=[a+.5,feet+1.55,b+.5];
 assert.ok(!collides(world,eye[0],feet+.01,eye[2])&&collides(world,eye[0],feet-.02,eye[2]));
 assert.deepEqual(raycast(world,eye,view.target.map((n,i)=>n+.5-eye[i]),12)?.hit,view.target);
 assert.ok(plan.cells.some(([x,y,z])=>x===view.target[0]&&y===view.target[1]&&z===view.target[2]));
 crossing={...plan,view,route:plan.route.map(([x,feet,z])=>({x,feet,z}))};
 shapeRange={seed,approach:landmark(crossing.route[0]),peak:landmark(crossing.route.at(-1))};
}
if(cathedralMode||hallMode){
 const seed=-743;
 const [{ShatteredPeaksStrataWorld},shape,{raycast}]=await Promise.all([
  import('../../src/manual-biomes/shattered-peaks-strata.mjs'),
  hallMode?import('../../src/manual-biomes/shattered-peaks-echoing-hall.mjs'):
   import('../../src/manual-biomes/shattered-peaks-glass-cathedral.mjs'),
  import('../../src/voxel.mjs')
 ]);
 const terrain=new ShatteredPeaksStrataWorld(seed);
 const plan=hallMode?shape.surveyEchoingHall(terrain,{x:-402,z:-162,axis:'x'}):
  shape.surveyGlassCathedral(terrain,{x:-406,z:-4,turn:1});
 assert.equal(plan?.cells.length,hallMode?149:130);
 const world=hallMode?shape.openEchoingHallWitness(terrain,plan):shape.openGlassCathedralWitness(terrain,plan);
 const camera=plan.route[2],target=hallMode?[-405,33,-165]:[-403,80,-10];
 const eye=[camera[0]+.5,camera[1]+1.55,camera[2]+.5];
 assert.deepEqual(raycast(world,eye,target.map((n,i)=>n+.5-eye[i]),6)?.hit,target);
 const ids=hallMode?[505,504]:[5,5];
 assert.deepEqual([world.get(...target),world.get(...plan.crest)],ids);
 vault={...plan,camera,target,ids,route:plan.route.map(([x,feet,z])=>({x,feet,z}))};
 shapeRange={seed,approach:landmark(vault.route[0]),peak:landmark(vault.route.at(-1))};
}
if(crownMode||sanctuaryMode){
 const seed=10301;
 const [{ShatteredPeaksStrataWorld},shape,{raycast}]=await Promise.all([
  import('../../src/manual-biomes/shattered-peaks-strata.mjs'),
  sanctuaryMode?import('../../src/manual-biomes/shattered-peaks-crystal-sanctuary.mjs'):
   import('../../src/manual-biomes/shattered-peaks-obsidian-crown.mjs'),
  import('../../src/voxel.mjs')
 ]);
 const terrain=new ShatteredPeaksStrataWorld(seed);
 const plan=sanctuaryMode?shape.surveyCrystalSanctuary(terrain,{x:-392,z:-21,axis:'z'}):
  shape.surveyObsidianCrown(terrain,{x:-538,z:-156,axis:'x'});
 assert.equal(plan?.cells.length,sanctuaryMode?56:47);
 const world=sanctuaryMode?shape.openCrystalSanctuaryWitness(terrain,plan):shape.openObsidianCrownWitness(terrain,plan);
 const camera=plan.route[sanctuaryMode?5:9],target=sanctuaryMode?[-394,58,-25]:[-540,33,-153];
 const eye=[camera[0]+.5,camera[1]+1.55,camera[2]+.5],ids=sanctuaryMode?[5,5]:[362,362];
 assert.deepEqual(raycast(world,eye,target.map((n,i)=>n+.5-eye[i]),6)?.hit,target);
 assert.deepEqual([world.get(...target),world.get(...plan.crest)],ids);
 vault={...plan,camera,target,ids,route:plan.route.map(([x,feet,z])=>({x,feet,z}))};
 shapeRange={seed,approach:landmark(vault.route[0]),peak:landmark(vault.route.at(-1))};
}
if(stoneVaultMode){
 const seed=-743;
 const [{ShatteredPeaksStrataWorld},{surveyVaultOfStone,openVaultOfStoneWitness},{raycast}]=await Promise.all([
  import('../../src/manual-biomes/shattered-peaks-strata.mjs'),
  import('../../src/manual-biomes/shattered-peaks-vault-of-stone.mjs'),
  import('../../src/voxel.mjs')
 ]);
 const terrain=new ShatteredPeaksStrataWorld(seed),plan=surveyVaultOfStone(terrain,{x:-391,z:-148,turn:0});
 assert.equal(plan?.cells.length,243);
 const world=openVaultOfStoneWitness(terrain,plan),camera=plan.route[12],target=plan.marker;
 const eye=[camera[0]+.5,camera[1]+1.55,camera[2]+.5],roof=[-391,38,-148],ids=[504,500];
 assert.deepEqual(raycast(world,eye,target.map((n,i)=>n+.5-eye[i]),6)?.hit,target);
 assert.deepEqual([world.get(...target),world.get(...roof)],ids);
 vault={...plan,camera,target,crest:roof,ids,route:plan.route.map(([x,feet,z])=>({x,feet,z}))};
 shapeRange={seed,approach:landmark(vault.route[0]),peak:landmark(vault.route.at(-1))};
}
const range=shapeRange??(groundRoute?{seed:33571,approach:{x:-3123,y:159,z:-3077},peak:ascentMode?crest:ridge}:
 measure||flight?{seed:19777,approach:{x:-2097,y:41,z:-6141},shoulder:{x:-2085,y:149,z:-6146},peak:{x:-2085,y:221,z:-6157}}:
 JSON.parse(await readFile(path.join(out,'range.json'),'utf8'))[0]);
const main=await readFile(path.join(release,'src/main.mjs'),'utf8');
const anchor='  function loadWorld(seed){';
assert.equal(main.split(anchor).length,2,'unique startup injection anchor');
const localShape=broken??shrine??crossing??vault;
const worldClass=localShape?'ShatteredPeaksStrataWorld':study?'ShatteredPeaksColossalWorld':'ShatteredPeaksTerraceWorld';
const source=localShape?'shattered-peaks-strata.mjs':study?'shattered-peaks-colossal.mjs':'shattered-peaks-terrace.mjs';
let route=localShape?.route,ascent;
if(groundRoute&&!localShape){
 const {ShatteredPeaksColossalWorld}=await import('../../src/manual-biomes/shattered-peaks-colossal.mjs');
 const {surveyShatteredPeaksGroundRoute,replayShatteredPeaksGroundRoute}=await import('../../src/manual-biomes/shattered-peaks-ground-route.mjs');
 const world=new ShatteredPeaksColossalWorld(range.seed), start=[range.approach.x,range.approach.z], ridgeEnd=[ridge.x,ridge.z];
 const trail=surveyShatteredPeaksGroundRoute(world,start,ridgeEnd,{margin:10});
 assert.ok(trail.ok);
 route=trail.route;
 if(ascentMode){
  const {surveyForgottenAscent,openForgottenAscentWitness}=await import('../../src/manual-biomes/shattered-peaks-forgotten-ascent.mjs');
  ascent=surveyForgottenAscent(world,{from:ridgeEnd,to:[crest.x,crest.z]});
  assert.ok(ascent);
  route=route.concat(ascent.route.slice(1));
  const witness=openForgottenAscentWitness(world,ascent);
  assert.ok(replayShatteredPeaksGroundRoute(witness,route).ok&&replayShatteredPeaksGroundRoute(witness,[...route].reverse()).ok);
 }
}
const formation=localShape??ascent;
const open=brokenMode?'openBrokenStairWitness':shrineMode?'openSkywardShrineWitness':
 crossingMode?'openHeavensCrossingWitness':cathedralMode?'openGlassCathedralWitness':hallMode?'openEchoingHallWitness':
 crownMode?'openObsidianCrownWitness':sanctuaryMode?'openCrystalSanctuaryWitness':
 stoneVaultMode?'openVaultOfStoneWitness':'openForgottenAscentWitness';
const formationFile=brokenMode?'shattered-peaks-broken-stair.mjs':shrineMode?'shattered-peaks-skyward-shrine.mjs':
 crossingMode?'shattered-peaks-heavens-crossing.mjs':cathedralMode?'shattered-peaks-glass-cathedral.mjs':hallMode?'shattered-peaks-echoing-hall.mjs':
 crownMode?'shattered-peaks-obsidian-crown.mjs':sanctuaryMode?'shattered-peaks-crystal-sanctuary.mjs':
 stoneVaultMode?'shattered-peaks-vault-of-stone.mjs':'shattered-peaks-forgotten-ascent.mjs';
let injected=(release===root?mountRegionalPeaks:mountReleasedPeaks)+`import {${worldClass}} from '${donor}${source}';\n`+
 (formation?`import {${open}} from '${donor}${formationFile}';\n`:'')+
 main.replace(anchor,anchor+`\n    if(developerWorldFixtures&&new URLSearchParams(location.search).has('sp6-fixture')){
      const terrain=new ${worldClass}(${range.seed});
      storageReadOnly=true;
      return mountPeaksTerrain(${formation?`${open}(terrain,${JSON.stringify({cells:formation.cells})})`:'terrain'});
    }`);
if(measure){
 const admission='import {admitUpperGpuBatch,';
 assert.equal(injected.split(admission).length,2);
 injected=injected.replace(admission,'import {admitUpperGpuBatch as originalUpperAdmission,')+`
   function admitUpperGpuBatch(chunks,batch){
     const result=originalUpperAdmission(chunks,batch);
     if(result.staged>0)window.__peaksAdmissions?.push(result);
     return result;
   }`;
}
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{
 const name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).slice(1)||'index.html';
 const regional=name.startsWith('__peaks/'),base=regional?root:release;
 const file=path.resolve(base,regional?name.slice('__peaks/'.length):name);
 if(!file.startsWith(base+path.sep))throw Error('Outside root');
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
 res.end(name==='src/main.mjs'?injected:await readFile(file));
}catch(e){if(!res.headersSent)res.writeHead(404);res.end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const viewport=groundRoute?{width:544,height:256}:flight?{width:640,height:300}:{width:956,height:440};
 const context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const page=await context.newPage(),errors=[],diagnostics=new Set();
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',message=>{if(['warning','error'].includes(message.type()))diagnostics.add(message.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?sp6-fixture=1',{waitUntil:'load',timeout:90000});
 await page.waitForFunction(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene').dataset.loadedChunks)>0,null,{timeout:120000});
 if(await page.locator('#help').isVisible())await page.locator('#closeHelp').click();
 const records=[];
 const stops=[['lower-approach',range.approach,range.peak]];
 if(!flight&&!groundRoute)stops.push(['summit',range.peak,range.approach]);
 if(measure)stops.push(['shoulder',range.shoulder,range.peak],['summit-return',range.peak,range.approach]);
 for(const [label,pos,target] of stops){
  const started=performance.now();
  const {pose,frame}=await page.evaluate(({pos,target,measure})=>{
   const t=window.__mythwroughtTest;
   if(measure)window.__peaksAdmissions=[];
   const frame=Number(document.querySelector('#scene').dataset.renderedFrames);
   const here=t.teleportCave(pos.x,pos.y+1,pos.z);
   t.aimAt(target.x,target.y,target.z);
   return {pose:here,frame};
  },{pos,target,measure});
  const ready=await page.waitForFunction(({x,z,y,frame})=>{
   const t=window.__mythwroughtTest,s=t.snapshot(),p=t.m5ObservedPose(),d=document.querySelector('#scene').dataset;
   return Number(d.renderedFrames)>frame+3&&s.pending.length===0&&s.chunks.length>0&&Math.abs(p.feet-y-1)<.2&&
    Math.abs(p.x-x-.5)<.2&&Math.abs(p.z-z-.5)<.2&&Number(d.upperMeshVertices)>0;
  },{...pos,frame},{timeout:120000});
  await ready.dispose();
  const settleMs=Math.round(performance.now()-started);
  const record=await page.evaluate(({pos})=>{
   const t=window.__mythwroughtTest,c=document.querySelector('#scene'),d=c.dataset,g=c.getContext('webgl2'),s=t.snapshot();
   return {pose:t.m5ObservedPose(),chunks:s.chunks,pending:s.pending,upperOwners:Number(d.upperGpuOwners),upperBytes:Number(d.upperGpuBytes),upperVertices:Number(d.upperMeshVertices),meshVertices:Number(d.renderedMeshVertices),glError:g.getError(),graphics:s.graphics,physical:t.block(pos.x,pos.y,pos.z),worldKeys:Object.keys(localStorage).filter(k=>k.includes('-world-')||k.includes('selected-seed'))};
  },{pos});
  assert.equal(record.pose.seed,range.seed);assert.ok(record.physical>0);
  assert.ok(record.chunks.length<=25&&record.upperOwners<=8&&record.upperBytes<=7077888&&record.glError===0&&!record.graphics.lost);
  assert.equal(record.worldKeys.length,0,'read-only fixture created no world save');
  if(measure){
   const sample=await page.evaluate(async()=>{
    const {FrameHistory}=await import('/src/preflight.mjs');
    const history=new FrameHistory(60),d=document.querySelector('#scene').dataset;
    const first=Number(d.renderedFrames),admissions=window.__peaksAdmissions;
    delete window.__peaksAdmissions;
    for(let i=0;i<=60;i++){
     const now=await new Promise(resolve=>requestAnimationFrame(resolve));
     history.frame(now,!document.hidden&&document.querySelector('#help').hidden);
    }
    return {frames:history.stats(),frameDelta:Number(d.renderedFrames)-first,admissions,
     meshCadence:window.__mythwroughtTest.snapshot().meshCadence};
   });
   assert.ok(record.pose.onGround&&sample.frames.frames>=50&&sample.frameDelta>=50);
   assert.ok(sample.admissions.length>0);
   for(const row of sample.admissions)assert.ok(row.staged<=2097152&&row.bytes<=7077888&&row.owners<=8);
   record.performance={...sample,settleMs};
  }
  const png=await page.screenshot({path:path.join(out,label+'.png')});
  records.push({label,initialPose:pose,...record,sha256:createHash('sha256').update(png).digest('hex')});
  console.log('SP6_REAL_GAME',JSON.stringify(records.at(-1)));
 }
 if(measure){
  const [,summit,shoulder,returned]=records;
  assert.ok(summit.chunks.some(key=>!shoulder.chunks.includes(key))&&shoulder.chunks.some(key=>!summit.chunks.includes(key)));
  assert.deepEqual([...returned.chunks].sort(),[...summit.chunks].sort());
  assert.equal(returned.upperBytes,summit.upperBytes);
 }
 let flightProof;
 let groundProof;
 if(groundRoute){
  async function walk(route){
   await page.evaluate(()=>document.activeElement?.blur());
   await page.keyboard.down('w');
   try{
    return await page.evaluate(route=>new Promise((resolve,reject)=>{
     const api=window.__mythwroughtTest,canvas=document.querySelector('#scene'),d=canvas.dataset;
     let index=1,deadline=performance.now()+7000;
     const observations=[];
     function steer(now){
      const p=api.m5ObservedPose(),next=route[index],dx=next.x+.5-p.x,dz=next.z+.5-p.z;
      if(Math.hypot(dx,dz)<.29&&p.onGround&&Math.abs(p.feet-next.feet)<.12){
       if(index%10===0||index===route.length-1)observations.push({index,pose:p,owners:Number(d.loadedChunks),
        upperOwners:Number(d.upperGpuOwners),upperBytes:Number(d.upperGpuBytes),error:canvas.getContext('webgl2').getError()});
       if(++index===route.length){resolve(observations);return;}
       deadline=now+7000;
      }else if(now>deadline){reject(Error('Original ridge movement halted at '+JSON.stringify({index,next,pose:p})));return;}
      const target=route[index];
      api.setOrientation(Math.atan2(target.x+.5-p.x,target.z+.5-p.z),-.12);
      requestAnimationFrame(steer);
     }
     requestAnimationFrame(steer);
    }),route);
   }finally{await page.keyboard.up('w');}
  }
  const uphill=await walk(route);
  await page.screenshot({path:path.join(out,'ridge-high.png')});
  const downhill=await walk([...route].reverse());
  await page.screenshot({path:path.join(out,'approach-return.png')});
  for(const row of [...uphill,...downhill]){
   assert.ok(row.pose.onGround&&row.owners<=25&&row.upperOwners<=8&&row.upperBytes<=7077888&&row.error===0);
  }
  assert.ok(Math.abs(uphill.at(-1).pose.feet-range.peak.y-1)<.12&&Math.abs(downhill.at(-1).pose.feet-range.approach.y-1)<.12);
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('-world-')||k.includes('selected-seed'))),[]);
  let stair;
  if(broken){
   const ids=await page.evaluate(cells=>cells.map(([x,y,z])=>window.__mythwroughtTest.block(x,y,z)),broken.cells);
   assert.deepEqual(ids,broken.cells.map(cell=>cell[3]));
   stair={rise:broken.rise,treadCells:broken.steps,fragments:broken.fragments.length,ids};
  }
  let shrineProof;
  if(shrine){
   const ids=await page.evaluate(points=>points.map(point=>window.__mythwroughtTest.block(...point)),[shrine.altar,shrine.crest]);
   assert.deepEqual(ids,[5,5]);
   const camera=route[5];
   const frame=await page.evaluate(({camera,altar})=>{
    const api=window.__mythwroughtTest;
    api.teleportCave(camera.x,camera.feet,camera.z);
    api.aimAt(...altar);
    return Number(document.querySelector('#scene').dataset.renderedFrames);
   },{camera,altar:shrine.altar});
   const visible=await page.waitForFunction(frame=>{
    const d=document.querySelector('#scene').dataset;
    return Number(d.renderedFrames)>frame+3&&Number(d.pendingChunks)===0&&window.__mythwroughtTest.m5ObservedPose().onGround;
   },frame,{timeout:35000});
   await visible.dispose();
   const file='skyward-shrine.png',png=await page.screenshot({path:path.join(out,file)});
   shrineProof={camera,altar:shrine.altar,crest:shrine.crest,ids,file,sha256:createHash('sha256').update(png).digest('hex')};
  }
  let crossingProof;
  if(crossing){
   const {camera,target}=crossing.view;
   await page.evaluate(({camera,target})=>{
    const api=window.__mythwroughtTest;
    api.teleportCave(...camera);
    api.aimAt(...target);
   },{camera,target});
   const visible=await page.waitForFunction(()=>{
    const api=window.__mythwroughtTest,d=document.querySelector('#scene').dataset;
    return d.loadedChunks==='25'&&d.pendingChunks==='0'&&api.m5ObservedPose().onGround;
   },null,{timeout:45000});
   await visible.dispose();
   const blocks=await page.evaluate(({deck,openings})=>{
    const api=window.__mythwroughtTest,d=document.querySelector('#scene');
    return {deck:api.block(...deck),openings:openings.map(point=>api.block(...point)),
     error:d.getContext('webgl2').getError(),upperOwners:Number(d.dataset.upperGpuOwners)};
   },{deck:crossing.deck,openings:crossing.openings});
   assert.ok(blocks.deck>0&&blocks.openings.every(id=>id===0)&&blocks.upperOwners>0&&blocks.upperOwners<=8&&blocks.error===0);
   const file='heavens-crossing.png',png=await page.screenshot({path:path.join(out,file)});
   crossingProof={...crossing.view,span:crossing.span,deck:crossing.deck,blocks,file,sha256:createHash('sha256').update(png).digest('hex')};
  }
  let vaultProof;
  if(vault){
   const {camera,target,crest,ids}=vault;
   const frame=await page.evaluate(({camera,target})=>{
    const api=window.__mythwroughtTest,canvas=document.querySelector('#scene');
    api.teleportCave(...camera);
    api.aimAt(...target);
    return Number(canvas.dataset.renderedFrames);
   },{camera,target});
   const visible=await page.waitForFunction(({frame,feet})=>{
    const api=window.__mythwroughtTest,d=document.querySelector('#scene').dataset,p=api.m5ObservedPose();
    return Number(d.renderedFrames)>frame+4&&d.pendingChunks==='0'&&d.loadedChunks==='25'&&
     p.onGround&&Math.abs(p.feet-feet)<.12;
   },{frame,feet:camera[1]},{timeout:90000}).catch(async error=>{
    const state=await page.evaluate(()=>{
     const api=window.__mythwroughtTest,d=document.querySelector('#scene').dataset;
     return { pose:api.m5ObservedPose(),frame:d.renderedFrames,pending:d.pendingChunks,owners:d.loadedChunks,physical:api.heightTarget() };
    });
    throw Error('Landmark camera did not settle '+JSON.stringify({camera,frame,state}),{cause:error});
   });
   await visible.dispose();
   if(crownMode){
    const aim=await page.evaluate(target=>{
     const api=window.__mythwroughtTest;
     for(const dy of [.25,.4,.1,0,-.15])for(const dx of [0,.15,-.15])for(const dz of [0,-.15,.15]){
      api.aimAt(target[0]+dx,target[1]+dy,target[2]+dz);
      if(api.heightTarget().hit?.join(',')===target.join(','))return [dx,dy,dz];
     }
     return null;
    },target);
    assert.ok(aim,'Original selector cannot reach the shaped obsidian tip');
    const focused=await page.waitForFunction(key=>document.querySelector('#scene').dataset.targetBlock===key,
     target.join(','),{timeout:10000});
    await focused.dispose();
   }
   const view=await page.evaluate(({target,crest})=>{
    const api=window.__mythwroughtTest,canvas=document.querySelector('#scene'),d=canvas.dataset;
    return {ids:[api.block(...target),api.block(...crest)],focus:d.targetBlock,physical:api.heightTarget(),
     owners:Number(d.loadedChunks),upperOwners:Number(d.upperGpuOwners),
     upperBytes:Number(d.upperGpuBytes),error:canvas.getContext('webgl2').getError()};
   },{target,crest});
   assert.deepEqual(view.ids,ids);
   assert.equal(view.focus,target.join(','),JSON.stringify(view));
   assert.ok(view.upperOwners<=8&&view.upperBytes<=7077888&&view.error===0);
   const file=stoneVaultMode?'vault-of-stone.png':sanctuaryMode?'crystal-sanctuary.png':
    crownMode?'obsidian-crown.png':hallMode?'echoing-hall.png':'glass-cathedral.png';
   const png=await page.screenshot({path:path.join(out,file)});
   vaultProof={camera,target,crest,footings:vault.footings.length,cells:vault.cells.length,...view,
    ...(stoneVaultMode?{roofCells:vault.roof.length}:{}),file,sha256:createHash('sha256').update(png).digest('hex')};
  }
  groundProof={stations:route.length,uphill,downhill,...(ascent?{ascent:{treadCells:ascent.cells.length,stations:ascent.route.length}}:{}),
   ...(stair?{stair}:{}),...(shrineProof?{shrine:shrineProof}:{}),...(crossingProof?{crossing:crossingProof}:{}),
   ...(vaultProof?{[stoneVaultMode?'stoneVault':sanctuaryMode?'sanctuary':crownMode?'crown':hallMode?'hall':'cathedral']:vaultProof}:{})};
 }
 if(flight){
  const state=()=>page.evaluate(()=>{
   const api=window.__mythwroughtTest,canvas=document.querySelector('#scene'),d=canvas.dataset;
   return {pose:api.m5ObservedPose(),flight:d.g2bFlight,blocked:d.g2bBlocked,paused:d.g2bControlPaused,
    reason:document.querySelector('#g2bFlightStatus').textContent,owners:api.snapshot().chunks.length,
    upperOwners:Number(d.upperGpuOwners),error:canvas.getContext('webgl2').getError()};
  });
  const start=await state();
  assert.ok(start.pose.onGround);
  await page.locator('#g2bFlightEnable').check();
  await page.locator('#jump').dblclick({delay:20});
  const armed=await page.waitForFunction(()=>document.querySelector('#scene').dataset.g2bFlight==='true',null,{timeout:15000});
  await armed.dispose();
  await page.evaluate(()=>document.activeElement?.blur());
  async function reach(feet,ascend){
   const reached=await page.waitForFunction(({feet,ascend})=>{
    const y=window.__mythwroughtTest.m5ObservedPose().feet;
    return ascend?y>=feet:y<=feet;
   },{feet,ascend},{timeout:90000,polling:'raf'}).catch(async error=>{
    throw Error('Creative flight halted before Y'+feet+' '+JSON.stringify(await state()),{cause:error});
   });
   await reached.dispose();
   const result=await state();
   assert.equal(result.flight,'true');
   assert.ok(result.owners<=25&&result.upperOwners<=8&&result.error===0);
   assert.ok(Math.abs(result.pose.x-start.pose.x)<.02&&Math.abs(result.pose.z-start.pose.z)<.02);
   return result;
  }
  const ascent=[];
  await page.keyboard.down('e');
  try{for(const feet of [65,97,129,161,193,225,250])ascent.push(await reach(feet,true));}
  finally{await page.keyboard.up('e');}
  await page.keyboard.down('q');
  let descent;
  try{descent=await reach(start.pose.feet+3,false);}
  finally{await page.keyboard.up('q');}
  await page.locator('#jump').dblclick({delay:20});
  const landed=await page.waitForFunction(()=>document.querySelector('#scene').dataset.g2bFlight==='false'&&
   window.__mythwroughtTest.m5ObservedPose().onGround,null,{timeout:15000});
  await landed.dispose();
  const landing=await state();
  assert.ok(Math.abs(landing.pose.feet-start.pose.feet)<.12&&landing.error===0);
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('-world-')||k.includes('selected-seed'))),[]);
  flightProof={start,ascent,descent,landing};
 }
 assert.deepEqual(errors,[]);
 await writeFile(path.join(out,'real-game.json'),JSON.stringify({scope:'Original renderer with a read-only loopback source',
  chromium:browser.version(),mainSha256:createHash('sha256').update(main).digest('hex'),diagnostics:[...diagnostics],records,flightProof,groundProof},null,2));
}finally{await browser?.close();await new Promise(r=>server.close(r));}
