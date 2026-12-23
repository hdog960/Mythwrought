import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {JUVENILE_RENDER_SCALE,speciesRegistry} from '../src/mobs/species.mjs';
import {meshes} from '../mob-preview/models.mjs';
import {createLiveMobSession,mobSaveKey,LIVE_MOB_COUNT,classifyLiveBiome}
  from '../src/mobs/live-game.mjs';
import {createLiveMobRenderer} from '../src/mobs/live-render.mjs';
import {hostileTactics} from '../src/mobs/hostile-tactics.mjs';
import {arena} from './mobs/fixture.mjs';

function memoryStorage(){
  const entries=new Map();
  return {
    getItem:key=>entries.has(key)?entries.get(key):null,
    setItem:(key,value)=>entries.set(key,String(value)),
    removeItem:key=>entries.delete(key)
  };
}
function setup(seed=179,storage=memoryStorage()){
  const world=new VoxelWorld(seed);
  const initial=JSON.stringify(world.save());
  const build=()=>createLiveMobSession({
    world,seed,storage,
    resident:()=>true,
    biomeAt:()=> 'plains',
    skyAt:()=>({light:.8,dayPhase:'day'}),
    caveAt:()=>({underground:false}),
    playerAt:()=>[0,10,0]
  });
  return {world,initial,storage,build};
}

test('live breeding authorizes both parents and verifies the offspring and cooldown together',()=>{
  const seed=381,world=arena({seed,floor:-3}),storage=memoryStorage();
  let player=[.5,-2,1.5];
  const build=()=>createLiveMobSession({world,seed,storage,resident:()=>true,
    biomeAt:()=> 'plains',skyAt:()=>({light:.8,dayPhase:'day'}),caveAt:()=>({underground:false}),
    playerAt:()=>player});
  const first=build();
  assert.ok(first.engine.spawn('cow',[.5,-2,.5]));
  assert.ok(first.engine.spawn('cow',[1.6,-2,.5]));
  assert.match(first.breedNearby({requireOwnership:true}),/adults you own/);
  assert.match(first.interact(),/Cow tamed/);
  assert.match(first.breedNearby({requireOwnership:true}),/adults you own/);
  player=[1.6,-2,1.5];
  assert.match(first.interact(),/Cow tamed/);
  assert.match(first.breedNearby({requireOwnership:true,survival:false}),/unavailable/);
  assert.equal(first.engine.counts().total,2);
  player=[1.32,-2,2.12];
  assert.equal(world.set(0,-2,1,BLOCK.STONE),true);
  assert.match(first.breedNearby({requireOwnership:true}),/clear habitat/);
  assert.equal(world.set(0,-2,1,BLOCK.AIR),true);
  assert.equal(first.save(),true);
  const key=mobSaveKey(seed),before=storage.getItem(key),write=storage.setItem;
  storage.setItem=(name,bytes)=>{
    if(name===key)throw Error('Interrupted primary roster write');
    write(name,bytes);
  };
  assert.equal(first.breedNearby({requireOwnership:true}),'Offspring could not be saved');
  assert.equal(first.engine.counts().total,2);
  assert.equal(storage.getItem(key),before);
  assert.equal(storage.getItem(key+'.backup'),before);
  first.dispose({save:false});
  storage.setItem=write;

  const retry=build();
  assert.equal(retry.status().readonly,false);
  assert.match(retry.breedNearby({requireOwnership:true}),/offspring born/);
  const offspring=retry.engine.all().find(mob=>mob.juvenile);
  assert.ok(offspring);
  const saved=storage.getItem(key),savedRoster=JSON.parse(JSON.parse(saved).payload);
  assert.equal(savedRoster.breedingCooldowns.length,2);
  assert.ok(savedRoster.engine.entities.some(({id,scaledJuvenile})=>id===offspring.id&&scaledJuvenile===true));
  assert.deepEqual(savedRoster.tamed.find(([id])=>id===offspring.id),[offspring.id,'player']);
  assert.ok(savedRoster.stayingTames.includes(offspring.id));
  const adult=speciesRegistry.find(species=>species.id==='cow');
  assert.equal(offspring.species.body.height,adult.body.height*JUVENILE_RENDER_SCALE);
  assert.equal(offspring.species.body.radius,adult.body.radius*JUVENILE_RENDER_SCALE);
  const [calfX,calfY,calfZ]=offspring.position;
  const breedingPosition=player;
  player=[calfX,calfY,calfZ+.8];
  const eye=[player[0],player[1]+1.55,player[2]];
  const aim={eye,forward:[0,calfY+offspring.species.body.height*.5-eye[1],calfZ-eye[2]]};
  assert.equal(retry.releaseCandidate(offspring.id),null);
  assert.equal(retry.companionOrder('follow',{aim}),'Cow ordered to follow');
  assert.equal(retry.save(),true);
  assert.ok(!(JSON.parse(JSON.parse(storage.getItem(key)).payload).stayingTames??[]).includes(offspring.id));
  assert.equal(retry.companionOrder('stay',{aim}),'Cow ordered to stay');
  assert.equal(retry.save(),true);
  assert.equal(storage.getItem(key),saved);
  player=breedingPosition;
  retry.dispose({save:false});
  assert.equal(world.set(Math.floor(calfX),Math.floor(calfY)+1,Math.floor(calfZ),BLOCK.STONE),true);
  const resumed=build();
  assert.equal(resumed.status().readonly,false);
  const restoredCalf=resumed.engine.get(offspring.id);
  assert.deepEqual(restoredCalf?.position,offspring.position);
  assert.equal(restoredCalf?.scaledJuvenile,true);
  assert.equal(resumed.query.volume(restoredCalf.position,adult.body),'solid');
  assert.equal(resumed.query.volume(restoredCalf.position,restoredCalf.species.body),'clear');
  assert.ok(['idle','active'].includes(restoredCalf.state));
  // Leave room for another calf so the next refusal must be the saved cooldown.
  assert.equal(resumed.engine.transition(offspring.id,'removed'),true);
  assert.match(resumed.breedNearby({requireOwnership:true}),/two nearby healthy matching adults/);
  assert.equal(resumed.engine.counts().total,2);
  assert.equal(storage.getItem(key),saved);
  resumed.dispose({save:false});
});

