// S69 isolated canonical statue projection: no numeric block ID, terrain
// writes, drops, natural generation, or independent persistent state.
import {readPoweredStatuePresentation} from './powered-statue-presentation.mjs';
import {createOrientedStatueResidency} from './oriented-statue-residency.mjs';
import {effectiveShrines} from '../age-of-ancients/complete-catalog.mjs';
import {knownLifecycle} from '../age-of-ancients/blessing-policy.mjs';
import {createPackedStatues} from '../age-of-ancients/statue-packed.mjs';
import {raycastShapes,rotateShape} from '../voxel-shape-interactions.mjs';
import {sweepStatueBody} from '../age-of-ancients/statue-body-sweep.mjs';
import {BLOCK,raycast,collides,BODY_RADIUS,BODY_HEIGHT} from '../voxel.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),int=p=>point(p)&&p.every(Number.isSafeInteger);
const plans=new Map(effectiveShrines.map(p=>[p.slug,p]));
export function orientedCell(p,origin,turn){if(!int(p)||!int(origin)||!Number.isInteger(turn)||turn<0||turn>3)throw Error('invalid rotation');let [x,y,z]=p;for(let i=0;i<turn;i++)[x,z]=[-z-1,x];return [x+origin[0],y+origin[1],z+origin[2]];}
const empty=()=>({ok:false,reason:'stale-projection'}),LIMIT=512*1024;
const VS=`#version 300 es
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
layout(location=3) in vec3 aEmission;
uniform float uPowered;
out vec3 vEmission;
uniform vec3 uCell,uEye,uForward,uRight,uUp;
uniform float uAspect,uTan;uniform int uTurn;
out vec2 vUV;
out float vShade;
void main(){vec3 p=aPosition,n=aNormal;for(int i=0;i<uTurn;i++){p=vec3(1.-p.z,p.y,p.x);n=vec3(-n.z,n.y,n.x);}vec3 d=p+uCell-uEye;float z=dot(d,uForward);gl_Position=vec4(dot(d,uRight)/(uAspect*uTan),dot(d,uUp)/uTan,1.0015*z-.1501,z);vUV=aUV;vEmission=aEmission*uPowered;vShade=.65+.35*max(0.,dot(n,normalize(vec3(.4,.8,.3))));}`;
const FS=`#version 300 es
precision highp float;
in vec2 vUV;in float vShade;in vec3 vEmission;uniform sampler2D uAtlas;out vec4 color;
void main(){color=vec4(min(vec3(1.),texture(uAtlas,vUV).rgb*vShade+vEmission),1.);}`;
function program(gl){
 const shaders=[];let p;
 try{for(const [type,source] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const s=gl.createShader(type);if(!s)throw Error('shader allocation');shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));}
 p=gl.createProgram();if(!p)throw Error('program allocation');for(const s of shaders)gl.attachShader(p,s);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;
 }catch(e){if(p)gl.deleteProgram(p);throw e;}finally{for(const s of shaders)gl.deleteShader(s);}
}
export function createPoweredPhysicalStatues({world,terrain,terrainRevision,worldKey,actorId,gl,isCurrent,readPlacement,verifyPlacement,verifyCommittedRevision,verifyPoweredDelivery,limit=LIMIT}={}){
 if(![terrainRevision,isCurrent,readPlacement,verifyPlacement,verifyCommittedRevision,verifyPoweredDelivery].every(f=>typeof f==='function')||typeof terrain?.get!=='function'||!gl||!Number.isSafeInteger(limit)||limit<64024||limit>LIMIT)throw Error('Missing physical statue authority');
 const atlas=createPackedStatues(),gpu=program(gl),uniform=Object.fromEntries(['uCell','uEye','uForward','uRight','uUp','uAspect','uTan','uAtlas','uTurn','uPowered'].map(k=>[k,gl.getUniformLocation(gpu,k)]));
 const tex=gl.createTexture();if(!tex){gl.deleteProgram(gpu);throw Error('atlas allocation');}
 const previousTexture=gl.getParameter(gl.TEXTURE_BINDING_2D),unpackBuffer=gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING);
 const unpackKeys=[gl.UNPACK_ALIGNMENT,gl.UNPACK_ROW_LENGTH,gl.UNPACK_SKIP_PIXELS,gl.UNPACK_SKIP_ROWS,gl.UNPACK_IMAGE_HEIGHT,gl.UNPACK_SKIP_IMAGES,gl.UNPACK_FLIP_Y_WEBGL,gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,gl.UNPACK_COLORSPACE_CONVERSION_WEBGL];
 const unpack=unpackKeys.map(k=>gl.getParameter(k));
 try{gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);for(const k of unpackKeys)gl.pixelStorei(k,k===gl.UNPACK_ALIGNMENT?1:k===gl.UNPACK_COLORSPACE_CONVERSION_WEBGL?gl.NONE:0);
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,atlas.width,atlas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas.atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(gl.getError()!==gl.NO_ERROR)throw Error('atlas upload');
 }catch(e){gl.deleteTexture(tex);gl.deleteProgram(gpu);throw e;}finally{gl.bindTexture(gl.TEXTURE_2D,previousTexture);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,unpackBuffer);unpackKeys.forEach((k,i)=>gl.pixelStorei(k,unpack[i]));}
 let closed=false,busy=false,staged=null,bytes=atlas.atlas.byteLength,high=bytes,instances=[];
 const current=()=>{try{return !closed&&!gl.isContextLost()&&isCurrent()===true&&world.isCurrent()===true;}catch{return false;}};
 function clear(){for(const r of instances){gl.deleteVertexArray(r.vao);for(const b of r.buffers)gl.deleteBuffer(b);bytes-=r.bytes;}instances=[];staged=null;}
 function close(){if(closed)return;closed=true;clear();cpu.close();gl.deleteTexture(tex);gl.deleteProgram(gpu);bytes=0;}
 function matches(f){try{return current()&&terrainRevision()===f.terrainRevision&&verifyCommittedRevision(f)===true&&current()&&terrainRevision()===f.terrainRevision;}catch{return false;}}
 function physical(p,snap){
  try{
   const parsed=knownLifecycle.parseIdentity(p.identity),plan=plans.get(parsed?.slug);
   if(!plan||parsed.worldKey!==worldKey||!int(p.cell)||!int(p.origin)||!same(parsed.cell,p.origin)||!Number.isInteger(p.turn)||p.turn<0||p.turn>3||
      p.terrainRevision!==terrainRevision()||p.revision!==snap.revision||!same(p.scope,snap.scope)||
      !same(p.cell,orientedCell(plan.statue,p.origin,p.turn))||terrain.get(...p.cell)!==BLOCK.AIR||
      verifyPlacement(p,snap)!==true)return false;
   // Exact original authored material witness; no implicit replacement or
   // architecture mutation. Intentionally conservative when architecture edited.
   return plan.cells.every(([x,y,z,id])=>terrain.get(...orientedCell([x,y,z],p.origin,p.turn))===id)&&p.terrainRevision===terrainRevision();
  }catch{return false;}
 }
 const cpu=createOrientedStatueResidency({world,worldKey,actorId,isCurrent:current,readPlacement,verifyPlacement:physical,limit});
 function upload(row,power){
  const m=row.mesh,cost=m.positions.byteLength+m.normals.byteLength+m.uv.byteLength+m.awakenedEmission.byteLength+m.indices.byteLength;
  if(bytes+cost>limit)throw Error('statue GPU budget');
  const vao=gl.createVertexArray(),buffers=[];if(!vao)throw Error('vao allocation');
  const priorVAO=gl.getParameter(gl.VERTEX_ARRAY_BINDING),priorBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  try{gl.bindVertexArray(vao);
   for(const [loc,data,size,type] of [[0,m.positions,3,gl.FLOAT],[1,m.normals,3,gl.BYTE],[2,m.uv,2,gl.FLOAT],[3,m.awakenedEmission,3,gl.FLOAT]]){const b=gl.createBuffer();if(!b)throw Error('buffer allocation');buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,false,0,0);}
   const b=gl.createBuffer();if(!b)throw Error('index allocation');buffers.push(b);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);
   if(gl.getError()!==gl.NO_ERROR)throw Error('statue upload failure');
   const shape=rotateShape({boxes:row.collisionBoxes.map(box=>box.map((v,i)=>v-row.cell[i%3]))},row.turn);
   instances.push({identity:row.identity,cell:[...row.cell],turn:row.turn,power,shape,vao,buffers,bytes:cost,count:m.indices.length});bytes+=cost;high=Math.max(high,bytes);
  }catch(e){gl.deleteVertexArray(vao);for(const b of buffers)gl.deleteBuffer(b);throw e;}finally{gl.bindVertexArray(priorVAO);gl.bindBuffer(gl.ARRAY_BUFFER,priorBuffer);}
 }
 async function refresh(ids){
  if(busy||!current()){if(!current())close();return false;}
  busy=true;clear();const revision=terrainRevision();
  try{
   if(!Array.isArray(ids)||ids.length<1||ids.length>8)return false;
   const power=await readPoweredStatuePresentation({world,worldKey,actorId,identities:ids,isCurrent:current,verifyDelivery:verifyPoweredDelivery});
   if(!power)return false;
   const result=await cpu.consume(ids,(rows,snap)=>{
    if(power.revision!==snap.revision||!same(power.scope,snap.scope))return false;
    const facts=Object.freeze({scope:snap.scope,revision:snap.revision,terrainRevision:revision,identities:Object.freeze([...ids])});
    if(!matches(facts))return false;
    const seen=new Set();for(const row of rows){if(row.suppressed)continue;const key=row.cell.join(',');if(seen.has(key))return false;seen.add(key);upload(row,power.rows.find(f=>f.identity===row.identity)??null);}
    if(!matches(facts))return false;staged=facts;return true;
   });
   if(!result||!staged||!matches(staged)){clear();return false;}return true;
  }catch{clear();return false;}finally{busy=false;}
 }
 function usable(){if(!current()){close();return false;}if(busy||!staged)return false;if(!matches(staged)){clear();return false;}return true;}
 function target(eye,direction,max=6){
  if(!usable())return empty();
  if(!point(eye)||!point(direction)||Math.hypot(...direction)<1e-9||!Number.isFinite(max)||max<=0||max>7)return {ok:false,reason:'invalid-ray'};
  const base=raycast(terrain,eye,direction,max);
  const byCell=new Map(instances.map(r=>[r.cell.join(','),r]));
  const hit=raycastShapes(eye,direction,(x,y,z)=>byCell.get([x,y,z].join(','))?.shape??null,max);
  if(!usable())return empty();
  return {ok:true,hit:hit&&(!base||hit.distance<base.distance-1e-8)?{kind:'ancients-statue',identity:byCell.get(hit.cell.join(',')).identity,...hit}:base?{kind:'terrain',...base}:null};
 }
 function body(x,y,z){
  if(!usable())return empty();const p=[x,y,z];if(!point(p))return {ok:false,reason:'invalid-body'};
  const solid=collides(terrain,x,y,z);
  const statue=instances.some(r=>sweepStatueBody(p,p,r.cell,r.shape,BODY_RADIUS,BODY_HEIGHT)!==null);
  return usable()?{ok:true,collides:solid||statue,terrain:solid,statue}:empty();
 }
 function sweep(start,end){
  if(!usable())return empty();if(!point(start)||!point(end)||Math.hypot(...end.map((v,i)=>v-start[i]))>8)return {ok:false,reason:'invalid-sweep'};
  let hit=null;for(const r of instances){const t=sweepStatueBody(start,end,r.cell,r.shape,BODY_RADIUS,BODY_HEIGHT);if(t!==null&&(!hit||t<hit.fraction))hit={identity:r.identity,fraction:t};}
  // Statue-only sweep. Original terrain/controller sweep remains authoritative.
  return usable()?{ok:true,hit}:empty();
 }
 function render(camera){
  if(!usable())return {draws:0,instances:0};
  if(!camera||![camera.eye,camera.forward,camera.right,camera.up].every(point)||!Number.isFinite(camera.aspect)||camera.aspect<=0)return {draws:0,instances:0};
  const prevProgram=gl.getParameter(gl.CURRENT_PROGRAM),prevVAO=gl.getParameter(gl.VERTEX_ARRAY_BINDING),active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const prevTex=gl.getParameter(gl.TEXTURE_BINDING_2D),sampler=gl.getParameter(gl.SAMPLER_BINDING),depth=gl.isEnabled(gl.DEPTH_TEST),blend=gl.isEnabled(gl.BLEND),cull=gl.isEnabled(gl.CULL_FACE),mask=gl.getParameter(gl.DEPTH_WRITEMASK),func=gl.getParameter(gl.DEPTH_FUNC),colorMask=gl.getParameter(gl.COLOR_WRITEMASK);
  let draws=0,powered=0;
  try{gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.colorMask(true,true,true,true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.bindSampler(0,null);gl.useProgram(gpu);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(uniform.uAtlas,0);for(const [k,v] of [['uEye',camera.eye],['uForward',camera.forward],['uRight',camera.right],['uUp',camera.up]])gl.uniform3fv(uniform[k],v);gl.uniform1f(uniform.uAspect,camera.aspect);gl.uniform1f(uniform.uTan,Math.tan(Math.PI/5));
   for(const r of instances){gl.uniform3fv(uniform.uCell,r.cell);gl.uniform1i(uniform.uTurn,r.turn);let lit=false;try{lit=r.power!==null&&verifyPoweredDelivery(JSON.parse(JSON.stringify(r.power)))===true;}catch{}gl.uniform1f(uniform.uPowered,lit?1:0);if(lit)powered++;gl.bindVertexArray(r.vao);gl.drawElements(gl.TRIANGLES,r.count,gl.UNSIGNED_SHORT,0);draws++;}return {draws,instances:instances.length,powered};
  }finally{gl.bindVertexArray(prevVAO);gl.bindTexture(gl.TEXTURE_2D,prevTex);gl.bindSampler(0,sampler);gl.activeTexture(active);gl.useProgram(prevProgram);gl.depthMask(mask);gl.depthFunc(func);gl.colorMask(...colorMask);for(const [k,v] of [[gl.DEPTH_TEST,depth],[gl.BLEND,blend],[gl.CULL_FACE,cull]])v?gl.enable(k):gl.disable(k);}
 }
 return Object.freeze({refresh,target,body,sweep,render,close,stats:()=>({bytes,highWater:high,instances:instances.length,cpu:cpu.stats(),closed})});
}
