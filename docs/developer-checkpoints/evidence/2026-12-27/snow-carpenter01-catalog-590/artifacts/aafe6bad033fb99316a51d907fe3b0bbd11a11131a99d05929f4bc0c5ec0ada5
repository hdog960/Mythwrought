import { getSpecies, juvenileSpeciesProfile, normalizeSpecies } from './species.mjs';
import { moveBody } from './movement.mjs';
import { validPoint } from './world-query.mjs';

export const FIXED_STEP = 1 / 30;
export const DEFAULT_ACTIVE_MOBS = 8;
export const DEFAULT_MOB_ROSTER_SIZE = 64;
const MAX_STEPS = 4;
const MAX_EVENTS = 256;
const awake = new Set(['active', 'idle']);
const encounterIdentity = id => typeof id === 'string' && id.length <= 512 &&
  /^(?:fd:v1:-?\d+:-?\d+:-?\d+\/fd1:[0-9a-f]+\/encounter:[a-z0-9.:-]+:(?:member:\d+|boss)|veilreach:needlewalk-survey-vault-v1:-?\d+\/encounter:needlewatch-warden:boss|veilreach:celestial-frontier-[a-z-]+-v1:-?\d+\/encounter:frontier-[a-z-]+:boss)$/.test(id);

function encounterProfile(authority, id, modelId) {
  const raw = authority.profile(id, modelId);
  if (!raw || raw.id !== modelId) return null;
  const profile = normalizeSpecies(raw, { dungeon: true });
  return profile.implementation === 'preview' && profile.classification === 'hostile' &&
    !profile.bonding.eligible && !profile.breeding.eligible && !profile.riding.eligible && !profile.taming.eligible &&
    !profile.lifecycle.replenishes && profile.lifecycle.persistence === 'transient' ? profile : null;
}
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
    ...(mob.scaledJuvenile === true ? { scaledJuvenile: true } : {}),
    ...(mob.encounter === true ? { encounter: true } : {}),
  });
}