test('live integrated catalog has exactly 20 passive and 20 hostile authored 3D meshes',()=>{
  assert.equal(LIVE_MOB_COUNT,40);
  assert.equal(speciesRegistry.length,40);
  assert.equal(new Set(speciesRegistry.map(x=>x.id)).size,40);
  assert.equal(speciesRegistry.filter(x=>x.classification==='passive').length,20);
  assert.equal(speciesRegistry.filter(x=>x.classification==='hostile').length,20);
  for(const entry of speciesRegistry){
    assert.equal(entry.implementation,'preview','creature not simulation-ready: '+entry.id);
    assert.ok(meshes[entry.id] instanceof Float32Array,'missing genuine model '+entry.id);
    assert.equal(meshes[entry.id].length%7,0,'invalid model vertex '+entry.id);
    assert.ok(meshes[entry.id].length>=21,'model too small '+entry.id);
  }
  assert.equal(typeof createLiveMobRenderer,'function');
});

test('an aimed tamed animal receives an order without changing a nearby bonded companion',()=>{
  const seed=389,world=arena({seed,floor:-3}),storage=memoryStorage();
  let player=[2.8,-2,2.5];
  const live=createLiveMobSession({world,seed,storage,resident:()=>true,
    biomeAt:()=> 'forest',skyAt:()=>({light:.8,dayPhase:'day'}),caveAt:()=>({underground:false}),
    playerAt:()=>player});
  const wolf=live.engine.spawn('wolf',[2.8,-2,1.5]);
  const horse=live.engine.spawn('horse',[.5,-2,1.5]);
  assert.ok(wolf&&horse);
  assert.match(live.interact(),/Wolf joined/);
  player=[.5,-2,2.5];
  assert.match(live.interact(),/Horse tamed/);
  const aim={eye:[.5,-1,2.5],forward:[0,0,-1]};
  const roster=()=>JSON.parse(JSON.parse(storage.getItem(mobSaveKey(seed))).payload);
  assert.deepEqual(roster().tamed,[[horse,'player']]);
  assert.deepEqual(roster().companions.slots.map(({id,mode})=>[id,mode]),[[wolf,'follow']]);
  assert.equal(live.companionOrder('stay',{aim}),'Horse ordered to stay');
  assert.deepEqual(roster().stayingTames,[horse]);
  assert.deepEqual(roster().companions.slots.map(({id,mode})=>[id,mode]),[[wolf,'follow']]);
  assert.equal(live.companionOrder('stay',{aim,allowTamed:false}),'Wolf ordered to stay');
  assert.equal(live.companionOrder('follow',{aim}),'Horse ordered to follow');
  assert.equal(Object.hasOwn(roster(),'stayingTames'),false);
  assert.deepEqual(roster().companions.slots.map(({id,mode})=>[id,mode]),[[wolf,'stay']]);
  live.dispose({save:false});
});

