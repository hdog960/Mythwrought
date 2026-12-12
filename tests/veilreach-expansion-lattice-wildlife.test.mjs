import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLD_ASCENSION_LATTICE_WILDLIFE_GENERATOR as generator } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { createLiveMobSession, mobSaveKey } from '../src/mobs/live-game.mjs';
import { openLatticeWildlife } from '../src/veilreach-expansion/mounted-wildlife.mjs';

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