function checkpointRow(mob) {
  return {
    id:mob.id,species:mob.species.id,origin:[...mob.origin],position:[...mob.position],
    velocity:[...mob.velocity],yaw:mob.yaw,state:mob.state,health:mob.health,
    homeChunk:mob.homeChunk,important:mob.important,juvenile:mob.juvenile,randomState:mob.randomState,
    ...(mob.scaledJuvenile === true ? { scaledJuvenile: true } : {}),
    ...(mob.encounter === true ? { encounter: true } : {}),
  };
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
  #resolveSpecies;
  #encounterAuthority;
  #disposed = false;

  constructor(world, seed = 179, { maxEntities = DEFAULT_MOB_ROSTER_SIZE, maxActive = DEFAULT_ACTIVE_MOBS, resolveSpecies = getSpecies,
    encounterAuthority = null } = {}) {
    if (typeof world?.volume !== 'function' || typeof world?.grounded !== 'function' ||
        typeof resolveSpecies !== 'function' || !Number.isSafeInteger(seed) || !limits(maxEntities, 1, 128) ||
        !limits(maxActive, 1, 32)) throw new TypeError('Invalid mob engine options');
    this.#world = world;
    this.#resolveSpecies = resolveSpecies;
    if (encounterAuthority !== null && !['profile', 'authorize', 'restore'].every(key => typeof encounterAuthority?.[key] === 'function'))
      throw TypeError('Invalid encounter authority');
    this.#encounterAuthority = encounterAuthority;
    this.#seed = seed | 0;
    this.#maxEntities = maxEntities;
    this.#maxActive = Math.min(maxActive, maxEntities);
  }

  #emit(event) {
    if (this.#events.length === MAX_EVENTS) this.#events.shift();
    this.#events.push(Object.freeze(event));
  }

  spawn(speciesId, point, { dormant = false, homeChunk = null, juvenile = false, scaledJuvenile = false } = {}) {
    if (this.#disposed || this.#entities.size >= this.#maxEntities ||
        this.#next >= Number.MAX_SAFE_INTEGER-1 || !validPoint(point)) return null;
    const adult = this.#resolveSpecies(speciesId);
    if (!adult || adult.implementation !== 'preview' ||
        (scaledJuvenile && (juvenile !== true || !adult.breeding.eligible))) return null;
    const species = scaledJuvenile === true ? juvenileSpeciesProfile(adult) : adult;
    // Admission is read-only until every physical-world supplier completes.
    // Do not reserve an identity, awake slot or event for a stale sample.
    const originalPoint = [...point];
    const hasRevision = typeof this.#world.revision === 'function';
    const version = hasRevision ? this.#world.revision() : null;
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
    if (scaledJuvenile === true) entity.scaledJuvenile = true;
    if (awake.has(state)) this.#awake++;
    this.#entities.set(id, entity);
    this.#emit({ type: 'spawn', id, state });
    return id;
  }

  matureJuvenile(id,owner,persist) {
    const original=this.#entities.get(id);
    if(this.#disposed||!original?.scaledJuvenile||!awake.has(original.state)||
      original.health<=0||!validPoint(owner?.position)||!Number.isFinite(owner.height)||owner.height<=0||
      typeof persist!=='function'||typeof this.#world.revision!=='function')return false;
    const adult=this.#resolveSpecies(original.species.id);
    if(!adult?.breeding.eligible)return false;
    const point=original.position,body=adult.body,revision=this.#world.revision();
    if(this.#world.residentAt?.(point)!==true||this.#world.volume(point,body)!=='clear'||
      !this.#world.grounded(point,body))return false;
    const intersects=({position:p,species:{body:peer}})=>
      Math.abs(point[0]-p[0])<body.radius+peer.radius &&
      Math.abs(point[2]-p[2])<body.radius+peer.radius &&
      point[1]<p[1]+peer.height&&p[1]<point[1]+body.height;
    if(intersects({position:owner.position,species:{body:{radius:.28,height:owner.height}}})||
      Array.from(this.#entities.values()).some(mob=>mob!==original&&intersects(mob))||
      this.#world.revision()!==revision||this.#entities.get(id)!==original)return false;
    const matured={...original,species:adult,juvenile:false,
      health:adult.combat.health*(original.health/original.species.combat.health)};
    delete matured.scaledJuvenile;
    this.#entities.set(id,matured);
    try{
      if(persist()===true){
        this.#emit({type:'matured',id});
        return true;
      }
    }catch{}
    this.#entities.set(id,original);
    return false;
  }

  admitEncounter(request) {
    const authority = this.#encounterAuthority, world = this.#world;
    if (!authority || !encounterIdentity(request?.id) || !validPoint(request.center) || typeof request.modelId !== 'string' ||
        typeof world.revision !== 'function' || typeof world.residentAt !== 'function') return null;
    const { id, modelId, revision } = request, center = Object.freeze([...request.center]);
    const room = () => !this.#disposed && !this.#entities.has(id) && this.#entities.size < this.#maxEntities &&
      this.#awake < this.#maxActive && this.#next < Number.MAX_SAFE_INTEGER - 1;
    const proposal = Object.freeze({ id, modelId, center, revision });
    try {
      const version = world.revision();
      if (!room() || !Object.is(version, revision) || authority.authorize(proposal) !== true ||
          this.#resolveSpecies(modelId) || getSpecies(modelId)) return null;
      const species = encounterProfile(authority, id, modelId);
      if (!species || world.residentAt(center) !== true || world.volume(center, species.body) !== 'clear') return null;
      const grounded = world.grounded(center, species.body);
      if (grounded !== true && !species.movement.capabilities.includes('fly')) return null;
      if (authority.authorize(proposal) !== true || !Object.is(world.revision(), version) || !room()) return null;
      const count = ++this.#next;
      this.#entities.set(id, { id, species, origin: center, position: [...center], velocity: [0, 0, 0],
        yaw: 0, health: species.combat.health, state: 'idle', grounded, homeChunk: null, important: false,
        juvenile: false, motionMode: 'walk', encounter: true, randomState: (this.#seed ^ Math.imul(count, 0x9e3779b9)) >>> 0 });
      this.#awake++;
      this.#emit({ type: 'spawn', id, state: 'idle' });
      return id;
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

  protectIdentity(id, persist = () => true) {
    const mob = this.#entities.get(id);
    if (!mob?.species.bonding.eligible) return false;
    const previous = mob.important;
    mob.important = true;
    try { if (persist() === true) return true; } catch {}
    mob.important = previous;
    return false;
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
    const priorState = mob.state;
    if (mob.encounter === true && (state === 'removed' || priorState === 'dormant' && state === 'idle')) {
      try {
        if (this.#encounterAuthority?.lifecycle?.(snapshot(mob), state) !== true ||
            this.#entities.get(id) !== mob || mob.state !== priorState || this.#disposed) return false;
      } catch { return false; }
    }
    const wasAwake = awake.has(priorState);
    const willBeAwake = awake.has(state);
    if (willBeAwake && !wasAwake && !this.#canWake(mob, false)) return false;
    this.#awake += Number(willBeAwake) - Number(wasAwake);
    if (!willBeAwake) mob.velocity.fill(0);
    if (state === 'removed') this.#entities.delete(id);
    else mob.state = state;
    this.#emit({ type: 'state', id, state });
    return true;
  }

  resumeDormantAtOrigin(id) {
    const mob = this.#entities.get(id);
    if (this.#disposed || mob?.state !== 'dormant' || mob.encounter || mob.important ||
        mob.motionMode !== 'fly' || this.#awake >= this.#maxActive) return false;
    const point = mob.origin, revision = this.#world.revision?.();
    if (!this.#world.grounded(point, mob.species.body) ||
        (this.#world.residentAt && !this.#world.residentAt(point)) ||
        this.#world.revision?.() !== revision ||
        this.#disposed || this.#entities.get(id) !== mob || mob.state !== 'dormant' ||
        this.#awake >= this.#maxActive) return false;
    mob.position = [...point];
    mob.velocity.fill(0);
    mob.grounded = true;
    mob.motionMode = 'walk';
    mob.state = 'idle';
    this.#awake++;
    this.#emit({ type: 'state', id, state: 'idle' });
    return true;
  }

  damage(id, amount, { recoverable = false } = {}) {
    const mob = this.#entities.get(id);
    if (!mob || !awake.has(mob.state) || !Number.isFinite(amount) || amount <= 0) return false;
    mob.health = Math.max(0, mob.health - amount);
    this.#emit({ type: 'hurt', id, health: mob.health });
    if (!mob.health) this.transition(id, recoverable || mob.important || mob.encounter === true ? 'downed' : 'removed');
    return true;
  }

  recover(id, fraction = .5, persist = () => true) {
    const mob = this.#entities.get(id);
    if (mob?.encounter === true || mob?.state !== 'downed' || !Number.isFinite(fraction) || fraction <= 0 || fraction > 1 ||
        !this.#canWake(mob, true))
      return false;
    const healthBefore = mob.health;
    mob.health = mob.species.combat.health * fraction;
    mob.state = 'idle';
    this.#awake++;
    try {
      if (persist() === true) {
        this.#emit({ type: 'state', id, state: 'idle' });
        return true;
      }
    } catch {}
    this.#awake--;
    mob.state = 'downed';
    mob.health = healthBefore;
    return false;
  }

  #stepActors(controller, onlyId) {
    // An event or controller may alter admission. Snapshot the bounded roster
    // so entities created by a controller do not receive a same-tick step.
    const actors = onlyId === null ? [...this.#entities.values()] :
      (Array.isArray(onlyId) ? onlyId : [onlyId]).map(id => this.#entities.get(id));
    for (const mob of actors) {
      if (!mob || this.#entities.get(mob.id) !== mob) continue;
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
  }

  // One real stock fixed physics step for a vetted selected set. Does not
  // consume the shared combat/creature accumulator or advance other actors.
  advanceSelectedFixedStep(controller, ids) {
    if (this.#disposed || typeof controller !== 'function' || !Array.isArray(ids) ||
        !ids.length || ids.length > 8 || new Set(ids).size !== ids.length ||
        ids.some(id => typeof id !== 'string')) return false;
    this.#stepActors(controller, ids);
    return true;
  }

  advance(seconds, controller, onlyId = null) {
    if (this.#disposed || !Number.isFinite(seconds) || seconds < 0) return 0;
    this.#time += Math.min(seconds, MAX_STEPS * FIXED_STEP);
    let steps = 0;
    while (steps < MAX_STEPS && this.#time + 1e-10 >= FIXED_STEP) {
      this.#time = Math.max(0, this.#time - FIXED_STEP);
      this.#stepActors(controller, onlyId);
      steps++;
    }
    return steps;
  }

  checkpoint() {
    if (this.#disposed) throw TypeError('Cannot snapshot a disposed mob engine');
    return {
      seed: this.#seed, next: this.#next, maxEntities: this.#maxEntities, maxActive: this.#maxActive,
      entities: Array.from(this.#entities.values(),checkpointRow)
    };
  }

  checkpointActor(id) {
    const mob = this.#entities.get(id);
    return mob ? checkpointRow(mob) : null;
  }

  reserveNativeActorIdentity(id) {
    const prefix='mob-'+(this.#seed>>>0).toString(36)+'-';
    const suffix=typeof id==='string'&&id.startsWith(prefix)?id.slice(prefix.length):'';
    const serial=Number.parseInt(suffix,36);
    if(this.#disposed||!limits(serial,1,Number.MAX_SAFE_INTEGER-1)||serial.toString(36)!==suffix)return false;
    this.#next=Math.max(this.#next,serial);
    return true;
  }

  recoverNativeActor(row) {
    const prefix = 'mob-' + (this.#seed >>> 0).toString(36) + '-';
    if (this.#disposed || this.#entities.size >= this.#maxEntities || typeof row?.id !== 'string' ||
        !row.id.startsWith(prefix) || Object.hasOwn(row,'encounter') || this.#entities.has(row.id)) return false;
    const next = Math.max(this.#next,Number.parseInt(row.id.slice(prefix.length),36));
    const state = {
      seed:this.#seed,next,maxEntities:this.#maxEntities,maxActive:this.#maxActive,
      entities:[this.#awake >= this.#maxActive && awake.has(row.state) ? {...row,state:'dormant'} : row],
    };
    let recovered;
    try {
      recovered = MobEngine.fromCheckpoint(this.#world,state,{resolveSpecies:this.#resolveSpecies});
    } catch { return false; }
    const mob = recovered.#entities.get(row.id);
    this.#next = next;
    this.#entities.set(row.id,mob);
    if (awake.has(mob.state)) this.#awake++;
    return true;
  }

  static fromCheckpoint(world, state, { resolveSpecies = getSpecies, encounterAuthority = null } = {}) {
    if (!state || !limits(state.seed,-2147483648,2147483647) ||
        !limits(state.next,0,Number.MAX_SAFE_INTEGER-1) || !Array.isArray(state.entities) ||
        state.entities.length > state.maxEntities) throw TypeError('Invalid mob engine checkpoint');
    const engine=new MobEngine(world,state.seed,{maxEntities:state.maxEntities,maxActive:state.maxActive,resolveSpecies,encounterAuthority});
    const identityPrefix='mob-'+(state.seed>>>0).toString(36)+'-';
    engine.#next=state.next;
    for (const row of state.entities) {
      const key=typeof row?.id==='string' && row.id.startsWith(identityPrefix)
        ? row.id.slice(identityPrefix.length) : '';
      const serial=Number.parseInt(key,36);
      if (!row || engine.#entities.has(row.id)) throw TypeError('Invalid or duplicate mob identity');
      const encounter = row.encounter === true;
      if (encounter ? !encounterIdentity(row.id) || !encounterAuthority || typeof world.revision !== 'function' :
          !limits(serial,1,state.next) || serial.toString(36)!==key || Object.hasOwn(row, 'encounter'))
        throw TypeError('Invalid or duplicate mob identity');
      const revision = encounter ? world.revision() : null;
      if (encounter && (resolveSpecies(row.species) || getSpecies(row.species) ||
          row.important !== false || row.juvenile !== false || row.homeChunk !== null || encounterAuthority.restore(row) !== true))
        throw TypeError('Invalid encounter lifecycle');
      const adult=encounter ? encounterProfile(encounterAuthority, row.id, row.species) : resolveSpecies(row.species);
      if (Object.hasOwn(row, 'scaledJuvenile') &&
          (row.scaledJuvenile !== true || row.juvenile !== true || !adult?.breeding.eligible))
        throw TypeError('Invalid juvenile body profile');
      const species=row.scaledJuvenile === true ? juvenileSpeciesProfile(adult) : adult;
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
      let nextState=row.state;
      const resident=world.volume(row.position,species.body)==='clear';
      if (awake.has(nextState) && !resident) nextState='dormant';
      const grounded=resident && world.grounded(row.position,species.body);
      if (encounter && !Object.is(world.revision(), revision)) throw TypeError('Encounter changed during recovery');
      if (awake.has(nextState) && ++engine.#awake > engine.#maxActive)
        throw TypeError('Mob checkpoint exceeds active capacity');
      engine.#entities.set(row.id,{
        ...row,species,state:nextState,origin:Object.freeze([...row.origin]),position:[...row.position],
        velocity:nextState===row.state && resident ? [...row.velocity] : [0,0,0],
        grounded,motionMode:'walk'
      });
    }
    return engine;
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