test('live taming and befriending report failure when the verified roster refuses the write',()=>{
  for(const [seed,species] of [[390,'horse'],[391,'wolf']]){
    const world=arena({seed,floor:-3}),storage=memoryStorage(),key=mobSaveKey(seed);
    const build=()=>createLiveMobSession({world,seed,storage,resident:()=>true,
      biomeAt:()=> 'forest',skyAt:()=>({light:.8,dayPhase:'day'}),caveAt:()=>({underground:false}),
      playerAt:()=>[.5,-2,1.5]});
    const live=build(),id=live.engine.spawn(species,[.5,-2,.5]);
    assert.ok(id);
    assert.equal(live.save(),true);
    const prior=storage.getItem(key),write=storage.setItem;
    storage.setItem=(name,bytes)=>{
      if(name===key)throw Error('Interrupted creature roster write');
      write(name,bytes);
    };
    assert.equal(live.interact(),'Creature interaction could not be saved');
    assert.equal(live.engine.get(id).important,false);
    assert.equal(live.status().companions,0);
    assert.equal(storage.getItem(key),prior);
    assert.equal(storage.getItem(key+'.backup'),prior);
    live.dispose();
    storage.setItem=write;

    const retry=build();
    assert.match(retry.interact(),species==='horse'?/Horse tamed/:/Wolf joined/);
    assert.notEqual(storage.getItem(key),prior);
    const accepted=storage.getItem(key);
    storage.setItem=(name,bytes)=>{
      if(name===key)throw Error('Interrupted creature order write');
      write(name,bytes);
    };
    assert.equal(retry.companionOrder('stay'),'Creature order could not be saved');
    assert.equal(storage.getItem(key),accepted);
    retry.dispose();
    storage.setItem=write;
    const restored=build();
    assert.equal(restored.companionOrder('stay'),species==='horse'?'Horse ordered to stay':'Wolf ordered to stay');
    const roster=JSON.parse(JSON.parse(storage.getItem(key)).payload);
    if(species==='horse')assert.deepEqual(roster.stayingTames,[id]);
    else assert.deepEqual(roster.companions.slots.map(slot=>[slot.id,slot.mode]),[[id,'stay']]);
    restored.dispose();
  }
});

test('all 40 authored creatures have at least one actually reachable V6/cave habitat',()=>{
  // Main gameplay classifies exactly five V6 surface biome identities plus
  // the real underground cave profile. A preview-only wetland or volcanic
  // tag must not make an authored species impossible to encounter.
  const reachable=new Set(['meadow','forest','alpine','desert','snow','cave']);
  assert.equal(speciesRegistry.length,40);
  for(const creature of speciesRegistry)
    assert.ok(creature.habitat.biomes.some(b=>reachable.has(b)),
      'Unspawnable in original integrated world: '+creature.id+
      ' / '+creature.habitat.biomes.join(','));
  const reed=speciesRegistry.find(s=>s.id==='reedwhisker');
  assert.ok(reed.habitat.biomes.includes('wetland'),
    'Preserve future wetland source habitat');
  assert.ok(reed.habitat.biomes.includes('forest'),
    'Reedwhisker must have an accessible enchanted forest habitat');
});

