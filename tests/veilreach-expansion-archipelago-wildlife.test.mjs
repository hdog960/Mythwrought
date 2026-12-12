import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../src/environment-ground.mjs';
import {UPPER_MIN_Y,runtimeSectionForY} from '../src/world-height.mjs';
import {FULL_CUBE} from '../src/voxel-shape-interactions.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {getSpecies} from '../src/mobs/species.mjs';
import {spawnEligible} from '../src/mobs/ecology.mjs';
import {archipelagoLayouts,openFrontierArchipelago} from '../src/veilreach-expansion/frontier-archipelago.mjs';
import {frontierWildlife} from '../src/veilreach-expansion/frontier-wildlife.mjs';
import {archipelagoWildlife,createArchipelagoWildlifeModels,findArchipelagoWildlifeSite} from '../src/veilreach-expansion/frontier-archipelago-wildlife.mjs';

const soil={get:(_x,y)=>y<8?BLOCK.STONE:BLOCK.AIR,getPack2State:()=>null};
const seed=27206;
const nativeStone=new Set([rock.gneiss,rock.slate,rock.scree]);

test('forty-five animals in twelve ecosystems have original models and supported native perches',()=>{
  assert.equal(archipelagoWildlife.length,45);
  assert.equal(new Set(archipelagoWildlife.map(row=>row.ecosystem)).size,12);
  assert.equal(frontierWildlife.length+archipelagoWildlife.length,48);
  assert.ok(archipelagoWildlife.filter(row=>row.species.movement.capabilities.includes('fly')).length+1>=12);
  for(const group of ['passive','hostile','territorial'])
    assert.ok(archipelagoWildlife.filter(row=>row.temperament===group).length+1>=12,group);
  const models=createArchipelagoWildlifeModels(),silhouettes=new Set(),verified=new Set();
  for(const row of archipelagoWildlife){
    const {id,body,render}=row.species;
    assert.equal(getSpecies(id),undefined);
    const mesh=models.get(id);
    assert.ok(mesh.length>0&&mesh.length%7===0&&mesh.length<=7*4096&&mesh.every(Number.isFinite),id);
    const geometry=[],joints=new Set();
    for(let i=0;i<mesh.length;i+=7){
      assert.ok(mesh[i+1]>=-.00001&&mesh[i+1]<=body.height+.00001,id);
      geometry.push(mesh[i],mesh[i+1],mesh[i+2]);
      joints.add(mesh[i+6]);
    }
    if(render.animation==='winged')assert.ok(joints.has(-4)&&joints.has(4),id);
    silhouettes.add(JSON.stringify(geometry));
  }
  assert.equal(silhouettes.size,45);
  for(const {id} of archipelagoLayouts){
    if(verified.size===archipelagoWildlife.length)break;
    const source=openFrontierArchipelago(seed,soil,id);
    let active=true;
    const world={...source,mobMountainShape:block=>nativeStone.has(block)?{...FULL_CUBE,solid:true}:undefined};
    const query=createWorldQuery(world,{resident:()=>active,
      sectionAt:y=>y>=UPPER_MIN_Y?runtimeSectionForY(y):null,
      observe:()=>({biome:'alpine',light:.65,hazard:false,dayPhase:'day'}),revision:source.revision});
    for(const row of archipelagoWildlife){
      if(verified.has(row.species.id))continue;
      const original=(x,y,z)=>source.get(x,y,z)!==BLOCK.AIR;
      const site=findArchipelagoWildlifeSite(source,row.species.id,query,row.active[0],original);
      if(!site)continue;
      assert.ok(query.grounded(site.point,row.species.body));
      active=false;
      assert.equal(findArchipelagoWildlifeSite(source,row.species.id,query,row.active[0],original),null);
      active=true;
      const engine=new MobEngine(query,seed,{resolveSpecies:speciesId=>speciesId===row.species.id?row.species:undefined});
      const actor=engine.spawn(row.species.id,site.point);
      assert.ok(actor,row.species.id);
      assert.equal(spawnEligible(query,row.species,site.point,[site.point[0]+8,site.point[1],site.point[2]]),false);
      if(row.species.movement.capabilities.includes('fly')){
        engine.advance(.10,()=>({direction:[0,0],mode:'fly',vertical:1}));
        assert.equal(engine.get(actor).motionMode,'fly');
        assert.ok(engine.get(actor).position[1]>site.point[1],row.species.id);
      }else{
        engine.advance(1/30,()=>[0,0]);
        assert.equal(engine.get(actor).grounded,true,row.species.id);
      }
      assert.equal(findArchipelagoWildlifeSite(source,row.species.id,query,row.active[0],()=>false),null);
      engine.dispose();
      verified.add(row.species.id);
    }
  }
  assert.deepEqual([...verified].sort(),archipelagoWildlife.map(row=>row.species.id).sort());
  assert.ok(archipelagoWildlife.some(row=>row.temperament==='passive'));
  assert.ok(archipelagoWildlife.some(row=>row.temperament==='hostile'));
  assert.ok(archipelagoWildlife.some(row=>row.temperament==='territorial'));
});
