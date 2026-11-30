// Targeted read-only loopback comparison. The original renderer/physics stay
// intact. Test server injects only the selected candidate world at boot.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {FrostboundSceneryCandidate,SNOW_SCENERY} from '../../src/frostbound/s3-scenery.mjs';
import {FourRegionWorld,fourRegionProfile,M8_MOUNTAIN_GENERATOR} from '../../src/manual-biomes/profile-world.mjs';
import {BLOCK,VoxelWorld,collides,raycast} from '../../src/voxel.mjs';
import {DEFAULT_WORLD_SEED,worldSlotKey} from '../../src/seeds.mjs';
const decorations=[
 ['--snow-laden-bough',SNOW_SCENERY.snowLadenBough],
 ['--canopy-icicle',SNOW_SCENERY.canopyIcicle],
 ['--frost-lichen',SNOW_SCENERY.frostLichen],
 ['--rimed-seedheads',SNOW_SCENERY.rimedSeedheads],
];
const selectedDecorations=decorations.filter(([flag])=>process.argv.includes(flag));
assert.ok(selectedDecorations.length<=1,'Choose one Frostbound decoration scenario');
const decoration=selectedDecorations[0];
const decorationFamily=decoration?.[1];
const decorationName=decoration?.[0].slice(2);
const groundCover=decorationFamily===SNOW_SCENERY.frostLichen||decorationFamily===SNOW_SCENERY.rimedSeedheads;
const persistDecoration=process.argv.includes('--persist-decoration');
assert.ok(!persistDecoration||groundCover,'Choose a winter ground cover to test removal');
const root=process.cwd(),out=path.resolve(process.env.RUNNER_TEMP??'artifacts',decoration?'frostbound-'+decorationName+(persistDecoration?'-removal':''):'frostbound-s4');
const {chromium}=createRequire(import.meta.url)('playwright');
await mkdir(out,{recursive:true});
const source=new FrostboundSceneryCandidate(179),base=new FourRegionWorld(179,fourRegionProfile(179,M8_MOUNTAIN_GENERATOR));
const ancient=source.forestChunk(-13,23).site;
assert.deepEqual(ancient,{family:'frostfather',x:-200,floor:10,z:376,height:44,reservation:'ancient'});
const detail=[-180,10,371];assert.equal(source.get(...detail),281);assert.equal(base.get(...detail),0);
const witness=[-232,7,452],upper=[ancient.x,ancient.floor+ancient.height,ancient.z];
assert.notEqual(base.get(...witness),source.get(...witness));
assert.equal(base.get(...upper),0);assert.ok(source.get(...upper)>0);
const decorationScene=decoration?decorationWitness(source):null;
const original=await readFile(path.join(root,'src/main.mjs'),'utf8');
const digest=s=>createHash('sha256').update(s).digest('hex');
const anchor='  let pack3=createPack3LiveBridge(world,localStorage);';
assert.equal(original.split(anchor).length,2);
const patch=`  if(developerWorldFixtures){const mode=new URLSearchParams(location.search).get('frostbound-test');if(mode==='candidate'||mode==='baseline'){world=new Pack2LiveWorld(mode==='candidate'||${Boolean(decoration)}?new FrostboundSceneryCandidate(179):new FourRegionWorld(179,frostboundProfile(179,M8_MOUNTAIN_GENERATOR)));storageReadOnly=true;}}\n`;
// Only the loopback test server is patched. Read-only candidate scenery uses
// the existing renderer and scene attachment logic with isolated empty storage.
let boot=original.replace(anchor,patch+anchor);
function replaceOnce(before,after){assert.equal(boot.split(before).length,2,before);boot=boot.replace(before,after);}
replaceOnce('    if(storageReadOnly)return null;\n    const streamed=', '    const frostboundReadOnly=storageReadOnly&&world.base instanceof FrostboundSceneryCandidate;\n    if(storageReadOnly&&!frostboundReadOnly)return null;\n    const streamed=');
replaceOnce('const worldId=caveSession?.profile??world.base?.generationProfile?.generator??\'legacy\';', "const worldId=frostboundReadOnly?'frostbound-scenery-research':(caveSession?.profile??world.base?.generationProfile?.generator??'legacy');");
replaceOnce('const layout=streamed?planEnvironmentalScenery(world.base,cx,cz,{occupied:placed,caveSection}):nonblockStage.layout;', `const layout=frostboundReadOnly?(caveSection===null?world.base.sceneryLayout(cx,cz).filter(p=>!frostboundDecorationControl||p.sceneId!==${JSON.stringify(decorationFamily)}||p.anchor.join()!==${JSON.stringify(decorationScene?.anchor.join())}):[]):streamed?planEnvironmentalScenery(world.base,cx,cz,{occupied:placed,caveSection}):nonblockStage.layout;`);
replaceOnce('storage:localStorage,\n          residentAt:', `storage:frostboundReadOnly&&!${persistDecoration}?{getItem:()=>null}:localStorage,\n          residentAt:`);
const injected="import {FrostboundSceneryCandidate} from './frostbound/s3-scenery.mjs';\nimport {fourRegionProfile as frostboundProfile} from './manual-biomes/profile-world.mjs';\n"+
 `const frostboundDecorationControl=${Boolean(decoration)}&&new URLSearchParams(location.search).get('frostbound-test')==='baseline';\n`+boot;
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),rel=decodeURIComponent(u.pathname),file=path.resolve(root,'.'+(rel==='/'?'/index.html':rel));assert.ok(file.startsWith(root+path.sep));const bytes=rel==='/src/main.mjs'?injected:await readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}catch(e){res.writeHead(404);res.end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,report={head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),originalMainSha256:digest(original),injectedMainSha256:digest(injected),bootInjection:true,readOnly:true,nonblockScenery:'candidate only, read-only isolated storage',reusedBaseline:{run:46024185667,artifact:15211811236,file:'baseline-s1-shelf.png',sha256:'98d20cfdbde3e393f2f4d532d2e054ebb496b744f10f3d10e6d1f176d30eedf3'},physicalIphone:false,seed:179,ancient,witness,upper,detail,shots:[],errors:[],success:false};
let browser,ctx;
async function settled(page,requireUpper,requireScenery,frameFence){
 await page.evaluate(()=>{window.__frostboundSettle={frame:-1,center:'',count:0};});
 const handle=await page.waitForFunction(({requireUpper,requireScenery,frameFence})=>{
  const a=window.__mythwroughtTest,c=document.querySelector('#scene'),d=c.dataset,p=a.m5ObservedPose(),s=window.__frostboundSettle;
  const frame=Number(d.renderedFrames),center=d.chunkCenter??'',horizontal=Math.floor(p.x/16)+','+Math.floor(p.z/16);
  if(frame===s.frame)return false;
  const ready=frame>frameFence&&(center===horizontal||center.startsWith(horizontal+'|'))&&Number(d.loadedChunks)===25&&Number(d.pendingChunks)===0&&Number(d.renderedMeshVertices)>0&&(!requireUpper||Number(d.upperMeshVertices)>0)&&(!requireScenery||Number(d.nonblockVertices)>0&&Number(d.nonblockInstances)>0);
  s.count=ready?(s.center===center?s.count+1:1):0;s.frame=frame;s.center=center;
  if(s.count<4)return false;
  const g=c.getContext('webgl2');
  return {pose:p,center,frames:frame,settledFrames:s.count,owners:Number(d.loadedChunks),pending:Number(d.pendingChunks),vertices:Number(d.renderedMeshVertices),upperOwners:Number(d.upperGpuOwners),upperVertices:Number(d.upperMeshVertices),upperBytes:Number(d.upperGpuBytes),sceneryInstances:Number(d.nonblockInstances??0),sceneryVertices:Number(d.nonblockVertices??0),sceneryBytes:Number(d.nonblockGpuBytes??0),faults:a.gpuUploadFaults(),lost:g.isContextLost(),error:g.getError(),graphics:a.snapshot().graphics};
 },{requireUpper,requireScenery,frameFence},{timeout:180000,polling:'raf'});
 const row=await handle.jsonValue();await handle.dispose();
 assert.equal(row.lost,false);assert.equal(row.error,0);assert.equal(row.graphics.shaderReady,true);assert.equal(row.pending,0);assert.deepEqual(row.faults,[]);assert.ok(row.owners===25&&row.upperOwners<=8&&row.upperBytes<=7077888);
 if(requireUpper)assert.ok(row.upperVertices>0&&row.upperOwners>0);
 if(requireScenery)assert.ok(row.sceneryInstances>0&&row.sceneryInstances<=27&&row.sceneryVertices>0&&row.sceneryBytes===row.sceneryVertices*36);
 return row;
}