test('live session uses independent checksummed sidecar without modifying schema-1 world',()=>{
  const {world,initial,storage,build}=setup(179);
  const original=storage.getItem(mobSaveKey(179));
  assert.equal(original,null);
  const first=build();
  assert.equal(first.status().species,40);
  assert.equal(first.status().readonly,false);
  assert.equal(first.status().counts.total,0);
  assert.equal(first.save(),true);
  assert.equal(JSON.stringify(world.save()),initial);
  const stored=storage.getItem(mobSaveKey(179));
  assert.ok(stored?.includes('checksum'));
  first.dispose();
  const second=build();
  assert.equal(second.status().species,40);
  assert.equal(second.status().damaged,false);
  assert.equal(second.save(),true);
  assert.equal(storage.getItem(mobSaveKey(179)),stored);
  assert.equal(JSON.stringify(world.save()),initial);
  second.dispose();
});

test('damaged companion or mob sidecar fails closed without rewriting existing data',()=>{
  const {world,initial,storage,build}=setup(379);
  const key=mobSaveKey(379),data='corrupt-creature-checkpoint';
  storage.setItem(key,data);
  const instance=build();
  assert.equal(instance.status().readonly,true);
  assert.equal(instance.status().damaged,true);
  assert.equal(instance.save(),false);
  assert.equal(storage.getItem(key),data);
  assert.equal(JSON.stringify(world.save()),initial);
  instance.dispose();
});

test('unified V6/Cave biome adapter preserves five source biome identities',()=>{
  for(const [name,result] of [
    ['plains','meadow'],['mountain','alpine'],['desert','desert'],
    ['snow','snow'],['enchanted','forest'],['cave','cave']])
    assert.equal(classifyLiveBiome(name,0,false),result);
  assert.equal(classifyLiveBiome('plains',-40,true),'cave');
  assert.throws(()=>mobSaveKey(2**33),/int32/);
});

test('creature occupancy uses original surface section 0 and exact offset deep sections',()=>{
  const sections=[];
  const world=new VoxelWorld(1001);
  const session=createLiveMobSession({
    world,seed:1001,storage:memoryStorage(),
    resident:(cx,cz,section)=>{sections.push(section);return true;},
    biomeAt:()=> 'plains',
    skyAt:()=>({light:.8,dayPhase:'day'}),
    caveAt:()=>({underground:true}),
    playerAt:()=>[0,10,0]
  });
  for(const [y,section] of [[19,0],[17,0],[16,0],[0,0],[-3,0],
    [-4,-1],[-16,-1],[-19,-1],[-20,-2],[-35,-2],[-36,-3]]){
    sections.length=0;
    assert.equal(session.query.environment([.5,y,.5]).hazard,false,
      'valid resident creature section at '+y);
    assert.equal(session.query.residentAt([.5,y,.5]),true);
    assert.ok(sections.includes(section),
      'Y '+y+' must use game depth section '+section+', got '+JSON.stringify(sections));
    assert.ok(sections.every(value=>value===section),
      'No false section lookup at Y '+y+': '+JSON.stringify(sections));
  }
  session.dispose();
});

test('ranged hostile attack visuals use original GPU mesh, never invisible damage',()=>{
  const projectileMeshes=['projectile','briar-spore','frost-splinter','void-mote'];
  assert.deepEqual([...new Set(Object.values(hostileTactics)
    .filter(t=>t.attack==='ranged')
    .map(t=>t.projectile??'projectile'))].sort(),projectileMeshes.sort());
  for(const id of projectileMeshes)
    assert.ok(meshes[id]?.length>=21,'Missing visible genuine '+id+' ranged model');
});

