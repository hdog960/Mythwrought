import {VoxelWorld,BLOCK,meshChunk,chunkCoord,collides} from '../src/voxel.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {createPhysicalAncientStatues} from '../src/age-of-integration/physical-ancient-statues.mjs';
import {createCanonicalAncientsRoutes} from '../src/age-of-integration/canonical-ancients-routes.mjs';
import {createContinuityCodec} from '../src/age-of-ancients/portable-continuity.mjs';
import {knownLifecycle,blessingPolicy} from '../src/age-of-ancients/blessing-policy.mjs';
import {effectiveShrines} from '../src/age-of-ancients/complete-catalog.mjs';
import {statueAssets} from '../src/age-of-ancients/statue-assets.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));},ok=a=>eq(!!a,true);
 const scope={worldId:'s69-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},worldKey='seed179-fixture',actorId='actor',ps={worldKey,actorId},codec=createContinuityCodec();
 const terrain=new VoxelWorld(179),terrainRevision=createMobSourceRevision(terrain),placements=new Map();
 let world,view,obs,rev=0,committedRevision=0,allow=true,removal=false,writer=true,architecture=0;
 const originals=[['warrior',[40,13,40]],['warrior',[72,13,40]]];
 for(const [slug,origin] of originals){
  const plan=effectiveShrines.find(x=>x.slug===slug),identity=knownLifecycle.create(worldKey,slug,origin).identity,cell=plan.statue.map((v,i)=>v+origin[i]);
  // Explicit disposable authored architecture fixture via actual original VoxelWorld setters.
  // Not natural generation evidence and no production terrain mutation.
  for(const [x,y,z,id] of plan.cells){ok(terrain.set(x+origin[0],y+origin[1],z+origin[2],id));architecture++;}
  ok(terrain.set(...cell,BLOCK.AIR));ok(terrain.set(cell[0],cell[1]+1,cell[2],BLOCK.AIR));
  placements.set(identity,{identity,origin,cell,turn:0});
 }
 const ids=[...placements.keys()],a=placements.get(ids[0]),b=placements.get(ids[1]),saved=JSON.stringify(terrain.save()),asset=statueAssets.entries.find(x=>x.statueId==='ancients:statue:warrior');
 const codecState=codec.encode({version:1,...ps,records:[],blessings:blessingPolicy.initial(worldKey)},ps);
 const ports=()=>{const owner=createCanonicalAncientsRoutes({scope,worldKey,actorId,readObservation:()=>obs,verifyObservation:w=>allow&&placements.has(w.identity),verifyDelivery:()=>false,verifyRemoval:w=>removal&&w.identity===a.identity});
 return {base:{scope,initialState:JSON.stringify({ancientsEncoded:codecState,inventory:{stock:{clay:3}},health:19}),readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:owner.validate},lease:()=>writer,verifyAllWriters:()=>writer,routes:owner.routes,health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};};
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const canvas=document.createElement('canvas');canvas.width=480;canvas.height=320;document.body.append(canvas);const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});ok(gl);gl.viewport(0,0,480,320);gl.enable(gl.DEPTH_TEST);gl.clearColor(.02,.04,.06,1);
 // Original meshChunk vertex bytes, same depth projection as main. Separate
 // simple terrain color shader in fixture, not the production material shader.
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const vs=compile(gl.VERTEX_SHADER,'#version 300 es\nlayout(location=0)in vec3 p;layout(location=1)in vec3 rgb;uniform vec3 eye;uniform float aspect;out vec3 c;void main(){vec3 d=p-eye;float z=-d.z;gl_Position=vec4(-d.x/(aspect*.726542528),d.y/.726542528,1.0015*z-.1501,z);c=rgb;}'),fs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec3 c;out vec4 color;void main(){color=vec4(c,1.);}');
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);ok(gl.getProgramParameter(program,gl.LINK_STATUS));gl.deleteShader(vs);gl.deleteShader(fs);
 const terrainMeshes=new Map();let vertices=0;
 for(const row of [a,b]){const cx=chunkCoord(row.cell[0]),cz=chunkCoord(row.cell[2]),data=meshChunk(terrain,cx,cz);ok(data instanceof Float32Array&&data.length%9===0);vertices+=data.length/9;const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);for(const [loc,offset] of [[0,0],[1,12]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,offset);}terrainMeshes.set(row.identity,{vao,buf,count:data.length/9});}gl.bindVertexArray(null);
 const makeView=()=>createPhysicalAncientStatues({world,terrain,terrainRevision,worldKey,actorId,gl,isCurrent:()=>writer,readPlacement:(id,snap)=>({...placements.get(id),scope:snap.scope,revision:snap.revision,terrainRevision:terrainRevision()}),verifyPlacement:()=>allow,verifyCommittedRevision:f=>f.revision===committedRevision});
 function frame(row,draw=true){const eye=[row.cell[0]+.5,row.cell[1]+.65,row.cell[2]+2.5],camera={eye,forward:[0,0,-1],right:[-1,0,0],up:[0,1,0],aspect:480/320};gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniform3fv(gl.getUniformLocation(program,'eye'),eye);gl.uniform1f(gl.getUniformLocation(program,'aspect'),camera.aspect);const m=terrainMeshes.get(row.identity);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.count);const stats=draw?view.render(camera):null;eq(gl.getParameter(gl.CURRENT_PROGRAM)===program,true);gl.finish();eq(gl.getError(),gl.NO_ERROR);const pixels=new Uint8Array(480*320*4);gl.readPixels(0,0,480,320,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return {stats,pixels};}
 const diff=(x,y)=>{let count=0;for(let i=0;i<x.length;i+=4)if(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2])count++;return count;};
 const snap=async()=>{const s=await world.transactions.snapshot();eq(s.ok,true);eq(s.revision,rev);return s;};
 async function action(kind,id,r,expected=true){const attemptId='attempt-'+kind+'-'+rev,sourceRevision='terrain:'+terrainRevision();obs={...scope,...ps,kind,identity:id,attemptId,sourceRevision,shrineRevision:r,physicalVisit:true,naturalObservation:true};const q={actorId,source:'ancients:'+kind,attemptId,sourceRevision,expectedRevision:rev,evidence:JSON.stringify(obs)};const result=await world.transactions.commit(q);eq(result.ok,expected);if(expected){rev++;committedRevision=rev;}return {q,result};}
 const ray=row=>{const box=asset.collisionBoxes[0],center=box.slice(0,3).map((v,i)=>row.cell[i]+(v+box[i+3])/2);return {eye:[center[0],row.cell[1]+2,center[2]],dir:[0,-1,0]};};
 function physical(row,present){const r=ray(row),target=view.target(r.eye,r.dir);eq(target.ok,true);eq(target.hit?.kind,present?'ancients-statue':'terrain');if(present)eq(target.hit.identity,row.identity);const box=asset.collisionBoxes[0],p=[row.cell[0]+(box[0]+box[3])/2,row.cell[1]+.01,row.cell[2]+(box[2]+box[5])/2];eq(collides(terrain,...p),false);const hit=view.body(...p);eq(hit.ok,true);eq(hit.statue,present);eq(hit.collides,present);const sweep=view.sweep([p[0],p[1],row.cell[2]-1],p);eq(sweep.ok,true);eq(!!sweep.hit,present);}
 try{
 world=await open();eq((await world.transactions.initialize()).ok,true);await action('discover',a.identity,0);await action('discover',b.identity,0);view=makeView();eq(await view.refresh(ids),true);
 const beforeA=frame(a),baseA=frame(a,false),beforeB=frame(b),baseB=frame(b,false);const visibleA=diff(beforeA.pixels,baseA.pixels),visibleB=diff(beforeB.pixels,baseB.pixels);ok(visibleA>10);ok(visibleB>10);eq(beforeA.stats.instances,2);physical(a,true);physical(b,true);
 const baseline=await snap();await action('destroy',a.identity,1,false);eq((await snap()).raw,baseline.raw);eq(JSON.stringify(terrain.save()),saved);
 // External owner explicitly authorizes destruction of this projected object.
 // No separate voxel write: canonical tombstone is the only removal authority.
 removal=true;const destroyed=await action('destroy',a.identity,1);eq(view.target(...Object.values(ray(a))).ok,false);eq(view.stats().instances,0);eq(await view.refresh(ids),true);eq(view.stats().instances,1);
 const afterA=frame(a),afterB=frame(b);eq(diff(afterA.pixels,baseA.pixels),0);eq(diff(afterB.pixels,beforeB.pixels),0);physical(a,false);physical(b,true);eq(JSON.stringify(terrain.save()),saved);
 const final=await snap();eq(JSON.parse(JSON.parse(final.raw).state).inventory,{stock:{clay:3}});eq(JSON.parse(JSON.parse(final.raw).state).health,19);
 view.close();await world.close();terrain.landmarkCache.clear();terrain.liveDistrictCache.clear();world=await open();view=makeView();eq((await snap()).raw,final.raw);eq((await world.transactions.recover(destroyed.q)).receipt,destroyed.result.receipt);eq(await view.refresh(ids),true);eq(diff(frame(a).pixels,baseA.pixels),0);physical(a,false);physical(b,true);
 // Actual edit invalidates the old projection; exact authored support loss
 // denies re-admission. Restoring fixture terrain does not restore tombstone.
 const support=[b.cell[0],b.cell[1]-1,b.cell[2]],material=terrain.get(...support);ok(terrain.set(...support,BLOCK.AIR));eq(view.target(...Object.values(ray(b))).ok,false);eq(await view.refresh(ids),false);ok(terrain.set(...support,material));eq(JSON.stringify(terrain.save()),saved);eq(await view.refresh(ids),true);physical(a,false);physical(b,true);
 allow=false;eq(await view.refresh(ids),false);eq(view.stats().instances,0);allow=true;eq(await view.refresh(ids),true);writer=false;eq(view.render({}).draws,0);eq(view.stats().bytes,0);eq(view.stats().closed,true);
 return {assertions:n,actualWebGL2:true,authoredTerrainCells:architecture,actualTerrainVertices:vertices,visiblePixelsA:visibleA,visiblePixelsB:visibleB,destroyedPixelDifference:0,protectedPixelDifference:0,permanentTombstone:true,terrainSaveUnchanged:true,actualRestart:true,collisionAndRaySuppressed:true,gpuBytesAfterClose:view.stats().bytes,revision:rev};
 }finally{view?.close();await world?.close();for(const m of terrainMeshes.values()){gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.buf);}gl.deleteProgram(program);}
}
