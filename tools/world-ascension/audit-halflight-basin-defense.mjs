import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {FourRegionWorld,fourRegionProfile} from '../../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {collides} from '../../src/voxel.mjs';
import {surveyedFrontierFauna,BELLFLOAT_SPECIES} from '../../src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import {worldGeneratorForStructure} from '../../src/veilreach-expansion/frontier-structure-catalog.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';
assert.ok(process.argv[2],'Pass a fresh Lantern Basin route report path');
const output=process.argv[2], seed=27206,generator=worldGeneratorForStructure('halflight-cairns');
const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const saved=JSON.stringify(world.save());
const {perch,species}=surveyedFrontierFauna(world).find(row=>row.species.id===BELLFLOAT_SPECIES);
const start=[624,142,600],stop=[631,142,589],pending=[[start]],seen=new Set([start.join()]);
const steps=[[1,0],[-1,0],[0,1],[0,-1]],position=([x,feet,z])=>({x,feet,z});
let track=null;
while(pending.length){
 const route=pending.shift(),p=route.at(-1);
 if(p.join()===stop.join()){track=route;break;}
 for(const [dx,dz] of steps)for(const dy of [0,-1,1]){
  const next=[p[0]+dx,p[1]+dy,p[2]+dz], [x,y,z]=next,key=next.join();
  if(seen.has(key)||x<622||x>639||y<140||y>144||z<585||z>603||
     collides(world,x+.5,y,z+.5)||!collides(world,x+.5,y-.002,z+.5))continue;
  const leg=[p,next].map(position);
  if(!traverseRetainedDescent(world,leg).ok||!traverseRetainedDescent(world,leg.toReversed()).ok)continue;
  seen.add(key);pending.push([...route,next]);
 }
}
assert.ok(track);
const points=track.map(position);
const forward=traverseRetainedDescent(world,points),reverse=traverseRetainedDescent(world,points.toReversed());
assert.ok(forward.ok&&reverse.ok);
assert.equal(JSON.stringify(world.save()),saved);
const report={seed,generator,perch,territory:species.behavior.territory,guardSight:species.perception.sight,
  observation: start,originalInscription:stop,track,forward,reverse,examined:seen.size,
  scope:'all-resident unedited original grounded path before any active territorial encounter'};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({track:track.length,forward,reverse,examined:seen.size}));
