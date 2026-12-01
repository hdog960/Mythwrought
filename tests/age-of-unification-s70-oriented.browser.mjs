import {VoxelWorld,BLOCK,meshChunk,chunkCoord,collides} from '../src/voxel.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {createOrientedPhysicalStatues} from '../src/age-of-integration/oriented-physical-statues.mjs';
import {createCanonicalAncientsRoutes} from '../src/age-of-integration/canonical-ancients-routes.mjs';
import {createContinuityCodec} from '../src/age-of-ancients/portable-continuity.mjs';
import {knownLifecycle,blessingPolicy} from '../src/age-of-ancients/blessing-policy.mjs';
import {effectiveShrines} from '../src/age-of-ancients/complete-catalog.mjs';
import {worldGeometry} from '../src/age-of-ancients/released-shape-geometry.mjs';
import {raycastShapes} from '../src/voxel-shape-interactions.mjs';
import {statueAssets} from '../src/age-of-ancients/statue-assets.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1600));},ok=a=>eq(!!a,true);
 const scope={worldId:'s70-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},worldKey='seed179-fixture',actorId='actor',ps={worldKey,actorId},codec=createContinuityCodec();
 const terrain=new VoxelWorld(179),terrainRevision=createMobSourceRevision(terrain),placements=new Map();
 let world,view,obs,rev=0,committedRevision=0,allow=true,removal=false,writer=true,architecture=0;
 const ids=[],rows=[],turns=new Set();
 const transform=([x,y,z],o,t)=>{const p=[[x,z],[-z-1,x],[-x-1,-z-1],[z,-x-1]][t];return [o[0]+p[0],o[1]+y,o[2]+p[1]];};
 for(const [i,plan] of effectiveShrines.entries()){
  const turn=1+i%3,origin=[40+(i%5)*40,13,40+Math.floor(i/5)*40],identity=knownLifecycle.create(worldKey,plan.slug,origin).identity,cell=transform(plan.statue,origin,turn),asset=statueAssets.entries.find(a=>a.statueId===plan.statueId);
  const occupied=new Set();for(const [x,y,z,id] of plan.cells){const p=transform([x,y,z],origin,turn);ok(terrain.set(...p,id));occupied.add(p.join(','));architecture++;}
  for(let dy=0;dy<3;dy++){const p=[cell[0],cell[1]+dy,cell[2]];if(!occupied.has(p.join(',')))ok(terrain.set(...p,BLOCK.AIR));}
  const g=worldGeometry({plan,asset},turn,origin);eq(g.statue,cell);turns.add(turn);ids.push(identity);placements.set(identity,{identity,origin,cell,turn});rows.push({identity,origin,cell,turn,asset,g,occupied,plan});
 }
 const saved=JSON.stringify(terrain.save()),codecState=codec.encode({version:1,...ps,records:[],blessings:blessingPolicy.initial(worldKey)},ps);
 const ports=()=>{const owner=createCanonicalAncientsRoutes({scope,worldKey,actorId,readObservation:()=>obs,verifyObservation:w=>allow&&placements.has(w.identity),verifyDelivery:()=>false,verifyRemoval:()=>false});
 return {base:{scope,initialState:JSON.stringify({ancientsEncoded:codecState,inventory:{stock:{clay:3}},health:19}),readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:owner.validate},lease:()=>writer,verifyAllWriters:()=>writer,routes:owner.routes,health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};};
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=192;const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});ok(gl);gl.viewport(0,0,192,192);gl.enable(gl.DEPTH_TEST);gl.clearColor(.02,.04,.06,1);
 const compile=(type,s)=>{const x=gl.createShader(type);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
 const vs=compile(gl.VERTEX_SHADER,'#version 300 es\nlayout(location=0)in vec3 p;layout(location=1)in vec3 rgb;uniform vec3 eye;out vec3 c;void main(){vec3 d=p-eye;float z=-d.y;gl_Position=vec4(d.x/.726542528,-d.z/.726542528,1.0015*z-.1501,z);c=rgb;}'),fs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec3 c;out vec4 color;void main(){color=vec4(c,1.);}');
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);ok(gl.getProgramParameter(program,gl.LINK_STATUS));gl.deleteShader(vs);gl.deleteShader(fs);
 const vao=gl.createVertexArray(),buf=gl.createBuffer(),texture=gl.createTexture(),sampler=gl.createSampler();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(const [loc,offset] of [[0,0],[1,12]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,offset);}gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_ALIGNMENT,8);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,3);
 let vertices=0,pixels=0,rays=0,bodyChecks=0,occlusions=0,stateChecks=0,gpuHigh=0,cpuHigh=0;
 const state=()=>[gl.getParameter(gl.CURRENT_PROGRAM)===program,gl.getParameter(gl.VERTEX_ARRAY_BINDING)===vao,gl.getParameter(gl.ARRAY_BUFFER_BINDING)===buf,gl.getParameter(gl.ACTIVE_TEXTURE),gl.getParameter(gl.TEXTURE_BINDING_2D)===texture,gl.getParameter(gl.UNPACK_ALIGNMENT),gl.getParameter(gl.UNPACK_ROW_LENGTH),gl.isEnabled(gl.DEPTH_TEST),gl.isEnabled(gl.BLEND),gl.isEnabled(gl.CULL_FACE),gl.getParameter(gl.DEPTH_WRITEMASK),gl.getParameter(gl.DEPTH_FUNC),gl.getParameter(gl.COLOR_WRITEMASK)];
 function mesh(row){const a=meshChunk(terrain,chunkCoord(row.cell[0]),chunkCoord(row.cell[2]));ok(a instanceof Float32Array);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);vertices+=a.length/9;return a.length/9;}
 function frame(row,count,draw,eyeHeight=2.8){
  const eye=[row.cell[0]+.5,row.cell[1]+eyeHeight,row.cell[2]+.5],camera={eye,forward:[0,-1,0],right:[1,0,0],up:[0,0,-1],aspect:1};
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.colorMask(true,true,true,true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniform3fv(gl.getUniformLocation(program,'eye'),eye);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,count);
  if(draw){gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.depthFunc(gl.ALWAYS);gl.enable(gl.BLEND);gl.enable(gl.CULL_FACE);gl.colorMask(false,true,false,true);gl.activeTexture(gl.TEXTURE0);gl.bindSampler(0,sampler);gl.activeTexture(gl.TEXTURE3);const before=state();eq(view.render(camera).draws,1);eq(state(),before);gl.activeTexture(gl.TEXTURE0);eq(gl.getParameter(gl.SAMPLER_BINDING)===sampler,true);gl.activeTexture(gl.TEXTURE3);stateChecks++;}
  gl.finish();eq(gl.getError(),gl.NO_ERROR);const p=new Uint8Array(192*192*4);gl.readPixels(0,0,192,192,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;
 }
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
 try{
 world=await openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});eq((await world.transactions.initialize()).ok,true);
 for(const row of rows){const attemptId='discover-'+rev,sourceRevision='terrain:'+terrainRevision();obs={...scope,...ps,kind:'discover',identity:row.identity,attemptId,sourceRevision,shrineRevision:0,physicalVisit:true,naturalObservation:true};const r=await world.transactions.commit({actorId,source:'ancients:discover',attemptId,sourceRevision,expectedRevision:rev,evidence:JSON.stringify(obs)});eq(r.ok,true);rev++;}committedRevision=rev;
 gl.useProgram(program);const prior=state();
 view=createOrientedPhysicalStatues({world,terrain,terrainRevision,worldKey,actorId,gl,isCurrent:()=>writer,readPlacement:(id,s)=>({...placements.get(id),scope:s.scope,revision:s.revision,terrainRevision:terrainRevision()}),verifyPlacement:()=>allow,verifyCommittedRevision:f=>f.revision===committedRevision});eq(state(),prior);
 for(const row of rows){
  const before=state();eq(await view.refresh([row.identity]),true);eq(state(),before);const stats=view.stats();gpuHigh=Math.max(gpuHigh,stats.highWater);cpuHigh=Math.max(cpuHigh,stats.cpu.highWater);eq(stats.cpu.pinned,0);eq(stats.instances,1);
  const count=mesh(row),base=frame(row,count,false),shown=frame(row,count,true),visible=diff(base,shown);if(visible<=10)throw Error('invisible '+row.plan.slug+' '+visible);pixels+=visible;
  // Independent original transformed shape ray grid, real terrain nearest-hit competition.
  for(let x=0;x<16;x++)for(let z=0;z<16;z++){const eye=[row.cell[0]+(x+.5)/16,row.cell[1]+1.01,row.cell[2]+(z+.5)/16],dir=[0,-1,0],expected=raycastShapes(eye,dir,row.g.getShape,3),actual=view.target(eye,dir,3);eq(actual.ok,true);const expectStatue=expected?.cell.join(',')===row.cell.join(',');eq(actual.hit?.kind==='ancients-statue',expectStatue);if(expectStatue)eq(Math.abs(actual.hit.distance-expected.distance)<1e-8,true);rays++;}
  const shape=row.g.getShape(...row.cell);for(const box of shape.boxes){const p=[row.cell[0]+(box[0]+box[3])/2,row.cell[1]+box[1]+.0001,row.cell[2]+(box[2]+box[5])/2],body=view.body(...p);eq(body.ok,true);eq(body.statue,true);eq(view.sweep([p[0],p[1],p[2]-.5],p).hit?.identity,row.identity);bodyChecks++;}
  const blocker=[row.cell[0],row.cell[1]+1,row.cell[2]];
  if(!row.occupied.has(blocker.join(','))&&occlusions<4){const old=terrain.get(...blocker);ok(terrain.set(...blocker,BLOCK.STONE));eq(view.target([blocker[0]+.5,blocker[1]+1.5,blocker[2]+.5],[0,-1,0]).ok,false);eq(await view.refresh([row.identity]),true);const cnt=mesh(row);eq(diff(frame(row,cnt,false),frame(row,cnt,true)),0);const hit=view.target([blocker[0]+.5,blocker[1]+1.5,blocker[2]+.5],[0,-1,0]);eq(hit.hit?.kind,'terrain');ok(terrain.set(...blocker,old));occlusions++;}
 }
 eq(rows.length,20);eq(turns.size,3);eq(occlusions,4);eq(JSON.stringify(terrain.save()),saved);
 const invalid=placements.get(ids[0]);placements.set(ids[0],{...invalid,turn:(invalid.turn+1)%4});eq(await view.refresh([ids[0]]),false);placements.set(ids[0],invalid);
 view.close();eq(view.stats().bytes,0);return {assertions:n,designs:rows.length,rotations:[...turns],authoredCells:architecture,terrainVertices:vertices,visiblePixels:pixels,rayGrid:rays,bodyBoxes:bodyChecks,occlusions,stateChecks,gpuHighWater:gpuHigh,cpuHighWater:cpuHigh,revision:rev,gpuBytesAfterClose:0};
 }finally{view?.close();await world?.close();gl.deleteSampler(sampler);gl.deleteTexture(texture);gl.deleteVertexArray(vao);gl.deleteBuffer(buf);gl.deleteProgram(program);}
}
