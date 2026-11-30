import { getSpecies, normalizeSpecies, speciesRegistry } from '../mobs/species.mjs';
import { moveBody } from '../mobs/movement.mjs';
import { validPoint } from '../mobs/world-query.mjs';
import {completeBeastCandidateCatalog} from '../mobs/age-of-beasts/complete-catalog.mjs';

export const FIXED_STEP = 1 / 30;
export const DEFAULT_ACTIVE_MOBS = 8;
const MAX_STEPS = 4;
const MAX_EVENTS = 256;
const awake = new Set(['active', 'idle']);
const encounterIdentity = id => typeof id === 'string' && id.length <= 512 &&
  /^fd:v1:-?\d+:-?\d+:-?\d+\/fd1:[0-9a-f]+\/encounter:[a-z0-9.:-]+:(?:member:\d+|boss)$/.test(id);
const encounterProfile = (authority, id, speciesId) => {
  if (!authority || !encounterIdentity(id) || getSpecies(speciesId)) return null;
  const raw=authority.profile(id,speciesId);
  if (!raw || raw.id!==speciesId) return null;
  const s=normalizeSpecies(raw,{dungeon:true});
  return s.implementation==='preview' && s.classification==='hostile' &&
    !s.bonding.eligible && !s.breeding.eligible && !s.riding.eligible && !s.taming.eligible &&
    !s.lifecycle.replenishes && s.lifecycle.persistence==='transient' ? s : null;
};
const NO_MOVEMENT = Object.freeze([0, 0]);
const transitions = Object.freeze({
  active: ['idle', 'dormant', 'downed', 'removed'],
  idle: ['active', 'dormant', 'downed', 'removed'],
  dormant: ['idle', 'removed'],
  downed: ['removed']
});

function snapshot(mob) {
  return Object.freeze({
    id: mob.id, species: mob.species, position: Object.freeze([...mob.position]),
    velocity: Object.freeze([...mob.velocity]), yaw: mob.yaw, state: mob.state,
    health: mob.health, grounded: mob.grounded, origin: mob.origin,
    homeChunk: mob.homeChunk, important: mob.important, juvenile: mob.juvenile, motionMode: mob.motionMode,
    ...(mob.encounter===true?{encounter:true}:{})
  });
}

