import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [oldRoot, newRoot, output] = process.argv.slice(2);
assert.ok(oldRoot && newRoot && output, 'Pass a baseline repo, a comparison repo and an output path');
function load(root, file) {
  return import(pathToFileURL(join(root, file)).href);
}
const contexts = await Promise.all([oldRoot, newRoot].map(async root => ({
  ...await load(root, 'src/aetherwilds/provider.mjs'),
  ...await load(root, 'src/aetherwilds/composed-world.mjs'),
  ...await load(root, 'src/world-ascension/aetherwilds-arrival.mjs'),
  ...await load(root, 'src/environment-ground.mjs'),
})));
const bytesOf = array => Buffer.from(array.buffer, array.byteOffset, array.byteLength);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const median = samples => samples.toSorted((a,b)=>a-b)[Math.floor(samples.length/2)];
const medianPair = samples => samples.map(samples => Number(median(samples).toFixed(2)));
const profiles = context => [
  [19, undefined],
  [-941, context.WORLD_ASCENSION_AETHERWILDS_OUTER_VERDANT_GATEWAY_GENERATOR],
  [-757, context.WORLD_ASCENSION_AETHERWILDS_DREADMIRE_SHADOW_GENERATOR],
];
const locations = [];
const regionSampler = contexts[0].createAetherwildsProvider({worldSeed:19, isolatedCandidate:true});
for(let z=-4608;z<=4608;z+=64) for(let x=-4608;x<=4608;x+=64) {
  const p=regionSampler.surface(x,z);
  if (!locations.some(row=>row.biome===p.biome&&row.transition===(p.biomeWeights.filter(w=>w>0).length>1)))
    locations.push({x,z,biome:p.biome,transition:p.biomeWeights.filter(w=>w>0).length>1});
  if(locations.length===12) break;
}
assert.equal(locations.length,12);
function compareTerrain(context) {
  const base = context.createAetherwildsProvider({worldSeed:19, isolatedCandidate:true});
  const composed = context.createComposedWorld(base,{expandedMorphology:true});
  const hash = createHash('sha256');
  let columns = 0;
  let cells = 0;
  for (const {x,z} of locations) {
    for(let dz=-20;dz<=20;dz++) for(let dx=-20;dx<=20;dx++){
      const X=x+dx,Z=z+dz;
      const p=base.surface(X,Z), c=composed.surface(X,Z);
      hash.update(JSON.stringify([p,c]));
      columns++;
      for(const y of [-210,-169,-88,-66,-57,-51,-43,-27,c.height-1,c.height,c.height+1,c.height+3,128,145,171,183,206,256]) {
        hash.update(composed.cell(X,y,Z)+'\u0000');
        cells++;
      }
    }
  }
  for(const x of [-1073741823,-769,-768,-1,0,1,767,768,1073741823])
    for(const z of [-1073741823,-768,0,768,1073741823]) hash.update(JSON.stringify(base.surface(x,z)));
  return {columns,cells,digest:hash.digest('hex')};
}
function timedStage(context, index) {
  const [seed,generator]=profiles(context)[index];
  const start=performance.now();
  const terrain=context.createAetherwildsArrival(seed,{generator});
  const {batch,budget}=terrain.stageArrival();
  const ms=performance.now()-start;
  const digestRows=batch.map(owner=>[owner.key,digest(bytesOf(owner.vertices))]);
  return {ms, seed,generator,arrival:terrain.arrival,budget,digestRows};
}
const terrain = contexts.map(compareTerrain);
assert.deepEqual(terrain[0],terrain[1]);
const profilesOutput=[];
for (let index=0;index<profiles(contexts[0]).length;index++) {
  const elapsed=[[],[]];
  let state;
  for(let round=0;round<7;round++) for(const i of (round%2 ? [1,0] : [0,1])) {
    const {ms,...exact}=timedStage(contexts[i],index);
    state??=exact;
    assert.deepEqual(exact,state);
    if(round) elapsed[i].push(ms);
  }
  profilesOutput.push({...state,timingSamplesMs:elapsed.map(list=>list.map(ms=>Number(ms.toFixed(2)))),medianMs:medianPair(elapsed)});
}
const evidence={scope:'Native Aetherwilds terrain and complete four-owner arrivals. Node desktop timing only.',
  versions:{old:oldRoot,new:newRoot},locations,terrain:terrain[0],profiles:profilesOutput};
await writeFile(output,JSON.stringify(evidence,null,2)+'\n');
console.log(JSON.stringify({terrain:terrain[0],profiles:profilesOutput.map(r=>[r.seed,r.budget.bytes,r.medianMs])}));
