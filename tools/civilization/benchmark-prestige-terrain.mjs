// Detached CPU checks only. Run from a full checkout with:
// node --expose-gc tools/civilization/benchmark-prestige-terrain.mjs [checkout-directory]
// Pass the unmodified checkout to reproduce the baseline in a fresh process.
// Timings exclude module loading, terrain generation, installed play and publication.
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
const root=process.argv[2]??'.';
const load=file=>import(pathToFileURL(resolve(root,file)));
const {rankOrdinaryHillParcels}=await load('tools/civilization/rank-ordinary-hill-parcels.mjs');
const {nominateFreshLot}=await load('tools/civilization/fresh-prestige-lots.mjs');
const {settlementBiomeAt}=await load('src/civilization/site-discovery.mjs');
const seed=1417612859,x=-4292,z=-2677,empty={trees:[]};
const site={center:[x,9,z],id:'civ:surface-v1:'+seed+':-6:-4',biome:settlementBiomeAt(x,z,seed),waterSamples:0};
const world={seed,base:{liveDistrictAt:()=>empty,surfaceLandmarkReserved:()=>false,
  wildsLandmarkCellsInChunk:()=>[]},get:(_a,y,_b)=>y===8?1:0};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

// The trace includes every call to the source route screen in original order,
// including rejections. Vary ties, two doors, irregular elevations and spacing.
function rankTrial(size,k,large=false) {
  const stride=size+1,startX=x-(size>>1),startZ=z-(size>>1);
  const top=new Int16Array(size*size),missing=new Uint32Array(stride*stride);
  for(let v=0;v<size;v++)for(let u=0;u<size;u++){
    const i=(v+1)*stride+u+1;
    missing[i]=missing[i-1]+missing[i-stride]-missing[i-stride-1]+Number(!large&&k%4===0&&(u*21+v*7+k)%47===3);
    top[v*size+u]=k%3===0?8:8+Math.round(3*Math.sin(u/9)+3*Math.cos(v/11))+(k%8===1&&u===20&&v===20?16:0);
  }
  const contract={dimensions:large?[22,12,18]:[5+k%13,13,7+k%9],setbacks:k%3,orientations:[2,1,3,0],
    entrances:[{at:[4,1,0],facing:'north',road:true},...(k%5===0?[{at:[0,1,3],facing:'west',road:true}]:[])]};
  const terrain={size,stride,startX,startZ,top,missing};
  const obs=[];
  const options={isReserved:(a,b)=>!large&&k%5===1&&(a%23===-13||b%31===-8),limit:large?12:[1,12,64,192][k%4],
    screenPose:({origin,turns})=>{
      obs.push([...origin,turns]);
      return !large&&(k%6===2||k%6===4&&origin[0]%3===0);
    }};
  if(large)global.gc?.();
  const start=performance.now();
  const result=rankOrdinaryHillParcels(world,site,contract,terrain,options);
  const ms=performance.now()-start;
  return {ms,digest:hash({result,obs}),eligible:result.candidates};
}

function freshTrial() {
  const flat={seed,edits:new Map(),environmentCaves:{get:()=>undefined},
    naturalUnderworldCutAt:()=>false,get:(_a,y,_b)=>y<=8?1:0};
  const contract={canonicalId:'r3:shop:'+site.biome+':medium:1',surfaceKinds:[site.biome],
    dimensions:[24,9,21],setbacks:1,orientations:[0,1,2,3],entrances:[{at:[4,1,0],facing:'north',road:true}]};
  let checked=0;
  const owners={seed,occupied:()=>false,review:()=>({clear:++checked===300})};
  const start=performance.now();
  const lot=nominateFreshLot(flat,site,contract,owners,{reach:64,step:5,hill:true});
  const ms=performance.now()-start;
  assert.deepEqual([checked,lot.center,lot.turns,lot.eligibleWindows],[300,[-4282,-2690],3,2036]);
  return {ms,digest:hash(lot),eligible:lot.eligibleWindows};
}
function summarize(trials){
  const {eligible,digest}=trials[0];
  assert(trials.every(t=>t.digest===digest&&t.eligible===eligible),'Non-deterministic nomination');
  const sorted=trials.map(t=>t.ms).sort((a,b)=>a-b);
  return {eligible,digest,medianMs:(sorted[Math.floor(sorted.length/2)]+sorted[Math.ceil(sorted.length/2)-1])/2,
    trialsMs:trials.map(t=>t.ms)};
}
const reference=hash(Array.from({length:100},(_,i)=>rankTrial(28+i%27,i).digest));
assert.equal(reference,'ce25f129e068143269fa934157ecd624162d09ce20a4000bacfe53763e41ac04',
  'Survey results or source-screen order changed from q1960');
const hill=summarize(Array.from({length:6},()=>rankTrial(385,2,true)));
const fresh=summarize(Array.from({length:5},()=>freshTrial()));
console.log(JSON.stringify({node:process.version,synthetic:true,reference,referenceCases:100,hill,fresh},null,2));
