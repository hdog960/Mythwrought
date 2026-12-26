// Single-world live creature host. The preview's accepted simulation modules
// are used against actual loaded voxel chunks, not the preview's fake scene.
// All new persistence is a per-seed, checksummed sidecar; Schema-1 is untouched.
import {createMobHostView} from './host-view.mjs';
import {validPoint} from './world-query.mjs';
import {createM7MobCollisionReader} from './ecosystem-world-geometry.mjs';
import {isEnvironmentGenerator} from '../manual-biomes/profile-world.mjs';
import {MobEngine,DEFAULT_ACTIVE_MOBS,DEFAULT_MOB_ROSTER_SIZE} from './engine.mjs';
import {aimedCreature,BehaviorController} from './behavior.mjs';
import {MobCombat} from './combat.mjs';
import {LIVE_PROJECTILE_LIMIT} from './live-projectile-budget.mjs';
import {CompanionManager} from './companion.mjs';
import {AnimalInteractions} from './animal-interactions.mjs';
import {PopulationManager} from './ecology.mjs';
import {serializeRoster,restoreRoster} from './roster-persistence.mjs';
import {speciesRegistry,getSpecies} from './species.mjs';
import {sectionChunkRadius,sectionForY} from '../depth.mjs';
import {runtimeSectionForY} from '../world-height.mjs';
import {SKY_DAY_MS} from '../world-clock.mjs';
import {outlineVertices} from '../voxel.mjs';
import {observeLivestockCareSource} from '../civilization/livestock-care-source.mjs';
import {openCanonicalMobHealth} from '../age-of-integration/canonical-mob-health.mjs';
import {openReservedMobHealth} from '../age-of-integration/reserved-mob-health.mjs';
import {createForgottenDepthsWeaponAction} from '../age-of-integration/forgotten-depths-weapon-action.mjs';
import {bossArena} from '../forgotten-depths/bosses.mjs';
import {createDungeonBossBattle} from '../forgotten-depths/dungeon-boss-combat.mjs';
import {createDungeonDrawProjection} from '../forgotten-depths/draw-projection.mjs';
import {compileLiveDungeonEncounters} from '../forgotten-depths/encounters.mjs';
import {dungeonCreatureHazard,dungeonHazardHits} from '../forgotten-depths/dungeon-creature-combat.mjs';
import {spectralArcherVolley} from '../forgotten-depths/spectral-archer.mjs';
import {vaultKeeperProfile,vaultStomp} from '../forgotten-depths/vault-keeper.mjs';

export const LIVE_MOB_COUNT=40;
export const LIVE_MOB_ACTIVE_LIMIT=DEFAULT_ACTIVE_MOBS;
const PREFIX='mythwrought-mobs-v1-seed-';
const OWNER='player';
const TERRAIN_BIOMES=Object.freeze({
  plains:'meadow',mountain:'alpine',mountains:'alpine',
  desert:'desert',snow:'snow',enchanted:'forest',
  forest:'forest',meadow:'meadow',cave:'cave'
});
const modelIds=new Set(speciesRegistry.map(x=>x.id));
const starterHostiles=new Set(['goblin','zombie','skeleton','giant-spider']);
const nativeStarterReaders=new WeakMap();
export const NATIVE_STARTER_WITNESS_LIMIT=5;
const validCanonicalHealth=authority=>['isCurrent','project','settleDamage','revive','recover','refresh','cancelPending','retire']
  .every(key=>typeof authority?.[key]==='function')&&authority.isCurrent()===true&&Boolean(authority.project());
if(modelIds.size!==LIVE_MOB_COUNT || speciesRegistry.some(s=>s.implementation!=='preview'))
  throw Error('All 40 creature definitions must be gameplay implemented');

export function readNativeStarterBirth(session,id){
  return nativeStarterReaders.get(session)?.(id)??null;
}

export function mobSaveKey(seed,worldKind='normal'){
  if(!Number.isSafeInteger(seed)||seed!==(seed|0))
    throw TypeError('Mob save requires an int32 world seed');
  if(worldKind!=='normal'&&worldKind!=='cave')
    throw TypeError('Unknown mob world profile');
  // Preserve every already-staged normal seed key byte-identically.
  // The explicitly opt-in Cave World is a DIFFERENT save slot even when
  // its numeric seed collides with an ordinary legacy/profiler seed.
  return worldKind==='cave'?'mythwrought-mobs-v1-caves-seed-'+seed:PREFIX+seed;
}
export function classifyLiveBiome(name,feet,cave){
  // Never turn a missing or unrecognized source biome into a safe meadow.
  // The canonical host view treats a null biome as hazardous/unknown and
  // original spawnEligible rejects it. Keep the five accepted V6 mappings.
  if(cave===true&&Number.isFinite(feet)&&feet<-3.5)return 'cave';
  if(typeof name!=='string'||!Object.hasOwn(TERRAIN_BIOMES,name))return null;
  return TERRAIN_BIOMES[name];
}