try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--no-sandbox']});
 for(const mode of ['baseline','candidate']){
  ctx=await browser.newContext({viewport:{width:956,height:440},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(origin+'/?frostbound-test='+mode,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>!!window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady||!document.querySelector('#notice')?.hidden,null,{timeout:90000});
  assert.ok(await page.evaluate(()=>!!window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady),'Boot failed: '+await page.locator('#notice').textContent());
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').click();
  for(const scene of decoration?[decorationScene]:[{name:'s1-shelf',camera:[-228,442],aim:[-232,7,452],cell:witness},{name:'s3-ice-spike',camera:[-180,365],aim:detail,cell:detail},{name:'s2-frostfather',camera:[-200,350],aim:[-200,28,376],cell:upper}]){
   if(mode==='baseline'&&scene.name==='s1-shelf')continue; // already authenticated exact baseline
   const fence=await page.evaluate(({camera,aim})=>{const a=window.__mythwroughtTest,n=Number(document.querySelector('#scene').dataset.renderedFrames);if(camera.length===3){a.teleportCave(...camera);a.aimAtStagedPoint(...aim);}else{a.teleport(...camera);a.aimAt(...aim);}return n;},scene);
   const row=await settled(page,mode==='candidate'&&scene.name==='s2-frostfather',decoration||mode==='candidate',fence);
   const id=await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),scene.cell);
   assert.equal(id,(decoration||mode==='candidate'?source:base).get(...scene.cell));
   if(decoration){
    assert.ok(row.pose.onGround&&Math.abs(row.pose.feet-scene.camera[1])<.12);
    row.target=await page.locator('#targetInfo').textContent();
    assert.equal(row.target.includes(decorationFamily.split(':').at(-1).replaceAll('-',' ').toUpperCase()),mode==='candidate',row.target);
   }
   const filename=mode+'-'+scene.name+'.png';const bytes=await page.screenshot({path:path.join(out,filename)});const afterCapture=await page.evaluate(()=>{const d=document.querySelector('#scene').dataset;return {center:d.chunkCenter,pending:Number(d.pendingChunks),owners:Number(d.loadedChunks)};});assert.deepEqual(afterCapture,{center:row.center,pending:0,owners:25});report.shots.push({mode,scene:scene.name,file:filename,sha256:digest(bytes),cell:scene.cell,id,...row});console.log('FROSTBOUND VISUAL '+JSON.stringify(report.shots.at(-1)));
  }
  if(mode==='candidate'&&persistDecoration)report.removal=await verifyRemoval(page,decorationScene);
  if(mode==='candidate'&&!decoration){
   const before=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());await page.keyboard.down('KeyW');await page.waitForTimeout(600);await page.keyboard.up('KeyW');const fence=Number(await page.locator('#scene').getAttribute('data-rendered-frames'));const after=await settled(page,true,true,fence);
   assert.ok(Math.hypot(after.pose.x-before.x,after.pose.z-before.z)>.1,'Actual keyboard movement required');report.walk={before,after};
  }
  await ctx.close();ctx=null;
 }
 assert.equal(new Set(report.shots.map(s=>s.sha256)).size,decoration?2:5);
 if(decoration){
  const [control,active]=report.shots;
  assert.equal(active.vertices,control.vertices);
  assert.equal(active.sceneryInstances,control.sceneryInstances+1);
  report[groundCover?'groundCover':'canopy']=decorationScene;
 }
 assert.deepEqual(report.errors,[]);report.success=true;
}catch(e){report.error=String(e);report.stack=e.stack;throw e;}
finally{await writeFile(path.join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');if(ctx)await ctx.close();if(browser)await browser.close();await new Promise(r=>server.close(r));}

function decorationWitness(world){
 if(groundCover){
  for(let cx=-16;cx<=16;cx++)for(let cz=17;cz<=46;cz++){
   if(!world.sceneryChunk(cx,cz).some(row=>row.sceneId===decorationFamily))continue;
   const witness=witnessInChunk(world,cx,cz);
   if(witness)return witness;
  }
 }else{
  const [cx,cz]=decorationFamily===SNOW_SCENERY.snowLadenBough?[-13,41]:[-16,23];
  const witness=witnessInChunk(world,cx,cz);
  if(witness)return witness;
 }
 throw Error('No supported camera selects '+decorationName);
}
function witnessInChunk(world,cx,cz){
 const scene=world.sceneryScene(cx,cz,{voxelPick:(...ray)=>raycast(world,...ray)});
 const object=scene.visible().find(row=>row.sceneId===decorationFamily&&Math.floor(row.anchor[0]/16)===cx&&Math.floor(row.anchor[2]/16)===cz);
 if(!object)return null;
 const [x,,z]=object.anchor,aim=object.min.map((v,i)=>(v+object.max[i])/2);
 for(const dx of [-2,2,-3,3,-4,4])for(const dz of [0,-2,2,-3,3])for(let feet=9;feet>=3;feet--){
  const a=x+dx,b=z+dz,eye=[a+.5,feet+1.55,b+.5];
  if(collides(world,eye[0],feet+.01,eye[2])||!collides(world,eye[0],feet-.02,eye[2]))continue;
  const hit=scene.pick(eye,aim.map((v,i)=>v-eye[i]),6);
  if(hit?.instanceKey===object.instanceKey)return {name:decorationName,camera:[a,feet,b],aim,cell:object.supports[0],anchor:object.anchor};
 }
 return null;
}


async function verifyRemoval(page, scene){
 const key='mythwrought:nonblock-stage:v1:frostbound-scenery-research:179';
 const historical=new VoxelWorld(DEFAULT_WORLD_SEED);
 assert.ok(historical.set(4,17,5,BLOCK.WOOD));
 const historicalKey=worldSlotKey(DEFAULT_WORLD_SEED),historicalBytes=JSON.stringify(historical.save());
 await page.evaluate(([name,bytes])=>{localStorage.setItem(name,bytes);},[historicalKey,historicalBytes]);
 const readStorage=()=>page.evaluate(key=>({
  primary:localStorage.getItem(key),backup:localStorage.getItem(key+':previous-good'),
  released:Object.keys(localStorage).filter(name=>name.includes('-world-')).sort()
    .map(name=>[name,localStorage.getItem(name)]),
  target:document.querySelector('#scene').dataset.nonblockTarget,
 }),key);
 const before=await readStorage();
 assert.equal(before.primary,null);
 assert.equal(before.backup,null);
 assert.equal(before.released.find(([name])=>name===historicalKey)?.[1],historicalBytes);
 assert.ok(before.target.startsWith('nb1:'+encodeURIComponent(decorationFamily)+':179:'+scene.anchor.join(',')+':'));
 await page.locator('#dig').click();
 const removed=await readStorage();
 assert.deepEqual(JSON.parse(removed.primary).tombstones,[before.target]);
 assert.equal(removed.backup,removed.primary);
 assert.deepEqual(removed.released,before.released);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady,null,{timeout:90000});
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').click();
 const fence=await page.evaluate(({camera,aim})=>{
  const api=window.__mythwroughtTest;
  const frame=Number(document.querySelector('#scene').dataset.renderedFrames);
  api.teleportCave(...camera);api.aimAtStagedPoint(...aim);
  return frame;
 },scene);
 const reopened=await settled(page,false,true,fence);
 const after=await readStorage(),earlier=report.shots.at(-1);
 assert.equal(after.primary,removed.primary);
 assert.equal(after.backup,removed.backup);
 assert.deepEqual(after.released,before.released);
 assert.notEqual(after.target,before.target);
 assert.equal(reopened.sceneryInstances,earlier.sceneryInstances-1);
 assert.equal(reopened.vertices,earlier.vertices);
 assert.ok(reopened.pose.onGround&&reopened.sceneryVertices<earlier.sceneryVertices);
 return {target:before.target,tombstoneSha256:digest(after.primary),historicalSha256:digest(historicalBytes),
  coldReopened:true,originalSaveBytesUnchanged:true,
  owners:reopened.owners,sceneryInstances:reopened.sceneryInstances,sceneryVertices:reopened.sceneryVertices,error:reopened.error};
}