function limits(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

export class MobEngine {
  #world;
  #seed;
  #next = 0;
  #entities = new Map();
  #awake = 0;
  #events = [];
  #time = 0;
  #maxEntities;
  #maxActive;
  #disposed = false;
  #encounterAuthority;
  #resolveSpecies=getSpecies;
  #expansionFixture=null;
  #fixtureTick=0;

  constructor(world, seed = 179, { maxEntities = 64, maxActive = DEFAULT_ACTIVE_MOBS, encounterAuthority = null } = {}) {
    if (typeof world?.volume !== 'function' || typeof world?.grounded !== 'function' ||
        !Number.isSafeInteger(seed) || !limits(maxEntities, 1, 128) ||
        !limits(maxActive, 1, 32)) throw new TypeError('Invalid mob engine options');
    if (encounterAuthority!==null && !['profile','authorize','restore'].every(k=>typeof encounterAuthority?.[k]==='function'))
      throw new TypeError('Invalid encounter authority');
    this.#encounterAuthority=encounterAuthority;
    this.#world = world;
    this.#seed = seed | 0;
    this.#maxEntities = maxEntities;
    this.#maxActive = Math.min(maxActive, maxEntities);
  }

  static createExpansionFixture(world, seed, {catalog, admit, step, restore=null, encounterAuthority=null} = {}) {
    if (catalog!==completeBeastCandidateCatalog().index || catalog?.size!==100 || !Array.isArray(catalog.records) ||
        catalog.records.length!==100 || typeof catalog.get!=='function' ||
        typeof admit!=='function' || typeof step!=='function' || (restore!==null&&typeof restore!=='function') ||
        speciesRegistry.some((s,i)=>catalog.records[i]!==s||catalog.get(s.id)!==s) ||
        new Set(catalog.records.map(s=>s?.id)).size!==100 ||
        catalog.records.some(s=>!Object.isFrozen(s)||s.implementation!=='preview'||catalog.get(s.id)!==s))
      throw new TypeError('Invalid expansion fixture catalog');
    const engine=new MobEngine(world,seed,{maxEntities:32,maxActive:8,encounterAuthority});
    const records=new Map(catalog.records.map(s=>[s.id,s]));
    engine.#resolveSpecies=id=>records.get(id);
    engine.#expansionFixture=Object.freeze({admit,step,restore});
    return engine;
  }

  #emit(event) {
    if (this.#events.length === MAX_EVENTS) this.#events.shift();
    this.#events.push(Object.freeze(event));
  }

  spawn(speciesId, point, { dormant = false, homeChunk = null, juvenile = false } = {}) {
    if (this.#disposed || this.#entities.size >= this.#maxEntities ||
        this.#next >= Number.MAX_SAFE_INTEGER-1 || !validPoint(point)) return null;
    const species = this.#resolveSpecies(speciesId);
    if (!species || species.implementation !== 'preview') return null;
    // Admission is read-only until every physical-world supplier completes.
    // Do not reserve an identity, awake slot or event for a stale sample.
    const originalPoint = [...point];
    const hasRevision = typeof this.#world.revision === 'function';
    const version = hasRevision ? this.#world.revision() : null;
    if (this.#expansionFixture && !getSpecies(speciesId) &&
        (!hasRevision || this.#expansionFixture.admit(speciesId,Object.freeze([...point]),homeChunk)!==true)) return null;
    if (this.#world.volume(point, species.body) !== 'clear') return null;
    const grounded = this.#world.grounded(point, species.body);
    if (typeof this.#world.residentAt === 'function' &&
        this.#world.residentAt(point) !== true) return null;
    if (hasRevision && !Object.is(this.#world.revision(), version)) return null;
    if (!validPoint(point) ||
        originalPoint.some((value, axis) => !Object.is(value, point[axis])) ||
        this.#disposed || this.#entities.size >= this.#maxEntities ||
        this.#next >= Number.MAX_SAFE_INTEGER-1) return null;
    const count = ++this.#next;
    const id = 'mob-' + (this.#seed >>> 0).toString(36) + '-' + count.toString(36);
    const state = dormant || this.#awake >= this.#maxActive ? 'dormant' : 'idle';
    const entity = {
      id, species, origin: Object.freeze([...point]), position: [...point], juvenile: juvenile === true,
      velocity: [0, 0, 0], yaw: 0, health: species.combat.health, state,
      grounded, homeChunk, important: false, motionMode: 'walk',
      randomState: (this.#seed ^ Math.imul(count, 0x9e3779b9)) >>> 0
    };
    if (awake.has(state)) this.#awake++;
    this.#entities.set(id, entity);
    this.#emit({ type: 'spawn', id, state });
    return id;
  }

  // Explicit owner admission: no natural ecology spawn, no invented combat profile.
  admitEncounter(request) {
    try {
      const auth=this.#encounterAuthority;
      if (!auth || !request || !encounterIdentity(request.id) || !validPoint(request.center) ||
          typeof request.modelId!=='string' || !this.#world.revision ||
          typeof this.#world.residentAt!=='function' || this.#disposed ||
          this.#entities.has(request.id) || this.#entities.size>=this.#maxEntities ||
          this.#awake>=this.#maxActive || this.#next>=Number.MAX_SAFE_INTEGER-1) return null;
      const q=Object.freeze({id:request.id,modelId:request.modelId,center:Object.freeze([...request.center]),revision:request.revision});
      const version=this.#world.revision();
      if (!Object.is(version,q.revision) || auth.authorize(q)!==true) return null;
      if(this.#resolveSpecies(q.modelId))return null;
      const species=encounterProfile(auth,q.id,q.modelId);
      if (!species || this.#world.volume(q.center,species.body)!=='clear' ||
          this.#world.residentAt(q.center)!==true) return null;
      const grounded=this.#world.grounded(q.center,species.body);
      if (!species.movement.capabilities.includes('fly') && grounded!==true) return null;
      if (auth.authorize(q)!==true || !Object.is(this.#world.revision(),version) ||
          this.#disposed || this.#entities.has(q.id) || this.#entities.size>=this.#maxEntities ||
          this.#awake>=this.#maxActive || this.#next>=Number.MAX_SAFE_INTEGER-1) return null;
      const count=++this.#next;
      this.#entities.set(q.id,{id:q.id,species,origin:Object.freeze([...q.center]),position:[...q.center],
        velocity:[0,0,0],yaw:0,health:species.combat.health,state:'idle',grounded,homeChunk:null,
        important:false,juvenile:false,motionMode:'walk',encounter:true,
        randomState:(this.#seed^Math.imul(count,0x9e3779b9))>>>0});
      this.#awake++;
      this.#emit({type:'spawn',id:q.id,state:'idle'});
      return q.id;
    } catch { return null; }
  }

  get(id) {
    const mob = this.#entities.get(id);
    return mob ? snapshot(mob) : undefined;
  }

  all() {
    return Array.from(this.#entities.values(), snapshot);
  }

  counts() {
    return Object.freeze({ total: this.#entities.size, awake: this.#awake });
  }

  random(id) {
    const mob = this.#entities.get(id);
    if (!mob) return undefined;
    mob.randomState = (Math.imul(mob.randomState, 1664525) + 1013904223) >>> 0;
    return mob.randomState / 2 ** 32;
  }

  protectIdentity(id) {
    const mob = this.#entities.get(id);
    if (!mob?.species.bonding.eligible) return false;
    mob.important = true;
    return true;
  }

  // Wake/recovery reads must finish before the engine publishes an awake
  // slot. An owner callback can change the source or reenter the engine.
  #canWake(mob, groundedRequired) {
    if (this.#disposed || this.#awake >= this.#maxActive) return false;
    const priorState = mob.state;
    const point = [...mob.position];
    const hasRevision = typeof this.#world.revision === 'function';
    const version = hasRevision ? this.#world.revision() : null;
    const clear = groundedRequired ?
      this.#world.grounded(point, mob.species.body) :
      this.#world.volume(point, mob.species.body) === 'clear';
    if (!clear) return false;
    if (typeof this.#world.residentAt === 'function' &&
        this.#world.residentAt(point) !== true) return false;
    if (hasRevision && !Object.is(this.#world.revision(), version)) return false;
    return !this.#disposed && this.#entities.get(mob.id) === mob &&
      mob.state === priorState && this.#awake < this.#maxActive &&
      validPoint(point) && point.every((value, axis) => Object.is(value, mob.position[axis]));
  }

  transition(id, state) {
    const mob = this.#entities.get(id);
    if (!mob || !transitions[mob.state].includes(state) ||
        (state === 'removed' && mob.important)) return false;
    // Encounter identities may sleep without a lease; wake and retirement require
    // their compiled owner. Never treat ordinary ecology removal as defeat.
    if(mob.encounter===true && (state==='removed'||(mob.state==='dormant'&&state==='idle'))){
      try{if(this.#encounterAuthority?.lifecycle?.(snapshot(mob),state)!==true)return false;}
      catch{return false;}
      if(this.#entities.get(id)!==mob)return false;
    }
    const wasAwake = awake.has(mob.state);
    const willBeAwake = awake.has(state);
    if (willBeAwake && !wasAwake && !this.#canWake(mob, false)) return false;
    this.#awake += Number(willBeAwake) - Number(wasAwake);
    if (!willBeAwake) mob.velocity.fill(0);
    if (state === 'removed') this.#entities.delete(id);
    else mob.state = state;
    this.#emit({ type: 'state', id, state });
    return true;
  }

  damage(id, amount, { recoverable = false } = {}) {
    const mob = this.#entities.get(id);
    if (!mob || !awake.has(mob.state) || !Number.isFinite(amount) || amount <= 0) return false;
    mob.health = Math.max(0, mob.health - amount);
    this.#emit({ type: 'hurt', id, health: mob.health });
    if (!mob.health) this.transition(id, recoverable || mob.important || mob.encounter===true ? 'downed' : 'removed');
    return true;
  }

  recover(id, fraction = .5) {
    const mob = this.#entities.get(id);
    if (mob?.encounter===true || mob?.state !== 'downed' || !Number.isFinite(fraction) || fraction <= 0 || fraction > 1 ||
        !this.#canWake(mob, true))
      return false;
    mob.health = mob.species.combat.health * fraction;
    mob.state = 'idle';
    this.#awake++;
    this.#emit({ type: 'state', id, state: 'idle' });
    return true;
  }

  advance(seconds, controller) {
    if (this.#disposed || !Number.isFinite(seconds) || seconds < 0) return 0;
    this.#time += Math.min(seconds, MAX_STEPS * FIXED_STEP);
    let steps = 0;
    while (steps < MAX_STEPS && this.#time + 1e-10 >= FIXED_STEP) {
      this.#time = Math.max(0, this.#time - FIXED_STEP);
      // An event or controller may alter admission. Snapshot the bounded roster
      // so entities created by a controller do not receive a same-tick step.
      const fixtureRoster=this.#expansionFixture?Object.freeze(this.all().filter(m=>!m.encounter)):null;
      const fixtureTick=this.#expansionFixture?++this.#fixtureTick:0;
      for (const mob of [...this.#entities.values()]) {
        if (this.#entities.get(mob.id) !== mob) continue;
        if (mob.state === 'downed') {
          // Downing stops voluntary movement. A body that was falling still
          // settles on real ground before it can become eligible for rescue.
          if (this.#world.volume(mob.position, mob.species.body) === 'clear' &&
              (mob.velocity[1] < 0 || !this.#world.grounded(mob.position, mob.species.body))) {
            moveBody(this.#world, mob, NO_MOVEMENT, FIXED_STEP);
          }
          continue;
        }
        if (!awake.has(mob.state)) continue;
        if (this.#world.volume(mob.position, mob.species.body) !== 'clear') {
          this.transition(mob.id, 'dormant');
          continue;
        }
        const command = controller?.(snapshot(mob), FIXED_STEP);
        if(this.#expansionFixture&&!mob.encounter&&!getSpecies(mob.species.id)){
          if(!awake.has(mob.state)||this.#entities.get(mob.id)!==mob)continue;
          const rev=this.#world.revision?.();
          const before=snapshot(mob);
          let result;
          try{result=this.#expansionFixture.step(before,mob.fixtureMotion,command,fixtureRoster,fixtureTick);}catch{continue;}
          const m=result?.motion,h=result?.hit;
          if(!m||!validPoint(m.position)||!validPoint(m.velocity)||m.velocity.some(v=>Math.abs(v)>16)||
             !Number.isFinite(m.yaw)||Math.abs(m.yaw)>Math.PI||typeof m.grounded!=='boolean'||
             typeof m.motionMode!=='string'||m.motionMode.length>32||
             Math.hypot(...m.position.map((v,i)=>v-before.position[i]))>.6||
             this.#world.volume(m.position,mob.species.body)!=='clear'||this.#world.revision?.()!==rev||
             !awake.has(mob.state)||this.#entities.get(mob.id)!==mob)continue;
          // Damage stays in this same engine, only after all motion checks.
          // The fixture has no durable receipt or production authority.
          const victim=h&&this.#entities.get(h.targetId);
          if(h&&(!victim||victim.encounter===true||victim===mob||!awake.has(victim.state)||!Number.isFinite(h.amount)||h.amount<=0||
             h.amount>mob.species.combat.damage||h.revision!==rev))continue;
          if(h&&!this.damage(h.targetId,h.amount))continue;
          mob.position=[...m.position];mob.velocity=[...m.velocity];mob.yaw=m.yaw;
          mob.grounded=m.grounded;mob.motionMode=m.motionMode;mob.fixtureMotion=result.state;
          const moving=mob.velocity.some(v=>Math.abs(v)>1e-5);
          const state=moving?'active':'idle';
          if(state!==mob.state)this.transition(mob.id,state);
          continue;
        }
        const direction = Array.isArray(command) ? command : command?.direction;
        const heading = Array.isArray(direction) && direction.length === 2 &&
          direction.every(Number.isFinite) ? direction : NO_MOVEMENT;
        if (awake.has(mob.state) && this.#entities.get(mob.id) === mob) {
          const moving = heading.some(Boolean) || (Number.isFinite(command?.vertical) && command.vertical !== 0);
          const state = moving ? 'active' : 'idle';
          if (state !== mob.state) this.transition(mob.id, state);
          moveBody(this.#world, mob, heading, FIXED_STEP, Array.isArray(command) ? undefined : command);
        }
      }
      steps++;
    }
    return steps;
  }

  checkpoint() {
    if (this.#disposed) throw TypeError('Cannot snapshot a disposed mob engine');
    return {
      seed: this.#seed, next: this.#next, maxEntities: this.#maxEntities, maxActive: this.#maxActive,
      entities: Array.from(this.#entities.values(),mob=>({
        id:mob.id,species:mob.species.id,origin:[...mob.origin],position:[...mob.position],
        velocity:[...mob.velocity],yaw:mob.yaw,state:mob.state,health:mob.health,
        homeChunk:mob.homeChunk,important:mob.important,juvenile:mob.juvenile,randomState:mob.randomState,
        ...(mob.encounter===true?{encounter:true}:{})
      }))
    };
  }

  static fromCheckpoint(world, state, {encounterAuthority=null,expansion=null}={}) {
    if (!state || !limits(state.seed,-2147483648,2147483647) ||
        !limits(state.next,0,Number.MAX_SAFE_INTEGER-1) || !Array.isArray(state.entities) ||
        state.entities.length > state.maxEntities) throw TypeError('Invalid mob engine checkpoint');
    if(expansion!==null&&(state.maxEntities!==32||state.maxActive!==8||typeof expansion.restore!=='function'))throw TypeError('Invalid expansion checkpoint authority');
    const engine=expansion===null?new MobEngine(world,state.seed,{maxEntities:state.maxEntities,maxActive:state.maxActive,encounterAuthority}):
      MobEngine.createExpansionFixture(world,state.seed,{...expansion,encounterAuthority});
    const identityPrefix='mob-'+(state.seed>>>0).toString(36)+'-';
    engine.#next=state.next;
    for (const row of state.entities) {
      const key=typeof row?.id==='string' && row.id.startsWith(identityPrefix)
        ? row.id.slice(identityPrefix.length) : '';
      const serial=Number.parseInt(key,36);
      const encounter=row?.encounter===true;
      if (engine.#entities.has(row?.id) || (encounter ?
          !encounterIdentity(row.id) || !encounterAuthority || encounterAuthority.restore(row)!==true :
          Object.hasOwn(row??{},'encounter') || !limits(serial,1,state.next) || serial.toString(36)!==key))
        throw TypeError('Invalid or duplicate mob identity');
      const species=encounter ? encounterProfile(encounterAuthority,row.id,row.species) : engine.#resolveSpecies(row.species);
      const expanded=!encounter&&!getSpecies(row.species);
      
      if (encounter && (row.important!==false || row.juvenile!==false || row.homeChunk!==null))
        throw TypeError('Invalid encounter lifecycle');
      if (species?.implementation!=='preview' || !Object.hasOwn(transitions,row.state) ||
          !validPoint(row.origin) || !validPoint(row.position) || !validPoint(row.velocity) ||
          row.velocity.some(value=>Math.abs(value)>16) || !Number.isFinite(row.yaw) ||
          Math.abs(row.yaw)>Math.PI || !Number.isFinite(row.health) || row.health<0 ||
          row.health>species.combat.health || (row.state!=='downed' && row.health===0) ||
          !limits(row.randomState,0,0xffffffff) || typeof row.important!=='boolean' ||
          typeof row.juvenile!=='boolean' || (row.important&&!species.bonding.eligible) ||
          (row.juvenile&&!species.breeding.eligible) ||
          (row.homeChunk!==null && (typeof row.homeChunk!=='string' || !/^-?\d+,-?\d+,-?\d+$/.test(row.homeChunk) ||
            row.homeChunk.length>64))) throw TypeError('Invalid mob state');
      // Original fixture motion/attack windup is not persisted. Restore expansion actors asleep, never replay an attack.
      let nextState=expanded&&awake.has(row.state)?'dormant':row.state;
      if(expanded){
        if(typeof world.revision!=='function')throw TypeError('Missing expansion restore revision');
        const rev=world.revision(), witness=Object.freeze({...row,origin:Object.freeze([...row.origin]),position:Object.freeze([...row.position]),velocity:Object.freeze([...row.velocity])});
        if(engine.#expansionFixture?.restore?.(witness)!==true||world.revision()!==rev||JSON.stringify(row)!==JSON.stringify(witness))throw TypeError('Unverified expansion checkpoint');
      }
      const resident=world.volume(row.position,species.body)==='clear';
      if (awake.has(nextState) && !resident) nextState='dormant';
      if (awake.has(nextState) && ++engine.#awake > engine.#maxActive)
        throw TypeError('Mob checkpoint exceeds active capacity');
      engine.#entities.set(row.id,{
        ...row,species,state:nextState,origin:Object.freeze([...row.origin]),position:[...row.position],
        velocity:nextState===row.state && resident ? [...row.velocity] : [0,0,0],
        grounded:resident && world.grounded(row.position,species.body),motionMode:'walk',fixtureMotion:undefined
      });
    }
    return engine;
  }


  // UNI S57 isolated base-roster private continuity. Expansion and encounter
  // ownership require their own checkpoint witnesses and remain fail-closed.
  privateCheckpoint() {
    if(this.#disposed||this.#expansionFixture!==null||this.#encounterAuthority!==null||
       typeof this.#world.revision!=='function')throw TypeError('Unqualified engine authority');
    const rev=this.#world.revision();
    if(!Number.isSafeInteger(rev)||rev<0||!Number.isFinite(this.#time)||this.#time<0||this.#time>=FIXED_STEP)throw TypeError('Invalid engine scope');
    const state={version:1,worldRevision:rev,engine:this.checkpoint(),fraction:this.#time,
      motion:[...this.#entities].map(([id,m])=>[id,m.grounded,m.motionMode]),
      events:this.#events.map(e=>({...e}))};
    const raw=JSON.stringify(state);
    if(raw.length>196608||this.#world.revision()!==rev)throw TypeError('Invalid engine checkpoint');
    return JSON.parse(raw);
  }

  static fromPrivateCheckpoint(world,state,verify) {
    const fail=()=>{throw TypeError('Invalid engine private checkpoint');};
    const keys=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
    if(!keys(state,['version','worldRevision','engine','fraction','motion','events'])||
       state.version!==1||typeof world?.revision!=='function'||!Number.isSafeInteger(state.worldRevision)||
       state.worldRevision<0||world.revision()!==state.worldRevision||typeof verify!=='function'||
       !Number.isFinite(state.fraction)||state.fraction<0||state.fraction>=FIXED_STEP||
       !Array.isArray(state.motion)||state.motion.length>128||!Array.isArray(state.events)||state.events.length>MAX_EVENTS||
       !Array.isArray(state.engine?.entities)||state.engine.entities.some(r=>r?.encounter===true||!getSpecies(r?.species)))fail();
    const raw=JSON.stringify(state);if(raw.length>196608)fail();
    const s=JSON.parse(raw);
    let e;
    try{
      e=MobEngine.fromCheckpoint(world,s.engine);
      if(JSON.stringify(e.checkpoint())!==JSON.stringify(s.engine)||s.motion.length!==e.#entities.size)fail();
      const ids=[...e.#entities.keys()];
      for(let i=0;i<s.motion.length;i++){
        const row=s.motion[i],mob=e.#entities.get(ids[i]);
        if(!Array.isArray(row)||row.length!==3||row[0]!==ids[i]||typeof row[1]!=='boolean'||
           !['walk','fly','swim','climb'].includes(row[2])||
           (row[2]!=='walk'&&!mob.species.movement.capabilities.includes(row[2])))fail();
        mob.grounded=row[1];mob.motionMode=row[2];
      }
      const prefix='mob-'+(s.engine.seed>>>0).toString(36)+'-';
      for(const event of s.events){
        const id=event?.id,key=typeof id==='string'&&id.startsWith(prefix)?id.slice(prefix.length):'';
        const serial=Number.parseInt(key,36);
        if(!limits(serial,1,s.engine.next)||serial.toString(36)!==key)fail();
        if(event.type==='hurt'){
          if(!keys(event,['type','id','health'])||!Number.isFinite(event.health)||event.health<0||event.health>500)fail();
        }else if(event.type==='spawn'||event.type==='state'){
          if(!keys(event,['type','id','state'])||
             !(event.type==='spawn'?['idle','dormant']:['active','idle','dormant','downed','removed']).includes(event.state))fail();
        }else fail();
      }
      e.#time=s.fraction;e.#events=s.events.map(x=>Object.freeze({...x}));
      if(verify(raw)!==true||JSON.stringify(state)!==raw||world.revision()!==s.worldRevision||
         JSON.stringify(e.privateCheckpoint())!==raw)fail();
      return e;
    }catch(error){e?.dispose();throw error;}
  }

  drainEvents() {
    const events = this.#events;
    this.#events = [];
    return events;
  }

  dispose() {
    for (const mob of this.#entities.values()) this.#emit({ type: 'state', id: mob.id, state: 'removed' });
    this.#entities.clear();
    this.#awake = 0;
    this.#disposed = true;
    this.#time = 0;
  }
}