export function createLiveMobSession({
  world,seed,storage,resident,biomeAt,skyAt,caveAt,playerAt,playerGrounded=()=>false,
  worldKind='normal',spawnOnFirstVisit=false,allowNaturalBirth=()=>true,allowWrites=()=>true,onPlayerDamage=()=>{},physicalSections=false,
  initialHealth=100,
  sourceRevision,canonicalRoster,trackNaturalStarter=false,starterWitnessLimit=1,canonicalHealth=null,protectedCitizens=[],
  encounterAuthority=null,frontierEncounter=null,persistEncounterActors=true,readEquipment=null,onWeaponImpact=()=>{},
  consumeDungeonTrap=null,nativeFauna=null,allowNativeFauna=()=>true,allowGatheringSettlementRead=()=>false,
  nativeFaunaCombat=null,
  allowLivestockGrowth=()=>false,onLivestockBirth=()=>{},allowFeedObservation=()=>false,
  onNativeDefense=null
}={}){
  if(!world||typeof world.get!=='function'||(world.seed!==undefined&&world.seed!==seed)||
    !storage||!Number.isSafeInteger(seed)||
    typeof resident!=='function'||typeof biomeAt!=='function'||
    typeof skyAt!=='function'||typeof caveAt!=='function'||
    typeof playerAt!=='function')
    throw TypeError('Invalid live mob host');
  if(canonicalHealth!==null&&!validCanonicalHealth(canonicalHealth))
    throw TypeError('Invalid canonical health lease');
  if(!Number.isFinite(initialHealth)||initialHealth<=0||initialHealth>100)
    throw TypeError('Invalid initial player health');
  if(encounterAuthority!==null&&!world.forgottenDepthsLayout)
    throw TypeError('Missing dungeon world for creature encounter authority');
  const authorityFor=id=>id===frontierEncounter?.actorId||frontierEncounter?.ownsActor?.(id)?
    frontierEncounter.authority:encounterAuthority;
  const weapon=encounterAuthority&&typeof readEquipment==='function'?createForgottenDepthsWeaponAction(readEquipment):null;
  const key=mobSaveKey(seed,worldKind);
  // null is the original world's not-yet-persisted roster. Do not
  // overwrite an independently created sidecar after this session loaded.
  const projection=canonicalRoster!==undefined;
  if(!Array.isArray(protectedCitizens)||
      protectedCitizens.some(citizen=>typeof citizen?.id!=='string'||typeof citizen.createWorkday!=='function'||
        typeof citizen.isCurrent!=='function'))throw TypeError('Invalid projected citizens');
  const citizens=new Map(protectedCitizens.map(owner=>[owner.id,{owner,workday:owner.createWorkday(),actorId:null}]));
  const watchesHostiles=protectedCitizens.some(owner=>owner.watchHostiles);
  if(citizens.size!==protectedCitizens.length)throw TypeError('Duplicate projected citizen');
  const faunaOwners=Array.isArray(nativeFauna)?nativeFauna:nativeFauna?[nativeFauna]:[];
  const faunaSpecies=new Map(faunaOwners.map(owner=>[owner.species.id,owner.species]));
  const climbFauna=faunaOwners.find(owner=>typeof owner.climbableAt==='function');
  const territorialFauna=faunaOwners.some(owner=>owner.territorialCombat===true);
  const engineOptions={
    ...(citizens.size||faunaOwners.length?{resolveSpecies:id=>faunaSpecies.get(id)??
      citizens.get(id)?.owner.species??getSpecies(id)}:{}),
    encounterAuthority:frontierEncounter?{
      profile:(id,model)=>authorityFor(id)?.profile(id,model),
      authorize:request=>authorityFor(request.id)?.authorize(request),
      restore:row=>authorityFor(row.id)?.restore(row),
      lifecycle:(mob,state)=>authorityFor(mob.id)?.lifecycle?.(mob,state),
    }:encounterAuthority
  };
  const trackBirth=trackNaturalStarter===true&&!projection&&typeof sourceRevision==='function';
  if(!Number.isInteger(starterWitnessLimit)||starterWitnessLimit<1||starterWitnessLimit>NATIVE_STARTER_WITNESS_LIMIT)
    throw TypeError('Invalid natural starter witness limit');
  const nativeStarterBirths=trackBirth?new Map():null;
  let damaged=false,readOnly=projection,disposed=false,damageCooldown=0,health=canonicalHealth===null?initialHealth:null,lastStored=null,elapsed=0;
  let dungeonSound=null;
  let ownsCanonicalHealth=canonicalHealth!==null;
  const playerHealth=()=>canonicalHealth===null?health:canonicalHealth.project()?.health??null;
  function useCanonicalHealth(authority){
    if(disposed||readOnly||!validCanonicalHealth(authority))return false;
    if(canonicalHealth===authority)return true;
    if(canonicalHealth?.isCurrent())return false;
    canonicalHealth=authority;ownsCanonicalHealth=false;
    return true;
  }
  // Original M7 ground IDs 400–410 are physical full cubes, but the generic
  // source mob shape reader treats them as unknown. The current owner approves
  // historical M7, Enchanted P2, Snow P1 and Mountain V8 exact profiles.
  // Legacy/other profiles keep their original world reader byte-semantically.
  const generator=world.base?.generationProfile?.generator??
    world.generationProfile?.generator;
  const collisionWorld=isEnvironmentGenerator(generator)?
    createM7MobCollisionReader(world):world;
  // A real original VoxelWorld/Pack2LiveWorld does NOT expose editRevision.
  // Keep the legacy fallback for existing hosts, but a trusted embedding
  // may supply a monotonic revision witness without monkey-patching world.set.
  // The fallback alone is NOT proof of source edit consistency.
  if(sourceRevision!==undefined&&typeof sourceRevision!=='function')
    throw new TypeError('Invalid live mob source revision authority');
  const mobSectionAt=physicalSections||faunaOwners.length||frontierEncounter?runtimeSectionForY:sectionForY;
  const query=createMobHostView(collisionWorld,{
    sectionAt:mobSectionAt,
    // The committed snapshot is restored before GPU chunks exist. Validate it
    // against physical terrain at startup, then render only resident actors.
    resident:projection?()=>true:resident,revision:sourceRevision??(()=>world.editRevision||0),
    biomeAt(point){
      const biome=classifyLiveBiome(biomeAt(point),point[1],caveAt(point)?.underground);
      return {id:biome,hazard:false,climbable:biome==='cave'||biome==='alpine'||climbFauna?.climbableAt(point,query)===true};
    },
    caveAt(point){return {ready:residentAt(point),climbable:caveAt(point)?.underground===true};},
    skyAt,
    // The live Pack 5 layer exports a shape-exact raycast. Without this
    // authority, createWorldQuery intentionally rejects EVERY mob sightline
    // once furnishings are loaded. Supply real occluder hits, never assume
    // decorative objects are transparent or bypass unknown overlays.
    overlayRayHit(from,direction,distance){
      if(typeof world.pack5Collision!=='function')return false;
      const raycast=world.pack5Layer?.raycast;
      if(typeof raycast!=='function')return true; // fail closed
      try{
        const hit=raycast.call(world.pack5Layer,from,direction,distance);
        return hit!==null&&hit!==undefined &&
          (!Number.isFinite(hit.distance)||hit.distance<distance-1e-5);
      }catch(_){return true;}
    }
  });
  function residentAt(point){
    // Never query a distant, unmeshed chunk during active gameplay.
    return queryResident(point);
  }
  function queryResident(point){
    if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))return false;
    const x=Math.floor(point[0]/16),z=Math.floor(point[2]/16);
    // Surface section 0 owns EVERY original Y from -3 through +19;
    // deep sections are offset from -3, not multiples of 16 at origin.
    const section=mobSectionAt(Math.floor(point[1]));
    return section!==null&&resident(x,z,section);
  }
  // Active-world residency is checked by createWorldQuery for every collision
  // and eye ray. No mob can spawn on an unloaded or unknown physical surface.
  let engine,behavior,combat,companions,animals;
  const creativeSpawnIds=new Set();
  let livestockFeedReceipt;
  const raw=projection?canonicalRoster:storage.getItem(key);
  if(projection&&typeof raw!=='string')throw Error('Missing committed creature roster');
  if(raw!==null){
    try{
      const restored=restoreRoster(raw,query,null,{maxProjectiles:LIVE_PROJECTILE_LIMIT},engineOptions);
      ({engine,behavior,combat,companions,animals}=restored);
      for(const id of restored.creativeSpawnIds)creativeSpawnIds.add(id);
      lastStored=raw;
      livestockFeedReceipt=restored.livestockFeedReceipt;
    }catch(error){
      if(projection)throw error;
      readOnly=true;
      damaged=true; // Preserve corrupt primary and backup; never silently replace.
    }
  }
  if(!engine){
    engine=new MobEngine(query,seed,{maxEntities:32,maxActive:LIVE_MOB_ACTIVE_LIMIT,...engineOptions});
    behavior=new BehaviorController(engine,query);
    combat=new MobCombat(engine,query,behavior,null,{maxProjectiles:LIVE_PROJECTILE_LIMIT});
    companions=new CompanionManager(engine,query,combat);
    animals=new AnimalInteractions(engine,query);
  }
  let drawDungeon=null, bossBattle=null, encounterPicture=null;
  if(typeof encounterAuthority?.readOwnerFrame==='function'){
    const {graph,geometry,furnishing,binding}=world.forgottenDepthsLayout;
    const arena=bossArena(graph,geometry,furnishing,binding);
    drawDungeon=createDungeonDrawProjection({
      scope:{...binding.identity,generation:binding.identity.sourceVersion},
      encounters:compileLiveDungeonEncounters(world.forgottenDepthsLayout),
      bossPlan:arena.plan,
      readOwnerFrame:()=>canAct()?encounterAuthority.readOwnerFrame():null,
      readRevision:()=>query.revision(),
    });
    bossBattle=createDungeonBossBattle({plan:arena.plan,world,readRevision:()=>String(query.revision()),resident:queryResident});
  }
  const citizenActors=new Map();
  const faunaActors=new Map();
  const moltOwner=faunaOwners.find(owner=>typeof owner.nearbyMolt==='function');
  const faunaSlots=faunaOwners.flatMap(owner=>Array.from({length:owner.count??1},(_,index)=>
    ({owner,index,actorId:null,admitted:false,nextReview:0,born:0,phase:null})));
  const combatFauna=nativeFaunaCombat&&faunaSlots.find(({owner})=>
    owner.species.id===nativeFaunaCombat.speciesId&&owner.readEncounterPoint);
  let recoveredFaunaCombat=false;
  let residentHostiles=[];
  // An opt-in citizen whose authored route leaves the surface streaming window keeps its schedule there
  // without a physical actor. Only points that cannot become resident around the player qualify, so terrain
  // that is still loading is never skipped.
  const surfaceWindow=sectionChunkRadius(0,0);
  const indexedCitizens=citizens.size>DEFAULT_MOB_ROSTER_SIZE;
  const pendingCitizens=new Map(), residentCitizens=new Set(), continuousCitizens=[];
  const chunkKey=(x,z)=>x+','+z;
  const chunkOffsets=[];
  if(indexedCitizens){
    for(let z=-surfaceWindow;z<=surfaceWindow;z++)for(let x=-surfaceWindow;x<=surfaceWindow;x++)chunkOffsets.push([x,z]);
    chunkOffsets.sort(([ax,az],[bx,bz])=>ax*ax+az*az-bx*bx-bz*bz);
    for(const citizen of citizens.values()){
      if(citizen.owner.continueUnloaded||citizen.owner.firstWorkdayAtWorkplace||!validPoint(citizen.workday.start))
        continuousCitizens.push(citizen);
      else queueCitizen(citizen);
    }
  }
  function queueCitizen(citizen){
    const [x,,z]=citizen.workday.start,name=chunkKey(Math.floor(x/16),Math.floor(z/16));
    const pending=pendingCitizens.get(name)??new Set();
    pending.add(citizen);
    pendingCitizens.set(name,pending);
  }
  function beyondStreaming(point){
    const observer=playerAt();
    if(!Array.isArray(observer)||!observer.every(Number.isFinite))return false;
    return Math.max(Math.abs(Math.floor(point[0]/16)-Math.floor(observer[0]/16)),
      Math.abs(Math.floor(point[2]/16)-Math.floor(observer[2]/16)))>surfaceWindow;
  }
  // Bounded per-citizen record of physical/off-world transitions and the player's distance at each one,
  // for checking that streaming transitions stay outside the creature draw distance.
  const transitionLog=new Map();
  function noteTransition(citizen,kind,point){
    const observer=playerAt(),log=transitionLog.get(citizen.owner.id)??[];
    const [dx,dy,dz]=[0,1,2].map(axis=>point[axis]-(observer?.[axis]??NaN));
    log.push({kind,point:[...point],horizontal:Math.hypot(dx,dz),distance:Math.hypot(dx,dy,dz)});
    if(log.length>16)log.shift();
    transitionLog.set(citizen.owner.id,log);
  }
  function enterUnloaded(citizen,position,kind){
    citizen.workday.enterUnloaded(position);
    citizen.distant=true;
    citizen.alert=null;
    noteTransition(citizen,kind,position);
  }
  function advanceUnloaded(citizen,dt){
    const {owner,workday}=citizen;
    if(!citizen.distant||!owner.isCurrent())return;
    const before=workday.completedCycles;
    workday.advanceUnloaded(dt,owner.unloadedSpeed);
    if(workday.completedCycles!==before)owner.saveWorkday(workday.snapshot(workday.position));
  }
  function prepareCitizen(citizen){
    const {owner}=citizen;
    let workday=citizen.workday;
    if(citizen.actorId&&!engine.get(citizen.actorId)){
      citizenActors.delete(citizen.actorId);
      citizen.actorId=null;
    }
    if(citizen.distant){
      // Return to physical simulation only on a clear, grounded, resident route point whose next route point
      // is resident too. Otherwise a citizen walking out at the window edge would re-enter and leave every tick.
      const point=workday.position;
      if(!owner.isCurrent()||!queryResident(point)||!queryResident(workday.goal))return;
      const space=query.volume(point,owner.species.body);
      if(space!=='clear'||!query.grounded(point,owner.species.body))return;
      citizen.actorId=engine.spawn(owner.species.id,point,{dormant:true});
      if(!citizen.actorId)return;
      citizen.distant=false;
      citizenActors.set(citizen.actorId,citizen);
      noteTransition(citizen,'return',point);
    }
    if(!citizen.actorId&&!queryResident(workday.start)){
      workday=owner.firstWorkdayAtWorkplace?.(playerAt(),queryResident);
      if(!workday){
        if(owner.continueUnloaded&&(owner.startUnloaded!==false||citizen.workday.restored)&&
           owner.isCurrent()&&beyondStreaming(citizen.workday.start))
          enterUnloaded(citizen,citizen.workday.start,'restored-far');
        return;
      }
    }
    if(!owner.isCurrent()){
      const actor=citizen.actorId&&engine.get(citizen.actorId),position=actor?.position;
      if(citizen.actorId){
        if(!owner.continueUnloaded){
          // Pause body and schedule together, so the cleared route resumes from one place that Save accepts.
          if(actor?.grounded)owner.saveWorkday?.(citizen.workday.snapshot([...position]));
          citizen.workday=owner.createWorkday();
        }
        engine.transition(citizen.actorId,'removed');
        citizenActors.delete(citizen.actorId);
      }
      citizen.actorId=null;
      citizen.alert=null;
      // An opted-in citizen who stands down keeps her place on the route. Her schedule waits while her
      // owner is not current and resumes from there when it is current again.
      if(owner.continueUnloaded&&position)enterUnloaded(citizen,[...position],'stood-down');
      return;
    }
    if(!citizen.actorId){
      const {species}=owner, point=workday.start;
      // A restored worker at a section boundary can arrive before the floor underneath.
      // Wait for the same support point used by grounded() before considering a restart.
      if(owner.waitForResidentFloor && workday.restored && !queryResident([point[0],point[1]-.035,point[2]]))return;
      const space=query.volume(point,species.body);
      if(space==='unknown')return;
      if(space!=='clear'||!query.grounded(point,species.body)){
        if(citizen.workday.restored)citizen.workday=owner.createWorkday(true);
        return;
      }
      citizen.actorId=engine.spawn(species.id,point,{dormant:true});
      if(citizen.actorId){
        citizen.workday=workday;
        citizenActors.set(citizen.actorId,citizen);
      }
    }
    const actor=engine.get(citizen.actorId);
    if(!actor)return;
    if(!queryResident(actor.position)){
      citizen.alert=null;
      if(owner.continueUnloaded&&beyondStreaming(actor.position)){
        // The player left her behind. Keep her schedule instead of freezing her where she stood.
        const position=[...actor.position];
        engine.transition(actor.id,'removed');
        citizenActors.delete(actor.id);
        citizen.actorId=null;
        enterUnloaded(citizen,position,'left-behind');
      }
      else engine.transition(actor.id,'dormant');
    }
    else if(owner.continueUnloaded&&actor.grounded&&!beyondStreaming(actor.position)&&
        !queryResident(citizen.workday.goal)&&beyondStreaming(citizen.workday.goal)){
      // The next route point cannot load while the player stays here. Continue the schedule off-world.
      const position=[...actor.position];
      engine.transition(actor.id,'removed');
      citizenActors.delete(actor.id);
      citizen.actorId=null;
      enterUnloaded(citizen,position,'route-edge');
    }
    else if(actor.state==='dormant')engine.transition(actor.id,'idle');
  }
  function releaseUnloadedCitizen(citizen){
    const actor=engine.get(citizen.actorId);
    // Keep the physical slot if the existing owner cannot verify its durable workday save.
    if(!actor?.grounded||queryResident(actor.position)||!beyondStreaming(actor.position)||
       citizen.owner.saveWorkday?.(citizen.workday.snapshot(actor.position))!==true||
       !engine.transition(actor.id,'removed'))return false;
    citizenActors.delete(actor.id);
    citizen.actorId=null;
    citizen.alert=null;
    citizen.workday=citizen.owner.createWorkday();
    return true;
  }
  function updateCitizenProjections(dt){
    if(!indexedCitizens){
      for(const citizen of citizens.values())advanceUnloaded(citizen,dt);
      for(const citizen of citizens.values())prepareCitizen(citizen);
      return;
    }
    for(const citizen of continuousCitizens)advanceUnloaded(citizen,dt);
    for(const citizen of continuousCitizens){
      if(citizen.owner.continueUnloaded||!releaseUnloadedCitizen(citizen))prepareCitizen(citizen);
    }
    for(const citizen of residentCitizens){
      if(!releaseUnloadedCitizen(citizen))prepareCitizen(citizen);
      if(!citizen.actorId){
        residentCitizens.delete(citizen);
        queueCitizen(citizen);
      }
    }
    const observer=playerAt();
    if(!validPoint(observer))return;
    const x=Math.floor(observer[0]/16),z=Math.floor(observer[2]/16);
    for(const [dx,dz] of chunkOffsets){
      const name=chunkKey(x+dx,z+dz),pending=pendingCitizens.get(name);
      if(!pending)continue;
      for(const citizen of pending){
        prepareCitizen(citizen);
        if(citizen.actorId){
          pending.delete(citizen);
          residentCitizens.add(citizen);
        }else{
          const [homeX,,homeZ]=citizen.workday.start;
          if(chunkKey(Math.floor(homeX/16),Math.floor(homeZ/16))!==name){
            pending.delete(citizen);
            queueCitizen(citizen);
          }
        }
      }
      if(!pending.size)pendingCitizens.delete(name);
    }
  }
  function citizenCommand(mob,dt){
    const citizen=citizenActors.get(mob.id);
    if(!citizen)return null;
    if(citizen.owner.watchHostiles&&mob.grounded&&['watch-west','watch-east'].includes(citizen.workday.intent)){
      let nearest=null,reach=7;
      const eye=[mob.position[0],mob.position[1]+mob.species.body.height*.72,mob.position[2]];
      for(const actor of residentHostiles){
        const [x,y,z]=actor.position,center=[x,y+actor.species.body.height*.58,z];
        const distance=Math.hypot(x-eye[0],center[1]-eye[1],z-eye[2]);
        if(distance>reach||!query.lineOfSight(eye,center))continue;
        nearest=actor;reach=distance;
      }
      if(nearest){
        citizen.alert={id:nearest.id,species:nearest.species.id,post:citizen.workday.intent};
        return [0,0];
      }
    }
    citizen.alert=null;
    const before=citizen.workday.completedCycles;
    const command=citizen.workday.command(mob,dt,queryResident,citizen.owner.servesAtWorkplace?.(playerAt())===true);
    if(citizen.workday.completedCycles!==before&&mob.grounded&&queryResident(mob.position))
      citizen.owner.saveWorkday(citizen.workday.snapshot(mob.position));
    return command??[0,0];
  }
  function saveCitizen(){
    if(disposed)return null;
    let result=null;
    for(const [id,citizen] of citizenActors){
      const actor=engine.get(id);
      if(!citizen.owner.isCurrent()||!actor?.grounded||!['active','idle'].includes(actor.state)||
         !queryResident(actor.position))continue;
      const saved=citizen.owner.saveWorkday(citizen.workday.snapshot(actor.position));
      result=(result??true)&&saved;
    }
    for(const citizen of citizens.values()){
      // A stood-down citizen's paused route place is still its schedule; a registered owner may save it.
      if(!citizen.distant||!(citizen.owner.isRegistered??citizen.owner.isCurrent)())continue;
      const saved=citizen.owner.saveWorkday(citizen.workday.snapshot(citizen.workday.position));
      result=(result??true)&&saved;
    }
    return result;
  }
  function citizenStatus(id){
    const citizen=citizens.get(id);
    if(disposed||!citizen?.owner.isCurrent())return null;
    const {owner,workday}=citizen, actor=engine.get(citizen.actorId);
    return {id:owner.id,registrationRevision:owner.registrationRevision,
      placementRevision:owner.placementRevision,intent:citizen.alert?'watch-threat':workday.intent,restored:workday.restored,
      ...(citizen.alert?{alert:{...citizen.alert}}:{}),
      ...(owner.readCompletedCycles?{completedCycles:owner.readCompletedCycles()}:{}),
      ...(citizen.distant?{distant:{position:[...workday.position]}}:{}),
      actor:actor&&{id:actor.id,position:actor.position,state:actor.state,grounded:actor.grounded}};
  }
  function aimedCitizen(id,eye,forward){
    const status=citizenStatus(id), actor=status?.actor&&engine.get(status.actor.id);
    if(!player.alive||!actor?.grounded||!queryResident(actor.position)||!['active','idle'].includes(actor.state)||
       !aimedCreature([actor],query,eye,forward))return null;
    return { ...status, sourceRevision:String(query.revision()) };
  }
  const ecology=new PopulationManager(engine,query,{seed,species:[...modelIds],spawnOnFirstVisit,allowNaturalBirth,
    // Tame ownership persists in the existing per-seed checksummed sidecar.
    // Protect it from six-second ecology GC without elevating a horse to a
    // bonded-only MobEngine.important checkpoint bit.
    // A native habitat slot also retains its own actor while it is dormant.
    // A source-verified ordinary workday must not freeze at the wildlife activity radius.
    // Physical residency, live route authority, engine capacity and collision remain mandatory.
    keepResidentActive:mob=>{const c=citizenActors.get(mob.id);return c?.owner.ordinaryResidentClock===true&&!c.owner.watchHostiles&&c.owner.isCurrent()===true;},
    isProtected:mob=>mob.encounter===true||citizenActors.has(mob.id)||faunaActors.has(mob.id)||
      creativeSpawnIds.has(mob.id)||animals.isTamed(mob.id,{id:OWNER})
  });
  // A healthy checksummed roster does not grant write permission to a
  // protected current world. Suspend unsaved creature simulation and actions
  // until the actual world's synchronous authority returns primitive true.
  // Never poison or replace intact save bytes merely because it is revoked.
  function canUseHost(permission,quarantineOnAuthorityError=false){
    // Both the real world identity and its write authority can be temporarily
    // unavailable during a switch or recovery. Direct saves and simulation
    // fail closed WITHOUT damaging healthy old-world checksums. A provisional
    // Creative egg transaction must still propagate an unexpected authority
    // exception to the existing rollback/quarantine handler.
    if(disposed||readOnly)return false;
    try{return world.seed===seed&&permission()===true&&(canonicalHealth===null||canonicalHealth.isCurrent()===true);}
    catch(error){
      if(quarantineOnAuthorityError)throw error;
      return false;
    }
  }
  function canAct({quarantineOnAuthorityError=false}={}){
    return canUseHost(allowWrites,quarantineOnAuthorityError);
  }
  function canReadFaunaWitness(request){
    return allowNativeFauna()===true&&player.alive&&
      (canAct()||request!==undefined&&canUseHost(()=>allowGatheringSettlementRead(request)));
  }
  async function settleDamage(event){
    if(!canAct()||!canonicalHealth)return null;
    const authority=canonicalHealth,ack=await authority.settleDamage(event);
    if(!canAct()||authority!==canonicalHealth)return null;
    if(ack?.status==='committed'&&ack.playEffect===true)onPlayerDamage({health:ack.health.health,
      amount:ack.outcome.healthBefore-ack.outcome.healthAfter,down:ack.outcome.down});
    return ack;
  }
  const player={
    id:OWNER,height:1.72,threatening:true,
    get position(){return playerAt();},
    get alive(){return playerHealth()>0;},
    get settleDamage(){return canonicalHealth===null?undefined:settleDamage;},
    damage(amount){
      if(canonicalHealth!==null||!canAct()||health<=0||damageCooldown>0||
         !Number.isFinite(amount)||amount<=0)return false;
      health=Math.max(0,health-amount);
      damageCooldown=.7;
      onPlayerDamage({health,amount,down:health===0});
      return true;
    }
  };
  function hearDungeonAlarm(alert,position){
    const layout=world.forgottenDepthsLayout;
    if(!layout||!canAct()||alert?.kind!=='attention-request'||typeof alert.id!=='string'||alert.sourceRevision!==layout.geometry.layoutDigest||
       !alert.id.startsWith(layout.graph.dungeonId+'/'+alert.sourceRevision+'/alarm:'+alert.roomId+':')||
       !queryResident(position)||world.get(...position.map(Math.floor))!==0)return false;
    dungeonSound={position:[...position],loudness:1,until:elapsed+.3};
    return true;
  }
  function encounterMovement(mob){
    if(mob.species.movement.capabilities.includes('fly'))return 'hover';
    if(mob.species.id===vaultKeeperProfile.id||mob.species.id==='fd-species:ironbound-construct')return 'hold';
    if(mob.species.id==='fd-species:hollow-beast')return 'lunge';
    return null;
  }
  function encounterHazard(mob,target){
    const observation={world,actor:mob,target,tick:Math.floor(elapsed*30),
      readRevision:()=>String(query.revision()),resident:queryResident};
    return mob?.species.id===vaultKeeperProfile.id?vaultStomp(observation):dungeonCreatureHazard(observation);
  }
  function encounterStrike(mob,target){
    if(!queryResident(target.position)||!drawDungeon?.().some(actor=>actor.id===mob.id))return false;
    const hazard=encounterHazard(mob,target.position);
    if(hazard)return dungeonHazardHits(hazard,target.position);
    const readRevision=()=>String(query.revision());
    const result=spectralArcherVolley({world,actor:mob,target:target.position,
      tick:Math.floor(elapsed*30),readRevision,resident:queryResident});
    return result?.hit===true;
  }
  function encounterExposure(target){
    const mob=engine.get(bossBattle.actorId);
    const current=mob&&drawDungeon().some(actor=>actor.id===mob.id);
    return bossBattle.step(mob,current?target?.position??null:null,playerGrounded()===true);
  }
  function setFaunaDefeat(slot,mob,point,healthBefore){
    slot.defeat=Object.freeze({species:mob.species.id,actorId:mob.id,origin:mob.origin,
      point,healthBefore,revision:query.revision()});
  }
  function recoverStruckFauna(phase){
    if(!combatFauna||recoveredFaunaCombat)return;
    recoveredFaunaCombat=true;
    const accepted=nativeFaunaCombat.readLatest();
    const row=accepted?.actor,owner=combatFauna.owner;
    if(!row||
        row.species!==owner.species.id||!row.origin.every((value,index)=>value===owner.perch[index]))return;
    if(!engine.reserveNativeActorIdentity(row.id)||!owner.active(phase)||
        Math.floor(accepted.worldTimeMs/SKY_DAY_MS)!==Math.floor(nativeFaunaCombat.readTime()/SKY_DAY_MS))return;
    // A resolved same-day actor must not be replaced with a fresh encounter.
    combatFauna.admitted=true;
    if(accepted.removed||!engine.recoverNativeActor(row))return;
    combatFauna.actorId=row.id;
    combatFauna.born=elapsed;
    faunaActors.set(row.id,combatFauna);
    if(accepted.defeatPoint)combatFauna.recoveredDefeat=accepted;
  }
  function updateNativeFauna(observer){
    const phase=skyAt(observer)?.dayPhase;
    recoverStruckFauna(phase);
    for(const slot of faunaSlots){
      const {owner,actorId,index}=slot;
      slot.phase=phase;
      if(!owner.active(phase)){
        if(actorId){
          engine.transition(actorId,'removed');
          faunaActors.delete(actorId);
        }
        slot.actorId=null;
        slot.admitted=false;
        slot.defeat=null;
        slot.recoveredDefeat=null;
        continue;
      }
      const live=actorId&&engine.get(actorId);
      if(live){
        if(live.state==='dormant'){
          const volume=query.volume(live.position,live.species.body);
          if(volume==='clear')engine.transition(live.id,'idle');
          else if(volume==='unknown'&&live.motionMode==='fly'&&owner.resumeAtPerch){
            const point=owner.observe(query,observer,phase,index);
            const vacant=point&&!engine.all().some(mob=>mob.id!==live.id&&Math.abs(mob.position[1]-point[1])<1.5&&
              Math.hypot(mob.position[0]-point[0],mob.position[2]-point[2])<mob.species.body.radius+owner.species.body.radius);
            if(vacant&&point.every((value,axis)=>value===live.origin[axis])&&engine.resumeDormantAtOrigin(live.id)){
              slot.born=elapsed;
              owner.resumeAtPerch(live.id);
            }
          }
        }
        continue;
      }
      if(slot.admitted||elapsed<slot.nextReview)continue;
      slot.nextReview=elapsed+.35;
      const point=owner.observe(query,observer,phase,index);
      if(!point||engine.all().some(mob=>Math.abs(mob.position[1]-point[1])<1.5&&
         Math.hypot(mob.position[0]-point[0],mob.position[2]-point[2])<mob.species.body.radius+owner.species.body.radius))continue;
      const admitted=engine.spawn(owner.species.id,point);
      if(admitted){
        slot.actorId=admitted;
        slot.admitted=true;
        slot.born=elapsed;
        faunaActors.set(admitted,slot);
      }
    }
  }
  function faunaDirective(mob,observer){
    const slot=faunaActors.get(mob.id);
    return slot?.owner.directive(mob,query,slot.owner.count?elapsed-slot.born:elapsed,observer,slot.phase,slot.index);
  }
  function advance(seconds,regions=[]){
    if(disposed||!Number.isFinite(seconds)||seconds<=0)return;
    const dt=Math.min(seconds,.1);
    residentHostiles=[];
    updateCitizenProjections(dt);
    if(!canAct()){
      weapon?.cancel();
      if(citizenActors.size){
        engine.advance(dt,citizenCommand,[...citizenActors.keys()]);
        engine.drainEvents();
      }
      return;
    }
    elapsed+=dt;
    encounterAuthority?.reconcile?.();
    frontierEncounter?.reconcile();
    if(weapon&&player.alive)weapon.advance(dt,player.position,applyWeaponImpact);
    else weapon?.cancel();
    if(dungeonSound&&elapsed>=dungeonSound.until)dungeonSound=null;
    if(canonicalHealth===null)damageCooldown=Math.max(0,damageCooldown-dt);
    if(canonicalHealth===null)consumeDungeonTrap?.(amount=>player.damage(amount));
    companions.advance(dt);animals.advance(dt);
    if(allowLivestockGrowth()===true&&canAct()){
      animals.advanceOwnedGrowth(dt,player,save);
      const child=animals.advanceGestation(dt,player,save);
      if(child)onLivestockBirth(engine.get(child).species.displayName);
    }
    const observer=player.position;
    if(faunaSlots.length&&player.alive&&allowNativeFauna()===true)updateNativeFauna(observer);
    const revision=trackBirth?query.revision():null;
    const {spawned}=ecology.advance(dt,observer,regions);
    if(nativeStarterBirths&&nativeStarterBirths.size<starterWitnessLimit&&spawned&&revision===query.revision()&&canAct()){
      const birth=engine.get(spawned);
      if(birth?.homeChunk&&starterHostiles.has(birth.species.id)){
        nativeStarterBirths.set(birth.id,Object.freeze({id:birth.id,species:birth.species.id,origin:Object.freeze([...birth.origin]),
          homeChunk:birth.homeChunk,observer:Object.freeze([...observer]),worldRevision:revision}));
      }
    }
    const peers=engine.all();
    if(watchesHostiles)residentHostiles=peers.filter(mob=>mob.species.classification==='hostile'&&
      ['active','idle'].includes(mob.state)&&queryResident(mob.position));
    const threat=peers.find(m=>m.species.classification==='hostile'&&
      m.state==='active'&&Math.hypot(...m.position.map((x,i)=>x-player.position[i]))<8);
    combat.advance(dt,player,{
      ...(drawDungeon?{encounterStrike,encounterMovement}:{}),
      ...(bossBattle||frontierEncounter?{
        encounterExposure:target=>frontierEncounter?.step(elapsed,target)??(bossBattle?encounterExposure(target):null),
      }:{}),
      ...(dungeonSound?{disturbances:[dungeonSound]}:{}),
      ...(citizenActors.size?{citizenCommand}:{}),
      ...(territorialFauna?{territorialCombat:mob=>faunaActors.get(mob.id)?.owner.territorialCombat===true}:{}),
      override:mob=>mob.id===bossBattle?.actorId||mob.id===frontierEncounter?.actorId?{state:'arena',heading:[0,0]}:
        faunaDirective(mob,observer)??animals.directive(mob)??
        companions.directive(mob,player,threat?.id??null)??
        // An owned animal must not run from its own player as though the
        // threatening flag represented a stranger. Stay approachable within
        // mounting distance; otherwise use the original voxel navigator to
        // follow toward the owner. Wild animals retain their normal instincts.
        (animals.isTamed(mob.id,player)?
          (animals.isStaying(mob.id)||Math.hypot(...mob.position.map((v,i)=>v-player.position[i]))<=1.5?
            {state:'tamed-calm',heading:[0,0]}:
            {state:'tamed-follow',destination:player.position}):null)
    });
    if(territorialFauna&&typeof onNativeDefense==='function'&&player.alive&&allowNativeFauna()===true){
      for(const {owner,actorId} of faunaSlots){
        if(!owner.territorialCombat||!actorId||!engine.get(actorId))continue;
        const hit=combat.events.some(event=>event.type==='damage'&&event.target===player.id&&
          event.source===actorId&&event.amount===owner.species.combat.damage);
        const cue=hit?'strike':behavior.state(actorId);
        if(cue==='strike'||cue==='prepare-attack')
          onNativeDefense({source:owner.species.id,actorId,perch:owner.perch,observer:player.position,cue});
      }
    }
    if(moltOwner&&allowNativeFauna()===true){
      for(const slot of faunaSlots){
        const mob=slot.actorId&&engine.get(slot.actorId);
        if(mob?.state==='active'||mob?.state==='idle')slot.owner.afterMovement?.(mob,query,slot.index);
      }
    }
    engine.drainEvents();
  }
  // Supplemental actual elapsed applies only to already resident grounded
  // ordinary workers. No spawning, unloaded progression, guard/combat,
  // ecology or weapon advancement, and recheck live authority every substep.
  function advanceOrdinaryResidentCitizenSteps(steps){
    if(!Number.isSafeInteger(steps)||steps<1||steps>9||!canAct()||!player.alive||riderPosition())return 0;
    let advanced=0;
    for(let tick=0;tick<steps;tick++){
      if(!canAct()||!player.alive||riderPosition())break;
      const ids=[];
      for(const [id,citizen] of citizenActors){
        const {owner,workday}=citizen,actor=engine.get(id);
        if(owner.ordinaryResidentClock!==true||owner.watchHostiles||citizen.distant||!owner.isCurrent()||
          !actor?.grounded||!['active','idle'].includes(actor.state)||actor.species.classification==='hostile'||
          !queryResident(actor.position)||!queryResident(workday.goal))continue;
        ids.push(id);
      }
      if(!ids.length||ids.length>8||!engine.advanceSelectedFixedStep(citizenCommand,ids))break;
      advanced++;
    }
    if(advanced)engine.drainEvents();
    return advanced;
  }
  function drawEntities(){
    if(disposed)return [];
    const creatures=[];
    for(const mob of engine.all()){
      if(mob.encounter===true||mob.state==='dormant'||projection&&!queryResident(mob.position))continue;
      const citizen=citizenActors.get(mob.id);
      if(citizen&&(!citizen.owner.isCurrent()||!queryResident(mob.position)))continue;
      const visual=citizen?(mob.state==='active'?'walk':citizen.workday.intent):behavior.state(mob.id);
      creatures.push({...mob,visual});
    }
    // Real hostile ranged attacks must not strike an invisible projectile.
    // Use the four original authored preview projectile meshes with real
    // position/velocity from MobCombat, not synthetic screen-space sprites.
    const projectiles=combat.projectiles.map(shot=>({
      ...shot,species:{id:shot.visual},state:'active',juvenile:false,
      yaw:Math.atan2(shot.velocity[0],shot.velocity[2]),visual:'projectile'
    }));
    const dungeon=drawDungeon?.().map(actor=>{
      if(actor.id===bossBattle?.actorId&&bossBattle.status()?.mode==='warning')return {...actor,visual:'prepare-attack'};
      const visual=behavior.state(actor.id);
      return visual==='prepare-attack'||visual==='attack'?{...actor,visual}:actor;
    })??[];
    const warnings=dungeon.filter(actor=>actor.visual==='prepare-attack')
      .map(actor=>encounterHazard(engine.get(actor.id),player.position)).filter(Boolean);
    const frontier=frontierEncounter?.draw();
    if(frontier)dungeon.push(frontier);
    const frontierWarning=frontierEncounter?.warning();
    if(frontierWarning)warnings.push(frontierWarning);
    if(!warnings.length)encounterPicture=null;
    else{
      const key=warnings.map(warning=>warning.actorId+'/'+warning.revision+'/'+warning.cells.join(';')).join('|');
      if(encounterPicture?.key!==key){
        const cells=new Map(warnings.flatMap(warning=>warning.cells.map(cell=>[String(cell),cell])));
        encounterPicture={key,vertices:Float32Array.from([...cells.values()].flatMap(cell=>
          Array.from(outlineVertices(cell,[1,.63,.3]))))};
      }
    }
    return [...creatures,...dungeon,...projectiles];
  }
  function aimedMob(eye,forward,dungeonReach){
    if(disposed||!player.alive)return null;
    const dungeonIds=drawDungeon?new Set(drawDungeon().map(mob=>mob.id)):null;
    const visibleFrontier=frontierEncounter?.draw()?.id;
    const actors=engine.all().filter(mob=>(mob.encounter!==true||dungeonIds?.has(mob.id)||mob.id===visibleFrontier)&&
      !citizenActors.has(mob.id)&&['active','idle'].includes(mob.state)&&
      (!projection||queryResident(mob.position)));
    return aimedCreature(actors,query,eye,forward,dungeonReach);
  }
  function ownedAnimalShelter(eye,forward,readShelter){
    if(typeof readShelter!=='function'||!canAct()||!player.alive)return null;
    const mob=aimedMob(eye,forward);
    if(!mob||mob.health<=0||!animals.isTamed(mob.id,player)||!queryResident(mob.position))return null;
    const shelter=readShelter(mob,query);
    return shelter?{animal:mob.species.displayName,shelter:shelter.label}:null;
  }
  function careForAnimal(eye,forward,command){
    if(!canAct()||!player.alive)return 'Livestock care is unavailable';
    const mob=aimedMob(eye,forward);
    if(!mob)return 'Look at a nearby owned cow or horse';
    const result=animals.care(mob.id,player,command,tameScope,
      (animal,action)=>observeLivestockCareSource(world,query,animal,action),save);
    if(result==='saved')return mob.species.displayName+(command==='graze'?' grazed on natural pasture':' drank from a natural water source');
    if(result==='satisfied')return mob.species.displayName+(command==='graze'?' has recently grazed':' has recently drunk');
    if(result==='save-failed')return 'Livestock care could not be saved';
    if(result==='no-source')return command==='graze'?'Bring the animal onto natural grass':'Bring the animal beside reachable natural water';
    return 'Livestock care needs a nearby owned cow or horse';
  }
  function readFeedTarget(eye,forward) {
    if((!canAct()&&!canUseHost(allowFeedObservation))||!player.alive)return null;
    const mob=aimedMob(eye,forward);
    if(!mob||mob.health<=0||creativeSpawnIds.has(mob.id)||!['cow','horse'].includes(mob.species.id)||
       !animals.isTamed(mob.id,player)||!queryResident(mob.position)||
       !query.grounded(mob.position,mob.species.body)||query.environment(mob.position).hazard||
       animals.careState(mob.id).graze>0||lastStored===null||storage.getItem(key)!==lastStored)return null;
    return Object.freeze({animalId:mob.id,ownerId:player.id,sourceRevision:String(query.revision()),position:[...mob.position]});
  }
  function ownedAnimalCare(eye,forward){
    const mob=aimedMob(eye,forward);
    if(!mob||!animals.isTamed(mob.id,player)||!['cow','horse'].includes(mob.species.id))return null;
    const {graze,drink}=animals.careState(mob.id);
    return {graze,drink};
  }
  function attack(eye,forward){
    if(!canAct())return null;
    const action=weapon?.equipped();
    const best=aimedMob(eye,forward,action?.reach);
    if(!best)return null;
    if(best.encounter===true&&action){
      weapon.begin(best.id,eye,forward,player.position);
      return {name:best.species.displayName,weapon:action.item.name,pending:true};
    }
    const amount=best.species.classification==='hostile'?8:4;
    const slot=faunaActors.get(best.id);
    const encounterPoint=best.health<=amount&&allowNativeFauna()===true&&slot?.owner.readEncounterPoint?.(best,query);
    return unarmedImpact(best,amount,slot,encounterPoint);
  }
  function unarmedImpact(best,amount,slot,encounterPoint){
    if(!engine.damage(best.id,amount,{recoverable:Boolean(encounterPoint)}))return null;
    if(encounterPoint&&engine.get(best.id)?.state==='downed')setFaunaDefeat(slot,best,encounterPoint,best.health);
    return {name:best.species.displayName,health:engine.get(best.id)?.health??0,
      downed:engine.get(best.id)?.state==='downed'};
  }
  function readNativeEncounterStrike(eye,forward,request){
    if(!combatFauna||!player.alive||allowNativeFauna()!==true||!validPoint(eye)||!validPoint(forward)||
        (!canAct()&&!(request&&canUseHost(()=>nativeFaunaCombat.canReadPending(request)))))return null;
    const target=aimedMob(eye,forward);
    if(!target||faunaActors.get(target.id)!==combatFauna)return null;
    const actor=engine.checkpointActor(target.id);
    const defeatPoint=target.health<=4?combatFauna.owner.readEncounterPoint(target,query)??null:null;
    return {actor,revision:query.revision(),defeatPoint};
  }
  function applyNativeEncounterStrike(accepted,request){
    const row=accepted?.actor,best=row&&engine.get(row.id);
    if(!combatFauna||!canUseHost(()=>nativeFaunaCombat.canReadPending(request))||
        !best||faunaActors.get(best.id)!==combatFauna||
        nativeFaunaCombat.readLatest()!==accepted||best.health!==accepted.healthBefore||
        String(accepted.revision)!==String(query.revision())||
        !best.position.every((value,index)=>value===row.position[index]))return null;
    return unarmedImpact(best,accepted.healthBefore-row.health,combatFauna,accepted.defeatPoint);
  }
  function applyWeaponImpact(id,eye,forward,amount,name,reach){
    const best=aimedMob(eye,forward,reach);
    if(best?.id!==id||best.encounter!==true||!engine.damage(id,amount))return;
    const actor=engine.get(id);
    save();
    onWeaponImpact({weapon:name,name:best.species.displayName,health:actor?.health??0,downed:actor?.state==='downed'});
  }
  function interact(){
    if(!canAct()||!player.alive)return 'Creature interaction unavailable in protected mode';
    const near=engine.all().filter(m=>!citizenActors.has(m.id)&&m.state!=='dormant').map(m=>({
      mob:m,d:Math.hypot(...m.position.map((x,i)=>x-player.position[i]))
    })).filter(x=>x.d<=1.8).sort((a,b)=>a.d-b.d);
    if(!near.length)return 'No creature within reach';
    const {mob}=near[0];
    let saveFailed=false;
    const persist=()=>{
      saveFailed=!save();
      return !saveFailed;
    };
    if(mob.state==='downed'&&companions.rescue(mob.id,player,persist))
      return mob.species.displayName+' rescued';
    if(saveFailed)return 'Creature interaction could not be saved';
    if(companions.befriend(mob.id,player,persist))
      return mob.species.displayName+' joined as a recoverable companion';
    if(saveFailed)return 'Creature interaction could not be saved';
    if(animals.tame(mob.id,player,persist))
      return mob.species.displayName+' tamed';
    return saveFailed?'Creature interaction could not be saved':'No eligible interaction with '+mob.species.displayName;
  }
  function toggleMount(){
    if(!canAct()||!player.alive)return 'Creature riding unavailable in protected mode';
    if(animals.riderPosition(player)){
      animals.dismount(player);
      return 'Dismounted; regular walking controls restored';
    }
    const eligible=engine.all().filter(m=>m.species.riding.eligible&&
      animals.isTamed(m.id,player)&&
      ['idle','active'].includes(m.state)&&
      Math.hypot(...m.position.map((v,i)=>v-player.position[i]))<=2)
      .sort((a,b)=>Math.hypot(...a.position.map((v,i)=>v-player.position[i]))-
        Math.hypot(...b.position.map((v,i)=>v-player.position[i])));
    for(const mob of eligible){
      if(animals.mount(mob.id,player))
        return 'Mounted '+mob.species.displayName+' · move with your normal controls';
    }
    return 'No nearby tamed rideable creature with safe headroom';
  }
  function dismount(){return disposed||projection?false:animals.dismount(player);}
  function riderPosition(){return disposed||projection?null:animals.riderPosition(player);}
  function steerMount(strafe,forward,yaw,run=false){
    if(!canAct()||!riderPosition()||![strafe,forward,yaw].every(Number.isFinite))
      return false;
    // Match original iPhone/keyboard two-thumb frame, not preview axes.
    const dx=Math.sin(yaw)*forward+Math.cos(yaw)*strafe;
    const dz=Math.cos(yaw)*forward-Math.sin(yaw)*strafe;
    return animals.steer(player,[dx,dz],run===true);
  }
  function breedNearby({requireOwnership=false,gestation=false,survival=true}={}){
    if(!canAct()||!player.alive||!survival)return 'Breeding unavailable in protected mode';
    const eligible=engine.all().filter(m=>
      ['idle','active'].includes(m.state)&&
      m.species.breeding.eligible&&!m.juvenile&&
      (!requireOwnership||animals.isTamed(m.id,player))&&
      Math.hypot(...m.position.map((v,i)=>v-player.position[i]))<=3);
    let saveFailed=false,needsCare=false;
    const birthOptions=requireOwnership?{owner:player,saveBirth:()=>{
      saveFailed=true;
      if(!save())return false;
      saveFailed=false;
      return true;
    }}:undefined;
    for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
      const first=eligible[i],second=eligible[j];
      if(first.species.id!==second.species.id||
        Math.hypot(...first.position.map((v,k)=>v-second.position[k]))>2.4)continue;
      if(gestation&&['cow','horse'].includes(first.species.id)){
        const result=animals.startGestation(first.id,second.id,player,save);
        if(result==='reserved')return first.species.displayName+' pair is expecting offspring';
        if(result==='save-failed')return 'Gestation could not be saved';
        if(result==='care-needed')needsCare=true;
        continue;
      }
      const child=animals.breed(first.id,second.id,birthOptions);
      if(saveFailed)return 'Offspring could not be saved';
      if(child)return 'New '+first.species.displayName+' offspring born';
    }
    if(needsCare)return 'Graze and water both adults before breeding';
    return requireOwnership?'Breeding needs two nearby healthy matching adults you own and a clear habitat':
      'Breeding needs two nearby healthy matching adults and clear habitat';
  }
  const tameScope=Object.freeze({worldId:'world:'+seed,profileId:world.base?.generationProfile?.generator??'legacy-world',
    generation:worldKind,actorId:player.id});
  function nearbyTames(){
    return engine.all().filter(mob=>animals.isTamed(mob.id,player))
      .map(mob=>({mob,distance:Math.hypot(...mob.position.map((v,i)=>v-player.position[i]))}))
      .filter(({distance})=>distance<=2).sort((a,b)=>a.distance-b.distance);
  }
  function releaseCandidate(id){
    if(!canAct()||!player.alive)return null;
    const bonded=new Set(companions.slots().map(slot=>slot.id));
    const target=nearbyTames().find(({mob})=>(id===undefined||mob.id===id)&&!bonded.has(mob.id)&&animals.releaseReady(mob.id,player));
    return target?{id:target.mob.id,name:target.mob.species.displayName}:null;
  }
  function releaseTamedAnimal(id,confirmed){
    const target=confirmed===true&&typeof id==='string'?releaseCandidate(id):null;
    if(!target)return 'Creature release requires a nearby eligible animal and confirmation';
    return animals.command(id,player,'release',tameScope,{confirmed,persistRelease:()=>save()})?
      target.name+' released into the wild':'Creature release could not be verified';
  }
  function companionOrder(mode,{allowTamed=true,aim=null}={}){
    if(!canAct()||!player.alive)return 'Companion commands unavailable in protected mode';
    if(!['follow','stay','return'].includes(mode))return 'Unknown companion order';
    const slots=companions.slots().filter(slot=>slot.owner===player.id)
      .map(slot=>({slot,mob:engine.get(slot.id)}))
      .filter(x=>x.mob&&['idle','active'].includes(x.mob.state)&&
        Math.hypot(...x.mob.position.map((v,i)=>v-player.position[i]))<=8)
      .sort((a,b)=>Math.hypot(...a.mob.position.map((v,i)=>v-player.position[i]))-
        Math.hypot(...b.mob.position.map((v,i)=>v-player.position[i])));
    const selected=allowTamed===true&&mode!=='return'&&validPoint(aim?.eye)&&validPoint(aim?.forward)?
      aimedMob(aim.eye,aim.forward):null;
    let saveFailed=false;
    const persistOrder=()=>{
      saveFailed=!save();
      return !saveFailed;
    };
    const failedMessage='Creature order could not be saved';
    if(selected&&animals.isTamed(selected.id,player)&&!slots.some(({slot})=>slot.id===selected.id))
      return animals.command(selected.id,player,mode,tameScope,{persistOrder})?
        selected.species.displayName+' ordered to '+mode:
        saveFailed?failedMessage:'Selected tamed animal cannot receive that order here';
    if(!slots.length){
      if(allowTamed===true&&mode!=='return'){
        for(const {mob} of nearbyTames()){
          if(animals.command(mob.id,player,mode,tameScope,{persistOrder}))
            return mob.species.displayName+' ordered to '+mode;
          if(saveFailed)return failedMessage;
        }
      }
      return 'No awake bonded companion or eligible tamed animal within command range';
    }
    const {slot,mob}=slots[0];
    return companions.command(slot.id,player,mode,persistOrder)?
      mob.species.displayName+' ordered to '+mode:saveFailed?failedMessage:'Companion order rejected safely';
  }
  function spawnCreative(speciesId,point){
    // Permission providers can fail independently of the roster's own state.
    // Reject before allocating a real entity or writing a sidecar.
    if(disposed||readOnly||world.seed!==seed)
      return {ok:false,reason:'Saved creature roster or world identity is protected'};
    let writable=false;
    try{writable=allowWrites()===true;}catch(_){/* Deny unknown permission. */}
    if(!writable)return {ok:false,reason:'Saved creature roster is protected'};
    const species=getSpecies(speciesId);
    if(!species||species.implementation!=='preview')
      return {ok:false,reason:'Unregistered or unimplemented species'};
    if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))
      return {ok:false,reason:'Invalid physical spawn position'};
    if(!query.residentAt(point)||query.volume(point,species.body)!=='clear')
      return {ok:false,reason:'Unloaded, obstructed or unsafe placement'};
    const canFly=species.movement.capabilities.includes('fly');
    const canSwim=species.movement.capabilities.includes('swim')&&
      query.medium([point[0],point[1]+.1,point[2]])==='water';
    if(!canFly&&!canSwim&&!query.grounded(point,species.body))
      return {ok:false,reason:'This creature needs solid ground or valid water'};
    if(engine.counts().total>=32||engine.counts().awake>=LIVE_MOB_ACTIVE_LIMIT)
      return {ok:false,reason:'Creature simulation capacity reached'};
    // Original distance-only separation missed tall bodies: two creatures
    // could have a large feet-to-feet distance yet intersect vertically.
    // Compare their actual radius/height volumes and the original player body.
    const intersects=(a,ab,b,bb)=>
      Math.abs(a[0]-b[0])<ab.radius+bb.radius-1e-5 &&
      Math.abs(a[2]-b[2])<ab.radius+bb.radius-1e-5 &&
      a[1]<b[1]+bb.height-1e-5 && b[1]<a[1]+ab.height-1e-5;
    const playerPosition=player.position;
    if(!Array.isArray(playerPosition)||playerPosition.length!==3||
       !playerPosition.every(Number.isFinite))
      return {ok:false,reason:'Player position is not ready for creature placement'};
    if(intersects(point,species.body,playerPosition,{radius:.28,height:1.78}))
      return {ok:false,reason:'Creature would intersect the player'};
    const overlapping=engine.all().some(mob=>
      ['idle','active','dormant','downed'].includes(mob.state)&&
      intersects(point,species.body,mob.position,mob.species.body));
    if(overlapping)return {ok:false,reason:'Another creature occupies this location'};
    const id=engine.spawn(speciesId,point,{dormant:false,homeChunk:null});
    if(!id)return {ok:false,reason:'Real creature engine rejected the spawn'};
    if(engine.get(id)?.state==='dormant'){
      engine.transition(id,'removed');
      return {ok:false,reason:'Active capacity was lost; no invisible creature saved'};
    }
    creativeSpawnIds.add(id); // Preserve original ecology protection and roster identity.
    let saved=false;
    try{saved=save({quarantineOnAuthorityError:true})===true;}
    catch(_){readOnly=true;damaged=true;}
    if(!saved){
      creativeSpawnIds.delete(id);
      const removed=engine.transition(id,'removed');
      return {ok:false,reason:removed?
        'Creature save could not be verified; active spawn reverted':
        'Creature save and rollback could not be verified; preserve roster'};
    }
    return Object.freeze({ok:true,id,speciesId,position:Object.freeze([...point])});
  }
  function save({quarantineOnAuthorityError=false}={}){
    // Reuse the strict primitive-true, exception-safe mutation gate. A
    // failing direct save must not throw into original main's world-switch
    // disposeLiveMobSession(), leaving the prior MobEngine still live.
    if(!canAct({quarantineOnAuthorityError}))return false;
    let value;
    try{
      // A cached serialized roster is not proof that localStorage still
      // contains it; other tabs may replace or delete the same seed slot.
      const previous=storage.getItem(key);
      if(previous!==lastStored)
        throw Error('Creature save changed outside this session');
      const live=new Set(engine.all().map(mob=>mob.id));
      for(const id of creativeSpawnIds)if(!live.has(id))creativeSpawnIds.delete(id);
      // The CIV registration owns this resident. The legacy creature
      // sidecar continues to serialize its original roster and ownership.
      const savedEngine=citizenActors.size||faunaActors.size||!persistEncounterActors?{checkpoint:()=>{
        const state=engine.checkpoint();
        return {...state,entities:state.entities.filter(mob=>!faunaActors.has(mob.id)&&!citizenActors.has(mob.id)&&(persistEncounterActors||mob.encounter!==true))};
      }}:engine;
      value=serializeRoster({engine:savedEngine,companions,animals,creativeSpawnIds:[...creativeSpawnIds],livestockFeedReceipt});
      // Revalidate the authoritative source before both early-return and
      // write. This guards observable mutation, not external atomicity.
      if(storage.getItem(key)!==previous)
        throw Error('Creature save changed during preparation');
      if(value===lastStored)return true;
      // Keep a verified previous-good copy even if a quota/storage error stops
      // the new commit. Never delete either copy during an upgrade.
      if(previous!==null && previous!==value)storage.setItem(key+'.backup',previous);
      // A previous-good backup is an observable storage write. Recheck the
      // actual canonical primary AFTER that operation, before replacing it.
      // A changed slot is quarantined, not silently overwritten by our draft.
      if(storage.getItem(key)!==previous)
        throw Error('Creature primary changed during backup preparation');
      // World/session permission can also be revoked while backing up.
      // Deny the final write without damaging an otherwise healthy roster.
      if(!canAct())return false;
      storage.setItem(key,value);
      if(storage.getItem(key)!==value)throw Error('Mob sidecar write not verified');
      lastStored=value;return true;
    }catch(error){readOnly=true;damaged=true;return false;}
  }
  function revive(){
    if(disposed||projection)return playerHealth();
    if(canonicalHealth!==null)return canAct()?canonicalHealth.revive():Promise.resolve(null);
    health=100;damageCooldown=2;return health;
  }
  function status(){return {
    enabled:!disposed,species:LIVE_MOB_COUNT+faunaSpecies.size,counts:engine.counts(),
    health:playerHealth(),readonly:readOnly,damaged,companions:companions.slots().length,
    ...(canonicalHealth?{healthAuthority:'canonical'}:{}),
    mounted:Boolean(riderPosition()),creativeSpawned:creativeSpawnIds.size,gpuSafe:true,elapsed,
    ...(projection?{projection:'uni-committed'}:{})
  };}
  function dispose(){
    if(disposed)return;
    disposed=true; // Revoke old-world authority before engine removal events.
    weapon?.cancel();
    if(ownsCanonicalHealth)canonicalHealth?.retire();
    combat.clearProjectiles();
    engine.dispose();
  }
  const rosterView=projection?Object.freeze({checkpoint:()=>engine.checkpoint()}):engine;
  const physicalBodies=()=>disposed?null:engine.all().map(({position:[x,y,z],species:{body:{radius,height}}})=>
    [x-radius,y,z-radius,x+radius,y+height,z+radius]);
  const session={advance,drawEntities,attack,aimedMob,ownedAnimalShelter,careForAnimal,readFeedTarget,ownedAnimalCare,interact,spawnCreative,save,dispose,status,revive,useCanonicalHealth,settleDamage,
    ...(combatFauna?{readNativeEncounterStrike,applyNativeEncounterStrike}:{}),
    ...(moltOwner?{nearbyFaunaMolt:request=>canReadFaunaWitness(request)?moltOwner.nearbyMolt(query,player.position):[]}:{}),
    ...(faunaSlots.length?{
      nativeFaunaStatus:()=>engine.get(faunaSlots[0].actorId)??null,
      nativeFaunaActors:speciesId=>engine.all().filter(mob=>faunaActors.has(mob.id)&&mob.species.id===speciesId),
      observeNativeFaunaYield(eye,forward,request){
        if(!climbFauna||!canReadFaunaWitness(request)||!validPoint(eye)||!validPoint(forward))return null;
        for(const slot of faunaSlots){
          const {owner,actorId,defeat,recoveredDefeat}=slot;
          if(!recoveredDefeat&&(!defeat||defeat.revision!==query.revision()))continue;
          const mob=engine.get(actorId);
          if(mob?.state!=='downed'||mob.health!==0||!aimedCreature([mob],query,eye,forward))continue;
          const point=owner.readEncounterPoint(mob,query);
          if(recoveredDefeat&&point?.every((value,axis)=>value===recoveredDefeat.defeatPoint[axis])){
            setFaunaDefeat(slot,mob,point,recoveredDefeat.healthBefore);
            slot.recoveredDefeat=null;
            return slot.defeat;
          }
          if(defeat?.revision===query.revision()&&point?.every((value,axis)=>value===defeat.point[axis]))return defeat;
        }
        return null;
      },
      observeNativeFauna(eye,forward){
        if(!canAct()||!player.alive||allowNativeFauna()!==true||!validPoint(eye)||!validPoint(forward))return [];
        const sightings=[];
        for(const {owner,actorId} of faunaSlots){
          const mob=actorId&&engine.get(actorId);
          if(!mob||!['idle','active'].includes(mob.state)||!owner.readObservation)continue;
          const sight=owner.readObservation(mob,query,player.position,eye,forward);
          if(sight)sightings.push(sight);
        }
        return sightings;
      },
    }:{}),
    ...(citizens.size?{citizenStatus,aimedCitizen,saveCitizen,
      ...(protectedCitizens.some(owner=>owner.ordinaryResidentClock===true)?{advanceOrdinaryResidentCitizenSteps}:{}),
      citizenTransitions:id=>(transitionLog.get(id)??[]).map(entry=>({...entry,point:[...entry.point]}))}:{}),
    ...(encounterAuthority?{
      admitDungeonEncounter:request=>canAct()?engine.admitEncounter(request):null,
      reconcileDungeonEncounters:()=>canAct()?encounterAuthority.reconcile?.()??0:0,
      dungeonBossPicture:()=>bossBattle?.picture()??null,
      dungeonBossStatus:()=>bossBattle?.status()??null,
    }:{}),
    ...(encounterAuthority||frontierEncounter?{
      dungeonEncounterPicture:()=>encounterPicture,
      cancelWeaponAction:()=>weapon?.cancel(),
    }:{}),
    ...(canonicalHealth===null?{}:{
      recoverHealth:()=>canAct()?canonicalHealth.recover():Promise.resolve(null),
      refreshHealth:()=>canAct()?canonicalHealth.refresh():Promise.resolve(false),
      cancelPendingHealth:()=>canAct()?canonicalHealth.cancelPending():Promise.resolve(null)
    }),
    toggleMount,dismount,riderPosition,steerMount,breedNearby,companionOrder,releaseCandidate,releaseTamedAnimal,physicalBodies,hearDungeonAlarm,
    get query(){return query;}, get engine(){return rosterView;}};
  if(trackBirth)nativeStarterReaders.set(session,id=>{
    const birth=nativeStarterBirths.get(id);
    if(!birth||!canAct()||query.revision()!==birth.worldRevision)return null;
    const actor=engine.get(id);
    return actor&&['idle','active'].includes(actor.state)&&!actor.important&&!actor.juvenile?
      birth:null;
  });
  return session;
}

export async function openCanonicalLiveMobSession(options,authority){
  const canonicalHealth=await (authority?.reservationMode===true?openReservedMobHealth(authority):openCanonicalMobHealth(authority));
  try{return createLiveMobSession({...options,canonicalHealth});}
  catch(error){canonicalHealth.retire();throw error;}
}
