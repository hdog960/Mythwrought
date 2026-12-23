import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {FourRegionWorld,fourRegionProfile} from '../../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {collides} from '../../src/voxel.mjs';
import {createM7MobCollisionReader} from '../../src/mobs/ecosystem-world-geometry.mjs';
import {createMobHostView} from '../../src/mobs/host-view.mjs';
import {runtimeSectionForY} from '../../src/world-height.mjs';
import {surveyedFrontierFauna,BELLFLOAT_SPECIES} from '../../src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';
import {worldGeneratorForStructure} from '../../src/veilreach-expansion/frontier-structure-catalog.mjs';
import {traverseRetainedDescent} from '../../src/living-underworld/retained-switchback-descent-route.mjs';

const [output]=process.argv.slice(2);
assert.ok(output,'Pass a fresh Halflight fauna report path');
const seed=27206,generator=worldGeneratorForStructure('halflight-cairns');
const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
const saved=JSON.stringify(world.save());
const query=createMobHostView(createM7MobCollisionReader(world),{sectionAt:runtimeSectionForY,resident:()=>true,revision:()=>0});
const owner=surveyedFrontierFauna(world).find(({species})=>species.id===BELLFLOAT_SPECIES);
assert.ok(owner);
const {perch,species}=owner;
assert.deepEqual(perch,[634.5,142,594.5]);
assert.equal(owner.territorialCombat,true);
assert.equal(species.combat.damage,2);
assert.deepEqual(['day','dusk','night','dawn'].filter(owner.active),['night','dawn']);

const airborne=[perch[0],perch[1]+2.2,perch[2]];
const originalBody={id:'mount-probe',origin:perch,position:airborne,grounded:false,motionMode:'fly',health:species.combat.health,species};
const center=[airborne[0],airborne[1]+species.body.height*.6,airborne[2]];
const chosen=[];
for(let x=622;x<=649;x++)for(let y=138;y<=149;y++)for(let z=580;z<=610;z++){
  const stance=[x+.5,y,z+.5],distance=Math.hypot(...stance.map((n,i)=>n-perch[i]));
  if(distance<species.perception.sight+2.5||distance>14||!owner.observe(query,stance)||collides(world,...stance)||
     !collides(world,stance[0],stance[1]-.02,stance[2]))continue;
  const eye=[stance[0],y+1.55,stance[2]];
  const ray=center.map((n,i)=>n-eye[i]),length=Math.hypot(...ray),direction=ray.map(n=>n/length);
  const sight=owner.readObservation(originalBody,query,stance,eye,direction);
  if(!sight)continue;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const path=[{x:x+dx,feet:y,z:z+dz},{x,feet:y,z}];
    const forward=traverseRetainedDescent(world,path),reverse=traverseRetainedDescent(world,path.toReversed());
    if(!forward.ok||!reverse.ok)continue;
    chosen.push({stance,approach:[x+dx+.5,y,z+dz+.5],distance,sight,forward,reverse});
    break;
  }
}
chosen.sort((a,b)=>a.distance-b.distance);
const witness=chosen[0];
assert.ok(witness);
const thresholdPoint=[631.5,142,589.5];
assert.equal(collides(world,...thresholdPoint),false);
assert.equal(collides(world,thresholdPoint[0],thresholdPoint[1]-.02,thresholdPoint[2]),true);
assert.equal(owner.directive(originalBody,query,8,thresholdPoint),null);
assert.equal(owner.directive(originalBody,query,8,witness.stance).heading.mode,'fly');
assert.equal(JSON.stringify(world.save()),saved);
const {stance,approach,distance,forward,reverse}=witness;
const report={seed,results:[{layout:'lantern-confluence',generator,
  observed:[{id:species.id,perch,stance,approach,flyer:true,forward,reverse}],
  source:{originalInscription:thresholdPoint,territorialSight:species.perception.sight,originalDamage:species.combat.damage,
    originalHealth:species.combat.health,activePhases:['night','dawn'],observationDistance:distance,candidateStances:chosen.length,
    ownerDelegatedTerritorialCombat:true,shapeUnchanged:true}}]};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({generator,perch,stance,approach,originalPhases:['night','dawn'],candidateStances:chosen.length}));
