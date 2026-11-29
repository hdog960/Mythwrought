// Original staged scenery plan diagnostic. Not a live harvest eligibility port:
// tombstones, loaded scene visibility, source revision and owner approval remain external.
import {FourRegionWorld,isEnvironmentGenerator} from '../manual-biomes/profile-world.mjs';
import {planEnvironmentalScenery} from '../nonblock/staged-habitats.mjs';
import {describeCandidateObject} from '../nonblock/candidate-scene.mjs';
const fungus=new Set(['scene48:button-mushroom','scene48:lantern-mushroom','scene48:ringed-morel','scene48:inkcap-cluster','scene48:velvet-cup','scene48:clustered-toadstools','scene48:shelf-fungus']);
export function probePlannedFungi(world,cx,cz){
 if(!world||Object.getPrototypeOf(world)!==FourRegionWorld.prototype||
    !isEnvironmentGenerator(world.generationProfile?.generator)||
    ![cx,cz].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<625))return Object.freeze([]);
 const rows=planEnvironmentalScenery(world,cx,cz),found=[],seen=new Set();
 for(const row of rows){
   if(!fungus.has(row.sceneId)||Math.floor(row.anchor[0]/16)!==cx||Math.floor(row.anchor[2]/16)!==cz)continue;
   const d=describeCandidateObject(world.seed,row);
   if(seen.has(d.instanceKey))continue;
   seen.add(d.instanceKey);
   found.push(Object.freeze({kind:'planned-fungal-candidate',generator:world.generationProfile.generator,
      seed:world.seed,sceneId:d.sceneId,instanceKey:d.instanceKey,anchor:Object.freeze([...d.anchor]),eligibility:'unverified'}));
 }
 return Object.freeze(found);
}