test('live creature sightline respects real Pack 5 authoritative shape raycast',()=>{
  const world=new VoxelWorld(179);
  world.pack5Collision=()=>false;
  const source=[.5,18,.5],dest=[1.5,18,.5];
  const make=()=>createLiveMobSession({
    world,seed:179,storage:memoryStorage(),resident:()=>true,
    biomeAt:()=> 'plains',skyAt:()=>({light:.8,dayPhase:'day'}),
    caveAt:()=>({underground:false}),playerAt:()=>[.5,18,.5]
  });
  const blocked=make();
  assert.equal(blocked.query.lineOfSight(source,dest),false,
    'Unknown loaded Pack 5 layer must NOT authorize hit through furnishing');
  blocked.dispose();
  const observed=[];
  world.pack5Layer={raycast(origin,direction,length){
    observed.push({origin,direction,length});
    return null;
  }};
  const clear=make();
  assert.equal(clear.query.lineOfSight(source,dest),true,
    'Verified empty Pack 5 ray must not disable all gameplay');
  assert.ok(observed.length);
  world.pack5Layer.raycast=()=>({distance:.3});
  assert.equal(clear.query.lineOfSight(source,dest),false,
    'Occupied Pack 5 fixture must stop the creature ray');
  world.pack5Layer.raycast=()=>{throw Error('Pack 5 shape unavailable');};
  assert.equal(clear.query.lineOfSight(source,dest),false,
    'Invalid Pack 5 shape service fails closed');
  clear.dispose();
});

test('actual-game creature commands are safe without eligible tame, mount, breed or pet',()=>{
  const {world,initial,build}=setup(811);
  const session=build();
  assert.equal(session.riderPosition(),null);
  assert.equal(session.steerMount(0,1,0),false);
  assert.match(session.toggleMount(),/No nearby tamed rideable/);
  assert.match(session.breedNearby(),/two nearby healthy matching adults/);
  assert.match(session.companionOrder('follow'),/No awake bonded companion/);
  assert.equal(session.dismount(),false);
  assert.equal(session.save(),true);
  assert.equal(JSON.stringify(world.save()),initial);
  session.dispose();
});

test('cave-specific creature roster cannot overwrite ordinary world of same seed',()=>{
  const seed=4848,storage=memoryStorage(),world=new VoxelWorld(seed);
  const ordinary=mobSaveKey(seed),cave=mobSaveKey(seed,'cave');
  assert.notEqual(cave,ordinary);
  assert.equal(ordinary,'mythwrought-mobs-v1-seed-'+seed,
    'Original ordinary mob sidecar naming must remain backward-compatible');
  const open=(kind)=>createLiveMobSession({
    world,seed,storage,worldKind:kind,resident:()=>true,
    biomeAt:()=> 'cave',skyAt:()=>({light:.3,dayPhase:'night'}),
    caveAt:()=>({underground:true}),playerAt:()=>[.5,-8,.5]
  });
  const before=JSON.stringify(world.save());
  const legacy=open('normal');
  assert.equal(legacy.save(),true);
  const preserved=storage.getItem(ordinary);
  legacy.dispose();
  assert.equal(storage.getItem(cave),null);
  const caves=open('cave');
  assert.equal(caves.save(),true);
  assert.ok(storage.getItem(cave)?.includes('checksum'));
  assert.equal(storage.getItem(ordinary),preserved,
    'Separate cave sidecar changed existing same-seed ordinary creature roster');
  assert.equal(JSON.stringify(world.save()),before,
    'Profile-isolated creature rosters may never rewrite schema-1 world bytes');
  caves.dispose();
  assert.throws(()=>mobSaveKey(seed,'untrusted'),/profile/);
});

