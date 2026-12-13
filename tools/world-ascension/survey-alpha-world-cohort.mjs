import {parseArgs} from 'node:util';
import {FourRegionWorld,fourRegionProfile,isCombinedSeedAdmissionRefusal} from '../../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR,
  WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR,
  WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR,WORLD_ASCENSION_NEEDLEWALK_GENERATOR,WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR}
  from '../../src/environment-ground.mjs';
import {extendedDungeonRegions} from '../../src/world-ascension/underworld-entrance.mjs';

const profiles=new Map([
  ['v48',WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR],
  ['v55',WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR],
  ['v56',WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR],
  ['v57',WORLD_ASCENSION_WINDCUT_HOLLOW_GENERATOR],
  ['v59',WORLD_ASCENSION_NEEDLEWALK_GENERATOR],
  ['v60',WORLD_ASCENSION_NEEDLEWATCH_RELAY_GENERATOR],
  ['v120',WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR],
]);
const {values,positionals}=parseArgs({
  allowPositionals:true,
  options:{profile:{type:'string',default:'v55'}},
});
const generator=profiles.get(values.profile);
const seeds=positionals.map(seed=>/^-?\d+$/.test(seed)?Number(seed):NaN);
if(!generator||!seeds.length||seeds.some(seed=>!Number.isInteger(seed)||(seed|0)!==seed))
  throw Error('Usage: node tools/world-ascension/survey-alpha-world-cohort.mjs [--profile='+[...profiles.keys()].join('|')+'] -- SEED...');

for(const seed of new Set(seeds)){
  const regions=extendedDungeonRegions(seed);
  if(!regions.length){
    console.log(JSON.stringify({generator,seed,admitted:false,regions,error:'No eligible native dungeon region'}));
    continue;
  }
  const start=performance.now();
  let world;
  try{
    world=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  }catch(error){
    if(!isCombinedSeedAdmissionRefusal(error))throw error;
    const reason=error.message;
    console.log(JSON.stringify({generator,seed,admitted:false,regions,error:reason,
      elapsedMs:Math.round(performance.now()-start)}));
    continue;
  }
  const {connection,socket}=world.generatedDungeonSite;
  console.log(JSON.stringify({generator,seed,admitted:true,regions,connection,socket,
    underworldLanding:world.lowestUnderworldLanding,elapsedMs:Math.round(performance.now()-start)}));
}
