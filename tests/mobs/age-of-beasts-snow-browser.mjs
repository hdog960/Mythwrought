// AB3 renderer-only fixture, not a full game or physical iPhone claim.
// The original module is served verbatim except two exact registry seams.
// Original shader, instancing, draw selection and resource lifetime unmodified.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,sep,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import pngjs from 'pngjs';
import {SNOW_MODEL_IDS} from '../../src/mobs/age-of-beasts/snow-models.mjs';
const {PNG}=pngjs,root=resolve('.'),out=resolve('artifacts/age-of-beasts-snow');
const sha=b=>createHash('sha256').update(b).digest('hex');
const original=await readFile('src/mobs/live-render.mjs','utf8');
function patch(src,from,to){assert.equal(src.split(from).length,2);return src.replace(from,to);}
let patched=patch(original,"import {meshes} from '../../mob-preview/models.mjs';","import {meshes as originalMeshes} from '../../mob-preview/models.mjs';\nimport {SNOW_MODEL_IDS,buildSnowModel} from './age-of-beasts/snow-models.mjs';\nconst meshes=Object.freeze({...originalMeshes,...Object.fromEntries(SNOW_MODEL_IDS.map(id=>[id,buildSnowModel(id)]))});");
patched=patch(patched,"const renderIds=new Set([...modelIds,...projectileIds]);","const renderIds=new Set([...modelIds,...projectileIds,...SNOW_MODEL_IDS]);");
const report={head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),originalSourceSHA256:sha(original),fixtureSourceSHA256:sha(patched),scope:'original renderer shader and draw path with test-only model registry injection; no world terrain or real-device claim',screenshots:[],status:'failed'};
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 try{const p=new URL(req.url,'http://localhost').pathname;
  if(p==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><body style="margin:0;background:#172432"><canvas id="scene"></canvas></body></html>');return;}
  const file=resolve(root,'.'+decodeURIComponent(p));
  if(!file.startsWith(root+sep)||extname(file)!=='.mjs')throw Error('Rejected path');
  res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});
  res.end(p==='/src/mobs/live-render.mjs'?patched:await readFile(file));
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(4182,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [width,height] of [[956,440],[667,375]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  await page.goto('http://127.0.0.1:4182/');
  await page.evaluate(async({width,height})=>{
   const {createLiveMobRenderer}=await import('/src/mobs/live-render.mjs');
   const {snowModelEnvelope}=await import('/src/mobs/age-of-beasts/snow-models.mjs');
   const c=document.querySelector('canvas');c.width=width;c.height=height;
   const gl=c.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});
   if(!gl)throw Error('No WebGL2');
   const renderer=createLiveMobRenderer(gl);
   window.drawBeast=(id,pose)=>{
    gl.viewport(0,0,width,height);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
    gl.clearColor(.09,.14,.20,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const env=snowModelEnvelope(id).info,scale=Math.max(env.radius*2,env.maxY),d=Math.max(.8,scale*1.7);
    const eye=[0,env.maxY*.5,-d],forward=[0,0,1],right=[1,0,0],up=[0,1,0];
    const actor={species:{id},position:[0,0,0],yaw:pose===0?Math.PI*.83:Math.PI*.63,
      velocity:pose===0?[0,0,0]:[1.6,0,0],state:'idle',visual:pose===0?'idle':'attack'};
    const s=renderer.render([actor],{eye,forward,right,up,aspect:width/height,light:[1,1,1],fog:[.09,.14,.20],time:pose===0?.25:.63});
    gl.finish();return {...s,error:gl.getError()};
   };
   window.disposeBeasts=()=>{renderer.dispose();return renderer.stats();};
  },{width,height});
  for(const id of SNOW_MODEL_IDS){
   const hashes=[];
   for(let pose=0;pose<2;pose++){
    const s=await page.evaluate(({id,pose})=>window.drawBeast(id,pose),{id,pose});
    assert.equal(s.actors,1);assert.equal(s.draws,1);assert.equal(s.error,0);assert.ok(s.models<=12);
    const bytes=await page.locator('canvas').screenshot(),png=PNG.sync.read(bytes);
    let changed=0;
    for(let i=0;i<png.data.length;i+=4)if(Math.abs(png.data[i]-23)+Math.abs(png.data[i+1]-36)+Math.abs(png.data[i+2]-51)>35)changed++;
    assert.ok(changed>100,id+' invisible');
    const name=id+'-'+width+'x'+height+'-pose'+pose+'.png',digest=sha(bytes);
    await writeFile(resolve(out,name),bytes);hashes.push(digest);
    report.screenshots.push({id,pose,width,height,name,sha256:digest,changedPixels:changed,stats:s});
   }
   assert.notEqual(hashes[0],hashes[1],id+' unchanged poses');
  }
  const disposed=await page.evaluate(()=>window.disposeBeasts());assert.equal(disposed.bytes,0);assert.equal(disposed.models,0);
  await page.close();
 }
 // Seven focused specialized modes through actual shader and existing depth pass.
 const p=await browser.newPage({viewport:{width:956,height:440},deviceScaleFactor:1});
 await p.goto('http://127.0.0.1:4182/');
 await p.evaluate(async()=>{
  const {createLiveMobRenderer}=await import('/src/mobs/live-render.mjs');
  const {buildPlainsModel}=await import('/src/mobs/age-of-beasts/plains-models.mjs');
  const {buildDesertModel}=await import('/src/mobs/age-of-beasts/desert-models.mjs');
  const {buildForestModel}=await import('/src/mobs/age-of-beasts/forest-models.mjs');
  const {buildCaveModel}=await import('/src/mobs/age-of-beasts/cave-models.mjs');
  const {buildSnowModel}=await import('/src/mobs/age-of-beasts/snow-models.mjs');
  const {inspectBeastMesh}=await import('/src/mobs/age-of-beasts/mesh-contract.mjs');
  const extra={'scarefiend':buildPlainsModel('scarefiend'),'dunewalker':buildDesertModel('dunewalker'),'glimmerstag':buildForestModel('glimmerstag'),'crystal-snail':buildCaveModel('crystal-snail'),'lantern-beetle':buildCaveModel('lantern-beetle'),'headless-knight':buildPlainsModel('headless-knight'),'corrupted-treant':buildForestModel('corrupted-treant'),'giant-scorpion':buildDesertModel('giant-scorpion'),'dune-serpent':buildDesertModel('dune-serpent')};
  const c=document.querySelector('canvas');c.width=956;c.height=440;
  const gl=c.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});
  const renderer=createLiveMobRenderer(gl,{candidateModels:extra});
  window.special=(id,mode,time,dark,down=false)=>{
   const env=inspectBeastMesh(extra[id]??buildSnowModel(id)),d=Math.max(.8,Math.max(env.radius*2,env.maxY)*1.8);
   gl.viewport(0,0,956,440);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
   gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   const e={species:{id},position:[0,0,0],yaw:id==='lantern-beetle'?0:Math.PI*.8,velocity:['roll','walk','slither'].includes(mode)?[1.5,0,0]:[0,0,0],state:down?'downed':'active',motionMode:mode};
   const s=renderer.render([e],{eye:[0,env.maxY*.5,-d],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:956/440,light:dark?[0,0,0]:[1,1,1],fog:[0,0,0],time});
   gl.finish();return {...s,error:gl.getError()};
  };
  window.specialDispose=()=>{renderer.dispose();return renderer.stats();};
 });
 for(const [id,a,b,t1,t2] of [['snowdrifter','roll','roll',.2,.55],['scarefiend','disguise','awaken',.2,.2],['dunewalker','walk','walk',.2,.55],['dune-serpent','slither','slither',.2,.55]]){
  const hashes=[];
  for(const [mode,time] of [[a,t1],[b,t2]]){
   const s=await p.evaluate(({id,mode,time})=>window.special(id,mode,time,false),{id,mode,time});
   assert.equal(s.actors,1);assert.equal(s.draws,1);assert.equal(s.error,0);
   const bytes=await p.locator('canvas').screenshot(),name=id+'-special-'+mode+'-'+time+'.png';
   await writeFile(resolve(out,name),bytes);hashes.push(sha(bytes));report.screenshots.push({id,mode,time,name,sha256:sha(bytes),stats:s});
  }
  assert.notEqual(hashes[0],hashes[1],id+' specialized pose unchanged');
 }
 for(const id of ['aurora-wisp','glimmerstag','crystal-snail','lantern-beetle']){
  const s=await p.evaluate(id=>window.special(id,'idle',.3,true),id);assert.equal(s.actors,1);assert.equal(s.draws,1);assert.equal(s.error,0);
  const bytes=await p.locator('canvas').screenshot(),png=PNG.sync.read(bytes);
  let lit=0;for(let i=0;i<png.data.length;i+=4)if(png.data[i]+png.data[i+1]+png.data[i+2]>60)lit++;
  assert.ok(lit>20,id+' luminous material invisible in zero ambient');
  const name=id+'-zero-ambient.png';await writeFile(resolve(out,name),bytes);report.screenshots.push({id,name,sha256:sha(bytes),litPixels:lit,stats:s});
  await p.evaluate(id=>window.special(id,'idle',.3,true,true),id);
  const down=PNG.sync.read(await p.locator('canvas').screenshot());assert.ok(down.data.every((v,i)=>i%4===3||v===0),id+' downed emission not cleared');
 }
 // Fixed camera/time and zero velocity isolate geometry from gait or tint.
 for(const [id,modes] of [['headless-knight',['idle','sword-windup','sword-strike']],['corrupted-treant',['idle','branch-windup','branch-strike','root-windup','root-strike']],['giant-scorpion',['idle','pincer-windup','pincer-strike','tail-windup','tail-strike']]]){
  const hashes=new Set();
  for(const mode of modes){
   const s=await p.evaluate(({id,mode})=>window.special(id,mode,.3,false),{id,mode});
   assert.equal(s.actors,1);assert.equal(s.draws,1);assert.equal(s.error,0);assert.ok(s.models<=12);
   const bytes=await p.locator('canvas').screenshot(),digest=sha(bytes),name=id+'-'+mode+'.png';
   assert.ok(!hashes.has(digest),id+' repeated geometry pose '+mode);hashes.add(digest);
   await writeFile(resolve(out,name),bytes);report.screenshots.push({id,mode,name,sha256:digest,stats:s});
  }
 }
 const disposed=await p.evaluate(()=>window.specialDispose());assert.equal(disposed.bytes,0);assert.equal(disposed.models,0);await p.close();
 report.status='passed';console.log('AB3 original renderer fixture screenshots',report.screenshots.length);
}finally{await writeFile(resolve(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));}