test('original voxel gameplay tames, mounts, steers and safely reloads a real horse',()=>{
  const seed=179,world=new VoxelWorld(seed),storage=memoryStorage();
  // A physically authored, bounded test arena in the original VoxelWorld.
  // This is native test-only world.set, not a fabricated mob preview world.
  for(let x=-3;x<=3;x++)for(let z=-3;z<=8;z++){
    assert.equal(world.set(x,9,z,BLOCK.STONE),true);
    for(let y=10;y<=18;y++)assert.equal(world.set(x,y,z,BLOCK.AIR),true);
  }
  const baseline=JSON.stringify(world.save());
  let player=[.5,10,1.5];
  const build=()=>createLiveMobSession({
    world,seed,storage,resident:()=>true,
    biomeAt:()=> 'plains',skyAt:()=>({light:.8,dayPhase:'day'}),
    caveAt:()=>({underground:false}),playerAt:()=>player
  });
  const live=build(),start=[.5,10,2.5];
  assert.equal(live.query.grounded(start,speciesRegistry.find(s=>s.id==='horse').body),true);
  const id=live.engine.spawn('horse',start);
  assert.ok(id,'Original voxel horse was not physically spawned');
  assert.match(live.interact(),/Horse tamed/);
  assert.match(live.toggleMount(),/Mounted Horse/);
  assert.equal(live.status().mounted,true);
  assert.equal(live.steerMount(0,1,0),true);
  for(let i=0;i<48;i++)live.advance(1/30,[]);
  const horse=live.engine.get(id);
  assert.ok(horse,'Mounted horse entity was discarded');
  assert.ok(horse.position[2]>start[2]+.03,
    'Original creature physics ignored actual live mounted movement');
  const rider=live.riderPosition();
  assert.ok(rider&&rider[1]>horse.position[1],
    'Original mounted camera must follow real creature height');
  assert.equal(live.dismount(),true);
  assert.equal(live.status().mounted,false);
  player=[horse.position[0],horse.position[1],horse.position[2]-.6];
  assert.match(live.companionOrder('stay',{allowTamed:false}),/No awake bonded companion/);
  assert.equal(live.companionOrder('stay'),'Horse ordered to stay');
  assert.equal(live.save(),true);
  assert.deepEqual(JSON.parse(JSON.parse(storage.getItem(mobSaveKey(seed))).payload).stayingTames,[id]);
  assert.equal(JSON.stringify(world.save()),baseline,
    'Mounting/taming changed canonical schema-1 voxel edits');
  live.dispose();
  player=[horse.position[0],horse.position[1],horse.position[2]-.6];
  const restored=build();
  assert.ok(restored.engine.get(id),'Persisted original-world horse missing');
  const anchor=restored.engine.get(id).position;
  player=[anchor[0],anchor[1],anchor[2]-3];
  for(let i=0;i<45;i++)restored.advance(1/30,[]);
  const stayed=restored.engine.get(id).position;
  assert.ok(Math.abs(stayed[2]-anchor[2])<.1,'Restored stay order should hold the horse');
  player=[stayed[0],stayed[1],stayed[2]-.6];
  assert.equal(restored.companionOrder('follow'),'Horse ordered to follow');
  player=[stayed[0],stayed[1],stayed[2]-3];
  for(let i=0;i<45;i++)restored.advance(1/30,[]);
  const followed=restored.engine.get(id).position;
  assert.ok(followed[2]<stayed[2]-.2,'The original navigator should follow the owner again');
  player=[followed[0],followed[1],followed[2]-.6];
  assert.match(restored.toggleMount(),/Mounted Horse/,
    'Tamed ownership failed real same-seed sidecar restore');
  assert.equal(restored.save(),true);
  assert.equal(Object.hasOwn(JSON.parse(JSON.parse(storage.getItem(mobSaveKey(seed))).payload),'stayingTames'),false);
  assert.equal(JSON.stringify(world.save()),baseline);
  assert.equal(restored.releaseCandidate(),null,'A currently mounted horse cannot be released');
  assert.match(restored.releaseTamedAnimal(id,true),/requires a nearby eligible animal/);
  assert.equal(restored.dismount(),true);
  assert.deepEqual(restored.releaseCandidate(),{id,name:'Horse'});
  assert.match(restored.releaseTamedAnimal(id,false),/requires.*confirmation/);
  assert.equal(restored.companionOrder('stay'),'Horse ordered to stay');
  assert.equal(restored.save(),true);
  const key=mobSaveKey(seed),beforeRelease=storage.getItem(key),write=storage.setItem;
  storage.setItem=(name,bytes)=>{
    if(name===key)throw Error('Interrupted primary roster write');
    write(name,bytes);
  };
  assert.equal(restored.releaseTamedAnimal(id,true),'Creature release could not be verified');
  storage.setItem=write;
  assert.equal(storage.getItem(key),beforeRelease);
  restored.dispose({save:false});
  const retry=build();
  assert.deepEqual(retry.releaseCandidate(),{id,name:'Horse'});
  assert.equal(retry.releaseTamedAnimal('unconfirmed-id',true),'Creature release requires a nearby eligible animal and confirmation');
  assert.equal(retry.releaseTamedAnimal(id,true),'Horse released into the wild');
  assert.ok(retry.engine.get(id)?.health>0);
  const released=storage.getItem(key),records=JSON.parse(JSON.parse(released).payload);
  assert.deepEqual(records.tamed,[]);
  assert.equal(Object.hasOwn(records,'stayingTames'),false);
  retry.dispose({save:false});
  const wild=build();
  assert.ok(wild.engine.get(id)?.health>0);
  assert.match(wild.toggleMount(),/No nearby tamed rideable/);
  assert.equal(wild.save(),true);
  assert.equal(storage.getItem(key),released);
  assert.equal(JSON.stringify(world.save()),baseline);
  wild.dispose({save:false});
});


