import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const [checkout, arrivalPath, output, actualPath] = process.argv.slice(2);
const source=pathToFileURL(`${checkout}/src/`);
const existing=JSON.parse(await readFile(arrivalPath,'utf8'));
const {seed,accepted}=existing;
const actual=actualPath?JSON.parse(await readFile(actualPath,'utf8')):null;
const generator=actual?'mythwrought-world-ascension-v123':existing.generator;
assert.ok(accepted?.arrival&&accepted.owners.length===4);
const {x,feet,z}=accepted.arrival;
const arrivalMarker='  const arrival = alternateVerdant ? composedVerdantArrivalAt(composed, 492, -438) : composed.arrival();';
const wildlifeMarker='function sourceAnimals(seed, generator) {';
const query=actual?'':'?natural-new-verdant-habitat';
const arrivalUrl=new URL('world-ascension/aetherwilds-arrival.mjs'+query,source);
const wildlifeUrl=new URL('world-ascension/aetherwilds-native-wildlife.mjs'+query,source);
const homeKey=Symbol.for('mythwrought-original-30248-meadow-home');
const hook=actual?null:registerHooks({load(url,context,nextLoad){
  const result=nextLoad(url,context);
  if(url!==arrivalUrl.href&&url!==wildlifeUrl.href)return result;
  const code=Buffer.from(result.source).toString();
  if(url===arrivalUrl.href){
    assert.equal(code.split(arrivalMarker).length,2);
    return {...result,source:code.replace(arrivalMarker,
      `  const arrival = composedVerdantArrivalAt(composed,...${JSON.stringify(accepted.coordinate)});`)};
  }
  assert.equal(code.split(wildlifeMarker).length,2);
  return {...result,source:code.replace(wildlifeMarker,wildlifeMarker+
    '\n  const checkedHome=globalThis[Symbol.for("mythwrought-original-30248-meadow-home")];'+
    '\n  if(seed===30248&&checkedHome)return [surveyedAnimal(meadow.id,"cloudfinch",checkedHome,nativeIntent,[1,2])];')};
}});
const [{createAetherwildsArrival},{createAetherwildsWildlife,validAetherwildsWildlife},{createAetherwildsProvider},
  {createComposedWorld},{physicalRegionAt}]=await Promise.all([
  import(arrivalUrl),import(wildlifeUrl),import(new URL('aetherwilds/provider.mjs',source)),
  import(new URL('aetherwilds/composed-world.mjs',source)),import(new URL('world-height.mjs',source)),
]);
hook?.deregister();
const native=createAetherwildsArrival(seed,{generator});
assert.deepEqual(native.arrival,accepted.arrival);
const stage=native.stageArrival();
const owned=new Set(stage.batch.map(mesh=>mesh.key));
const view={resident:(x,y,z)=>owned.has(physicalRegionAt(x,y,z)?.key)};
const world=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true});
const handle=()=>({}),noop=()=>{};
const gl={createProgram:handle,createShader:handle,deleteProgram:noop,deleteShader:noop,compileShader:noop,
  shaderSource:noop,attachShader:noop,linkProgram:noop,getUniformLocation:handle,
  getProgramParameter:()=>true,getShaderParameter:()=>true,drawArraysInstanced:noop,isContextLost:()=>false};
const observer={x,feet,z,yaw:0,pitch:0};
const candidates=[];
for(let dz=-23;dz<=23;dz++)for(let dx=-23;dx<=23;dx++){
  const cx=Math.floor(x)+dx,cz=Math.floor(z)+dz,y=world.surface(cx,cz).height+1;
  const home=[cx+.5,y,cz+.5],distance=Math.hypot(home[0]-x,home[1]-feet,home[2]-z);
  if(actual&&home.some((value,axis)=>value!==actual.chosen.home[axis]))continue;
  if(distance<12||distance>=24||!view.resident(...home))continue;
  if(native.admitNativeHabitat('aw:meadow-glider',home,
      {playerDistance:distance,resident:true,capacityAvailable:true,occupied:false}))candidates.push({home,distance});
}
let chosen;
for(const {home,distance} of candidates.toSorted((a,b)=>a.distance-b.distance)){
  globalThis[homeKey]=home;
  const animals=createAetherwildsWildlife(gl,native,view);
  try{
    animals.advance(observer,1/30);
    const actor=animals.snapshot().meadowGlider, saved=animals.checkpoint();
    if(!actor||!saved)continue;
    assert.deepEqual(actor.originalHome,home);
    assert.ok(validAetherwildsWildlife(saved,seed,generator));
    const cold=createAetherwildsWildlife(gl,native,view,saved);
    try{
      assert.deepEqual(cold.checkpoint(),saved);
      assert.deepEqual(cold.snapshot().meadowGlider.originalHome,home);
      chosen={home,distance,actor,checkpoint:saved,coldExact:true};
    }finally{cold.close();}
    break;
  }finally{animals.close();}
}
delete globalThis[homeKey];
const report={seed,generator,originalArrival:accepted.arrival,candidates:candidates.length,chosen,owned:[...owned],
  scope:'Read-only original Meadow Glider model, native habitat admission, actual resident section test and cold record'};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,candidates:candidates.length,home:chosen?.home,actor:chosen?.actor,coldExact:chosen?.coldExact}));
if(actual&&!chosen)process.exitCode=1;
