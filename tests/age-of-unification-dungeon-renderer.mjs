// Exact-source native harness. Mock GL checks admission and draw accounting, not GPU execution.
import {meshes} from '../mob-preview/models.mjs';
import {speciesRegistry} from '../src/mobs/species.mjs';
import {LIVE_PROJECTILE_IDS} from '../src/mobs/live-projectile-budget.mjs';
import {createLiveMobRenderer} from '../src/mobs/live-render.mjs';
import {FD_SPECIES} from '../src/forgotten-depths/encounters.mjs';
import {FD_BOSSES} from '../src/forgotten-depths/bosses.mjs';
import {createDungeonRenderModels} from '../src/forgotten-depths/render-models.mjs';
const dungeon=createDungeonRenderModels(),again=createDungeonRenderModels();
let checks=0;const ok=x=>{checks++;if(!x)throw Error('model check '+checks);};
const ids=[...FD_SPECIES,...FD_BOSSES].map(x=>x.id),sigs=new Set();
ok(FD_SPECIES.length===20);ok(FD_BOSSES.length===6);ok(Object.keys(dungeon).length===26);ok(Object.isFrozen(dungeon));ok(new Set(ids).size===26);
for(const id of ids){const v=dungeon[id];ok(v instanceof Float32Array);ok(v.length>0&&v.length%21===0&&v.length<=64*36*7);ok(v.every(Number.isFinite));ok(v.every((x,i)=>i%7<3||i%7===6||x>=0&&x<=1));ok(!Object.hasOwn(meshes,id));ok(v.length===again[id].length&&v.every((x,i)=>x===again[id][i]));sigs.add(JSON.stringify(Array.from(v)));}
ok(sigs.size===26);
function rendererSuite(dungeon,createLiveMobRenderer,meshes,speciesRegistry,LIVE_PROJECTILE_IDS){
 let checks=0;const ok=x=>{checks++;if(!x)throw Error('renderer check '+checks);};
 const original=speciesRegistry.map(s=>s.id),ids=Object.keys(dungeon);
 ok(original.length===40);ok(new Set(original).size===40);ok(ids.length===26);
 const mock=()=>{let next=0,draws=[],live=new Set(),lost=false,uploads=0;
  const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,DYNAMIC_DRAW:7,FLOAT:8,TRIANGLES:9,
   createShader:()=>({n:++next}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:()=>({n:++next}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,deleteProgram(){},getUniformLocation:(_p,n)=>n,
   createVertexArray(){const x={n:++next};live.add(x);return x;},createBuffer(){const x={n:++next};live.add(x);return x;},deleteVertexArray:x=>live.delete(x),deleteBuffer:x=>live.delete(x),bindVertexArray(){},bindBuffer(){},bufferData(){},enableVertexAttribArray(){},vertexAttribPointer(){},vertexAttribDivisor(){},useProgram(){},uniform3fv(){},uniform1f(){},isContextLost:()=>lost,
   bufferSubData(_target,_offset,data,_start,count){if(count>data.length)throw Error('scratch overflow');uploads++;},drawArraysInstanced(_mode,_first,count,n){draws.push({count,n});}};
  return {gl,draws,live,uploads:()=>uploads,lose:()=>{lost=true;}};};
 const view={eye:[0,0,0],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:2,light:[1,1,1],fog:[0,0,0],time:1};
 const entity=(id,x=1,state='alive')=>({species:{id},position:[x,0,1],velocity:[1,0,0],yaw:0,state,visual:'attack'});
 const a=mock(),legacy=createLiveMobRenderer(a.gl);
 ok(legacy.render([entity(ids[0])],view).actors===0);
 ok(legacy.render(original.map(id=>entity(id)),view).actors===8);legacy.dispose();ok(a.live.size===0);
 const b=mock(),r=createLiveMobRenderer(b.gl,{dungeonModels:dungeon});
 for(const id of ids){const before=b.draws.length;const out=r.render([entity(id)],view);ok(out.actors===1);ok(b.draws.length===before+1&&b.draws.at(-1).count===dungeon[id].length/7);ok(r.stats().models<=12);}
 ok(r.stats().models===12);ok(b.live.size===36);
 const mixed=[...ids.slice(0,10).map(id=>entity(id)),...original.slice(0,10).map(id=>entity(id)),...LIVE_PROJECTILE_IDS.flatMap(id=>[entity(id),entity(id)])];
 const out=r.render(mixed,view);ok(out.actors===12);ok(out.models<=12);
 ok(r.render([entity('not-admitted'),entity(ids[0],33),entity(ids[1],1,'dormant'),entity(ids[2],1,'removed')],view).actors===0);
 b.lose();ok(r.render([entity(ids[0])],view).actors===0);r.dispose();ok(b.live.size===0);ok(r.stats().disposed);ok(r.render([entity(ids[0])],view).actors===0);
 const reject=v=>{let denied=false;try{createLiveMobRenderer(mock().gl,{dungeonModels:v});}catch{denied=true;}ok(denied);};
 reject({[original[0]]:dungeon[ids[0]]});reject({'bad id':dungeon[ids[0]]});reject({bad:new Float32Array(0)});reject({bad:new Float32Array(22)});reject({bad:new Float32Array(21).fill(NaN)});reject({bad:new Float32Array(21*1000)});reject(Object.fromEntries(Array.from({length:27},(_,i)=>['extra-'+i,dungeon[ids[0]]])));
 return checks;
}
console.log('Dungeon model assertions:',checks,'renderer mock assertions:',rendererSuite(dungeon,createLiveMobRenderer,meshes,speciesRegistry,LIVE_PROJECTILE_IDS));