test('tamed horse survives unloaded chunks beyond six-second ecology GC and restores exact ownership',()=>{
  const seed=9921,world=new VoxelWorld(seed),storage=memoryStorage();
  for(let x=-2;x<=3;x++)for(let z=-2;z<=3;z++){
    assert.equal(world.set(x,9,z,BLOCK.STONE),true);
    for(let y=10;y<=15;y++)assert.equal(world.set(x,y,z,BLOCK.AIR),true);
  }
  const schema1=JSON.stringify(world.save());
  let resident=true;
  const player=[.5,10,.5];
  const build=()=>createLiveMobSession({
    world,seed,storage,resident:()=>resident,
    biomeAt:()=> 'plains',skyAt:()=>({light:.7,dayPhase:'day'}),
    caveAt:()=>({underground:false}),playerAt:()=>player
  });
  const first=build();
  const id=first.engine.spawn('horse',[.5,10,1.5]);
  const wildId=first.engine.spawn('horse',[2.5,10,1.5]);
  assert.ok(id&&wildId,'Owned and untamed horses both require physical spawn');
  assert.match(first.interact(),/Horse tamed/);
  resident=false;
  // createLiveMobSession deliberately clamps each live frame to .1s.
  // Ninety frames cross ecology's actual six-second GC grace with enough
  // .5-second PopulationManager reconciliation ticks to evict an UNowned
  // animal. A 25-frame test accidentally only simulated 2.5 seconds.
  for(let i=0;i<90;i++)first.advance(.1,[]);
  assert.equal(first.engine.get(id)?.state,'dormant',
    'Owned horse was removed instead of kept dormant while its chunk was unloaded');
  assert.equal(first.engine.get(wildId),undefined,
    'Wild unowned horse must still be evicted by the original six-second ecology budget');
  assert.equal(first.save(),true);
  assert.equal(JSON.stringify(world.save()),schema1,
    'Unloaded owned horse rewrote original voxel schema-1');
  first.dispose();
  resident=true;
  const returned=build();
  assert.equal(returned.engine.get(id)?.state,'dormant');
  assert.equal(returned.engine.get(wildId),undefined,
    'Unowned creatures must not reappear through the persistent roster');
  // At least one complete .5s ecology reconciliation interval must pass;
  // .5 input is clamped to .1 and three calls do not run this transition.
  for(let i=0;i<10;i++)returned.advance(.1,[]);
  // On reentry ecology first restores idle, then the real tamed FOLLOW
  // directive may immediately advance the owned horse to active. Both are
  // awake, valid states; the mount/identity checks below remain mandatory.
  assert.ok(['idle','active'].includes(returned.engine.get(id)?.state),
    'Owned horse did not reawaken after actual chunk residency returned');
  assert.ok(Math.hypot(...returned.engine.get(id).position.map((v,i)=>v-player[i]))<=2,
    'Owned horse must remain within actual mounting distance after owner reentry');
  assert.match(returned.toggleMount(),/Mounted Horse/,
    'Owned horse did not survive sidecar reload at original identity');
  assert.equal(JSON.stringify(world.save()),schema1);
  returned.dispose();
});

