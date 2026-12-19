import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR as generator } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { createLiveMobSession, mobSaveKey } from '../src/mobs/live-game.mjs';
import { MobEngine } from '../src/mobs/engine.mjs';
import { worldGeneratorForArchipelagoBotany } from '../src/veilreach-expansion/frontier-botany-catalog.mjs';
import { archipelagoWildlife } from '../src/veilreach-expansion/frontier-archipelago-wildlife.mjs';
import { openLatticeWildlife } from '../src/veilreach-expansion/mounted-wildlife.mjs';
import { veilreachPlant } from '../src/veilreach/flora.mjs';
import { raycast } from '../src/voxel.mjs';

test('original Lattice wildlife walks on a resident upper section and reappears from its native home', () => {
  const seed=27206,profile=fourRegionProfile(seed,generator);
  const map=new Map(),storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>{map.set(key,value);}};
  let phase='day',loaded=false;
  const create=()=>{
    const base=new FourRegionWorld(seed,profile),world=new Pack2LiveWorld(base);
    const nativeFauna=openLatticeWildlife(world);
    const mobs=createLiveMobSession({world,seed,storage,nativeFauna,resident:(x,z,s)=>loaded&&Math.abs(x-31)<=1&&
      Math.abs(z-32)<=1&&s>0,biomeAt:()=> 'forest',skyAt:()=>({light:1,dayPhase:phase}),caveAt:()=>({underground:false}),
      playerAt:()=>[494.5,144,516.5]});
    return {world,mobs};
  };
  const species='frontier-verdant-driftstilt',origin=[499.5,145,521.5];
  function advance(mobs,frames){for(let i=0;i<frames;i++)mobs.advance(1/30);}
  const {mobs}=create();
  advance(mobs,20);
  assert.equal(mobs.nativeFaunaStatus(),null);
  loaded=true;
  advance(mobs,12);
  const one=mobs.nativeFaunaStatus();
  assert.ok(one&&one.species.id===species);
  assert.deepEqual(one.origin,origin);
  advance(mobs,50);
  const moving=mobs.nativeFaunaStatus();
  assert.ok(moving.grounded&&Math.hypot(...moving.position.map((v,i)=>v-one.position[i]))>.15);
  assert.ok(mobs.drawEntities().some(mob=>mob.id===moving.id));
  assert.ok(mobs.save());
  const stored=JSON.parse(JSON.parse(storage.getItem(mobSaveKey(seed))).payload);
  assert.ok(stored.engine.entities.every(row=>row.species!==species));
  phase='night';
  advance(mobs,2);
  assert.equal(mobs.nativeFaunaStatus(),null);
  mobs.dispose();
  phase='day';
  const cold=create();
  advance(cold.mobs,12);
  const reopened=cold.mobs.nativeFaunaStatus();
  assert.ok(reopened&&reopened.species.id===species&&reopened.grounded);
  assert.deepEqual(reopened.origin,origin);
  cold.mobs.dispose();
});

test('original Lattice rooted botany preserves Driftstilt ground contact and visible source geometry', () => {
  const seed=27206,generator=worldGeneratorForArchipelagoBotany('lattice-sound');
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
  const world=new Pack2LiveWorld(base);
  const terrain=world.save(),pack2=world.pack2Snapshot();
  const cell=[492,144,512],point=[492.5,144,512.5];
  const plant=veilreachPlant(world.get(...cell));
  assert.equal(base.upperSourceProfile.sourceVersion,'celestial-frontier-botany-lattice-sound-v1');
  assert.equal(plant.id,'veilreach:flora:seep-ladder-moss');
  assert.equal(plant.solid,false);
  const {species}=archipelagoWildlife.find(({species})=>species.id==='frontier-verdant-driftstilt');
  let loaded=true;
  const mobs=createLiveMobSession({world,seed,physicalSections:true,storage:{getItem:()=>null,setItem:()=>{}},
    resident:(cx,cz,section)=>loaded&&section>0&&Boolean(base.skyIslandSectionMask(cx,cz)&1<<(section-1)),
    biomeAt:()=> 'forest',caveAt:()=>({underground:false}),skyAt:()=>({light:.65,dayPhase:'day'}),
    playerAt:()=>point});
  const actor=new MobEngine(mobs.query,seed,{resolveSpecies:id=>id===species.id?species:undefined});
  try{
    assert.equal(mobs.query.volume(point,species.body),'clear');
    assert.equal(mobs.query.grounded(point,species.body),true);
    assert.equal(mobs.query.volume([point[0],point[1]-.1,point[2]],species.body),'solid');
    const id=actor.spawn(species.id,point);
    assert.ok(id);
    actor.advance(1/30,()=>[0,0]);
    assert.equal(actor.get(id).grounded,true);
    const [left,,front,right,,back]=plant.boxes[0];
    const eye=[cell[0]+(left+right)/2,cell[1]+2,cell[2]+(front+back)/2];
    assert.deepEqual(raycast(world,eye,[0,-1,0],3).hit,cell);
    loaded=false;
    assert.equal(mobs.query.volume(point,species.body),'unknown');
    assert.equal(actor.spawn(species.id,point),null);
    assert.equal(world.get(...cell),474);
    assert.deepEqual(world.save(),terrain);
    assert.deepEqual(world.pack2Snapshot(),pack2);
  }finally{actor.dispose();mobs.dispose();}
});
