import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,worldKey} from '../src/voxel.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR as generator} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {FULL_CUBE} from '../src/voxel-shape-interactions.mjs';
import {UPPER_MIN_Y,runtimeSectionForY} from '../src/world-height.mjs';
import {archipelagoLayouts} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierEcosystems} from '../src/veilreach-expansion/frontier-ecosystems.mjs';
import {openFrontierHabitat,findFrontierHabitatPerch} from '../src/veilreach-expansion/frontier-habitat-survey.mjs';

test('twelve ecosystem surveys retain original rooted resources and grounded wildlife within the same native forest',t=>{
  const seed=27206,natural=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
  const witnessed=new Set();
  for(const {id} of archipelagoLayouts){
    const source=openFrontierHabitat(seed,natural,id);
    if(!source.habitat.length)continue;
    const world={...source,mobMountainShape:block=>block!==BLOCK.AIR?{...FULL_CUBE,solid:true}:undefined};
    const query=createWorldQuery(world,{resident:()=>true,
      sectionAt:y=>y>=UPPER_MIN_Y?runtimeSectionForY(y):null,
      observe:()=>({biome:'alpine',light:.65,hazard:false,dayPhase:'day'}),revision:source.revision});
    const reserved=new Set();
    for(const row of source.habitat){
      for(const patch of [...row.flora,...row.groundcover]){
        const [x,y,z]=patch.cell,key=worldKey(x,y,z);
        assert.equal(reserved.has(key),false);
        reserved.add(key);
        assert.equal(source.get(x,y,z),BLOCK.AIR);
        assert.ok(row.profile.rootMaterials.includes(source.get(x,y-1,z)));
        assert.ok(Math.min(Math.abs(x-row.island.x),Math.abs(z-row.island.z))>=3);
      }
      if(witnessed.has(row.profile.id)||!row.trees.length||!row.flora.some(patch=>patch.plant.rare)||
         !row.groundcover.length||!row.wildlife.length)continue;
      const original=(x,y,z)=>row.profile.rootMaterials.includes(source.get(x,y,z));
      const candidate=row.wildlife.find(animal=>Boolean(findFrontierHabitatPerch(source,row.island.id,animal.species.id,query,animal.active[0],original)));
      if(candidate){
        const perch=findFrontierHabitatPerch(source,row.island.id,candidate.species.id,query,candidate.active[0],original);
        assert.equal(perch.ecosystem,row.profile.id);
        assert.equal(findFrontierHabitatPerch(source,row.island.id,candidate.species.id,query,candidate.active[0],()=>false),null);
        const engine=new MobEngine(query,seed,{resolveSpecies:id=>id===candidate.species.id?candidate.species:undefined});
        const actor=engine.spawn(candidate.species.id,perch.point);
        assert.ok(actor);
        engine.advance(1/30,()=>[0,0]);
        assert.equal(engine.get(actor)?.grounded,true);
        engine.dispose();
        t.diagnostic(JSON.stringify({ecosystem:row.profile.id,island:row.island.id,profile:source.profile.sourceVersion,
          canopy:row.trees.length,flora:row.flora.length,groundcover:row.groundcover.length,wildlife:candidate.species.id,
          phase:candidate.active[0],perch:perch.point}));
        witnessed.add(row.profile.id);
      }
    }
    if(witnessed.size===frontierEcosystems.length)break;
  }
  assert.deepEqual([...witnessed].sort(),frontierEcosystems.map(row=>row.id).sort());
});