test('owned livestock uses resident natural pasture and water through the verified roster',async()=>{
  const {Pack2LiveWorld}=await import('../src/pack2-world.mjs');
  const {waterCell}=await import('../src/block-packs/pack-2/water.mjs');
  const water=waterCell();
  class Pasture extends VoxelWorld{
    naturalAndLandmarkBlock(x,y,z){
      if(y===-3&&x===1&&z===0)return water.id;
      return y===-3?BLOCK.GRASS:y<-3?BLOCK.STONE:BLOCK.AIR;
    }
    environmentWaterState(x,y,z){return x===1&&y===-3&&z===0?water:null;}
  }
  const seed=382,world=new Pack2LiveWorld(new Pasture(seed)),storage=memoryStorage();
  const build=()=>createLiveMobSession({world,seed,storage,resident:()=>true,
    biomeAt:()=> 'plains',skyAt:()=>({light:.8,dayPhase:'day'}),caveAt:()=>({underground:false}),
    playerAt:()=>[.5,-2,1.7]});
  const eye=[.5,-1,1.7],forward=[0,0,-1],key=mobSaveKey(seed);
  const first=build(),cow=first.engine.spawn('cow',[.5,-2,.5]);
  assert.ok(cow);
  assert.match(first.careForAnimal(eye,forward,'graze'),/owned/);
  assert.equal(first.interact(),'Cow tamed');
  assert.ok(world.set(0,-3,0,BLOCK.DIRT));
  assert.match(first.careForAnimal(eye,forward,'graze'),/natural grass/);
  assert.ok(world.set(0,-3,0,BLOCK.GRASS));
  assert.equal(first.careForAnimal(eye,forward,'graze'),'Cow grazed on natural pasture');
  const grazed=storage.getItem(key);
  assert.match(first.careForAnimal(eye,forward,'graze'),/recently/);
  assert.equal(storage.getItem(key),grazed);
  assert.ok(world.set(1,-2,0,BLOCK.STONE));
  assert.match(first.careForAnimal(eye,forward,'drink'),/reachable natural water/);
  assert.ok(world.set(1,-2,0,BLOCK.AIR));
  const write=storage.setItem;
  storage.setItem=(name,bytes)=>{
    if(name===key)throw Error('Interrupted primary roster write');
    write(name,bytes);
  };
  assert.equal(first.careForAnimal(eye,forward,'drink'),'Livestock care could not be saved');
  assert.equal(first.ownedAnimalCare(eye,forward).drink,0);
  assert.equal(storage.getItem(key),grazed);
  first.dispose();
  storage.setItem=write;
  const reopened=build();
  assert.equal(reopened.ownedAnimalCare(eye,forward).graze,120000);
  assert.equal(reopened.careForAnimal(eye,forward,'drink'),'Cow drank from a natural water source');
  const watered=storage.getItem(key);
  reopened.dispose();
  const restored=build();
  assert.deepEqual(restored.ownedAnimalCare(eye,forward),{graze:120000,drink:120000});
  assert.ok(restored.save());
  assert.equal(storage.getItem(key),watered);
  assert.deepEqual(world.save().edits,[]);
  restored.dispose();
});
