// Actual original game loop / streaming / meshing / sky / camera, served on a
// fresh loopback origin. ONLY the startup world is substituted, read-only.
// No production source modification, save profile, UI button or vista owner.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import path from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const measure=process.argv.includes('--performance');
const root=process.cwd(),out=measure?path.resolve(process.env.RUNNER_TEMP??'artifacts','shattered-peaks-sp13-performance'):
 path.resolve('artifacts/shattered-peaks-session6');
await mkdir(out,{recursive:true});
const range=measure?{seed:19777,approach:{x:-2097,y:41,z:-6141},shoulder:{x:-2085,y:149,z:-6146},peak:{x:-2085,y:221,z:-6157}}:
 JSON.parse(await readFile(path.join(out,'range.json'),'utf8'))[0];
const main=await readFile(path.join(root,'src/main.mjs'),'utf8');
const anchor='  function loadWorld(seed){';
assert.equal(main.split(anchor).length,2,'unique startup injection anchor');
const worldClass=measure?'ShatteredPeaksColossalWorld':'ShatteredPeaksTerraceWorld';
const source=measure?'shattered-peaks-colossal.mjs':'shattered-peaks-terrace.mjs';
let injected=`import {${worldClass}} from './manual-biomes/${source}';\n`+
 main.replace(anchor,anchor+`\n    if(developerWorldFixtures&&new URLSearchParams(location.search).has('sp6-fixture')){
      storageReadOnly=true;return new Pack2LiveWorld(new ${worldClass}(${range.seed}));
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
 const file=path.resolve(root,name);
 if(!file.startsWith(root+path.sep))throw Error('Outside root');
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
 res.end(name==='src/main.mjs'?injected:await readFile(file));
}catch(e){if(!res.headersSent)res.writeHead(404);res.end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const context=await browser.newContext({viewport:{width:956,height:440},deviceScaleFactor:1,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const page=await context.newPage(),errors=[],diagnostics=new Set();
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',message=>{if(['warning','error'].includes(message.type()))diagnostics.add(message.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?sp6-fixture=1',{waitUntil:'load',timeout:90000});
 await page.waitForFunction(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene').dataset.loadedChunks)>0,null,{timeout:120000});
 if(await page.locator('#help').isVisible())await page.locator('#closeHelp').click();
 const records=[];
 const stops=[['lower-approach',range.approach,range.peak],['summit',range.peak,range.approach]];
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
 assert.deepEqual(errors,[]);
 if(measure){
  const [,summit,shoulder,returned]=records;
  assert.ok(summit.chunks.some(key=>!shoulder.chunks.includes(key))&&shoulder.chunks.some(key=>!summit.chunks.includes(key)));
  assert.deepEqual([...returned.chunks].sort(),[...summit.chunks].sort());
  assert.equal(returned.upperBytes,summit.upperBytes);
 }
 await writeFile(path.join(out,'real-game.json'),JSON.stringify({scope:'Original renderer with a read-only loopback source',
  chromium:browser.version(),mainSha256:createHash('sha256').update(main).digest('hex'),diagnostics:[...diagnostics],records},null,2));
}finally{await browser?.close();await new Promise(r=>server.close(r));}
