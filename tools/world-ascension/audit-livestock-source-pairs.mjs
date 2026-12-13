import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { findSafeSpawn } from '../../src/physics.mjs';
import { chunkCoord } from '../../src/voxel.mjs';

const [output, seedText='30248', xText='0', zText='0'] = process.argv.slice(2);
const seed = Number(seedText);
const generator = 'mythwrought-world-ascension-v48';
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const oldWorld = JSON.stringify(world.save());
const oldPack2 = JSON.stringify(world.pack2Snapshot());
const spawn = findSafeSpawn(world, Number(xText), Number(zText));
const observer = [spawn.x, spawn.feet, spawn.z];
const cx = chunkCoord(spawn.x), cz = chunkCoord(spawn.z);
const regions = [];
for (let x=cx-2; x<=cx+2; x++) for (let z=cz-2; z<=cz+2; z++) {
  regions.push({cx:x,cz:z,section:0,feet:spawn.feet});
}
regions.sort((a,b)=>(a.cx*16+8-spawn.x)**2+(a.cz*16+8-spawn.z)**2-
  ((b.cx*16+8-spawn.x)**2+(b.cz*16+8-spawn.z)**2));
const storage = new Map();
const births = new Map();
const sightings = {};
const session = createLiveMobSession({
  world,seed,spawnOnFirstVisit:true,
  storage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},
  resident:(x,z,section)=>section===0&&Math.abs(x-cx)<=2&&Math.abs(z-cz)<=2,
  biomeAt:point=>point[1]<-3.5?'cave':v6BiomeAt(point[0],point[2],seed)?.name??'plains',
  skyAt:point=>point[1]<-3.5?{light:.29,dayPhase:'night'}:{light:.96,dayPhase:'day'},
  caveAt:point=>({underground:point[1]<-3.5}),
  playerAt:()=>observer,playerGrounded:()=>true,
});
try {
  for(let tick=0; tick<1000; tick++) {
    session.advance(.1,regions);
    const visible = session.engine.all().filter(mob=>['cow','horse'].includes(mob.species.id)&&
      !mob.juvenile&&['idle','active'].includes(mob.state)&&
      session.query.residentAt(mob.position)&&session.query.grounded(mob.position,mob.species.body));
    for (const mob of visible) if (!births.has(mob.id)) {
      assert.match(mob.homeChunk,/^-?\d+,-?\d+,0$/);
      births.set(mob.id,{id:mob.id,species:mob.species.id,origin:[...mob.origin],homeChunk:mob.homeChunk,firstObservedAt:(tick+1)/10});
    }
    for (const species of ['cow','horse']) {
      const same=visible.filter(mob=>mob.species.id===species);
      if (same.length<2||sightings[species]) continue;
      sightings[species]={time:(tick+1)/10,actors:same.map(mob=>({...births.get(mob.id),position:[...mob.position]}))};
      console.log(JSON.stringify({seed,observer,species,...sightings[species]}));
    }
    if (sightings.cow&&sightings.horse) break;
  }
  assert.equal(JSON.stringify(world.save()),oldWorld);
  assert.equal(JSON.stringify(world.pack2Snapshot()),oldPack2);
  const result={seed,generator,observer,sourceBiome:v6BiomeAt(spawn.x,spawn.z,seed)?.name??'plains',
    scope:'Actual complete live spawn roster, native terrain, first-visit surface regions and fixed daylight at one observer stance',
    births:[...births.values()],sightings,terrainSaveExact:true,pack2Exact:true};
  await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({seed,observer,births:births.size,sightings:Object.keys(sightings)}));
} finally { session.dispose(); }
