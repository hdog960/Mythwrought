import { getSpecies } from '../mobs/species.mjs';
import { FIXED_STEP } from '../mobs/engine.mjs';
import { hostileTactics } from '../mobs/hostile-tactics.mjs';
import { distanceTo, eligibleTarget } from '../mobs/behavior.mjs';
import { validPoint } from '../mobs/world-query.mjs';

const eye = (point, height) => [point[0], point[1] + height * .72, point[2]];
const methods = Object.freeze({ door: 'open', switch: 'activate' });
const active = mob => mob && (mob.state === 'active' || mob.state === 'idle');

export class DemoTarget {
  #position;
  #health;
  #maximum;

  constructor(position, { id = 'preview-target', health = 100, height = 1.7 } = {}) {
    if (!eligibleTarget({ id, position, height }) || !Number.isFinite(health) || health <= 0 || health > 1000)
      throw new TypeError('Invalid combat target');
    Object.defineProperties(this, { id: { value: id }, height: { value: height } });
    this.#position = [...position];
    this.#health = this.#maximum = health;
  }

  get health() { return this.#health; }
  get alive() { return this.#health > 0; }
  get position() { return [...this.#position]; }

  place(point) {
    if (!validPoint(point)) return false;
    this.#position = [...point];
    return true;
  }

  reset() { this.#health = this.#maximum; }

  damage(damage) {
    if (!this.alive || !Number.isFinite(damage) || damage <= 0) return false;
    this.#health = Math.max(0, this.#health - damage);
    return true;
  }
}

export class ObjectAccess {
  #world;
  #authorize;

  constructor(world, authorize) {
    if (typeof authorize !== 'function') throw new TypeError('Object requests require host authority');
    this.#world = world;
    this.#authorize = authorize;
  }

  request(mob, id) {
    if (!active(mob) || typeof id !== 'string' || id.length > 64) return false;
    const { objects } = this.#world.environment(mob.position);
    const object = objects.find(candidate => candidate?.id === id);
    if (!object || !Object.hasOwn(methods, object.kind) || !mob.species.interactions.includes(object.kind) ||
        !validPoint(object.position) || !this.#world.residentAt(object.position) ||
        distanceTo(mob.position, object.position) > 1.65) return false;
    // The host must validate the exact ID, state, and authorization. A
    // request contains no user-controlled voxel coordinates or block IDs.
    return this.#authorize(id, methods[object.kind], mob.id) === true;
  }
}

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const exact=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const clock=x=>Number.isFinite(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER;
const deny=()=>{throw TypeError('Invalid private continuity checkpoint');};
const scope=(world)=>{const r=world.revision?.();if(!Number.isSafeInteger(r)||r<0)deny();return r;};
function canonical(v){const raw=JSON.stringify(v);if(typeof raw!=='string'||raw.length>131072)deny();return raw;}
function authenticate(world,state,verify){const raw=canonical(state);if(typeof verify!=='function'||verify(raw)!==true||canonical(state)!==raw||scope(world)!==state.worldRevision)deny();return raw;}
function targetFacts(t){
 if(typeof t?.id!=='string'||!t.id.length||t.id.length>128||!validPoint(t.position)||!Number.isFinite(t.height)||t.height<=0||t.height>4||
   typeof t.alive!=='boolean'||!Number.isFinite(t.health)||t.health<0||t.health>1000||t.alive!==(t.health>0))deny();
 return {id:t.id,position:[...t.position],height:t.height,alive:t.alive,health:t.health};
}
export class MobCombat {
  #world;
  #engine;
  #behavior;
  #access;
  #attempts = new Map();
  #events = [];
  #projectiles = [];
  #maxProjectiles;
  #sequence = 0;
  #time = 0;
  #pendingDamage = null;
  #settledDamage = null;
  #target = null;

  constructor(engine, world, behavior, access = null, { maxProjectiles = 32 } = {}) {
    if (!Number.isInteger(maxProjectiles) || maxProjectiles < 1 || maxProjectiles > 32)
      throw new TypeError('Invalid projectile capacity');
    this.#maxProjectiles = maxProjectiles;
    this.#engine = engine;
    this.#world = world;
    this.#behavior = behavior;
    this.#access = access;
  }

  get events() { return [...this.#events]; }

  get projectiles() {
    return this.#projectiles.map(({id,position,velocity,visual})=>({id,position:[...position],velocity:[...velocity],visual}));
  }

  clearProjectiles() {
    this.#projectiles.length = 0;
    if(this.#pendingDamage)this.#pendingDamage.cancelled=true;
    this.#settledDamage = null;
    this.#target = null;
  }

  // Only the explicit trusted host settlement port may return an async receipt.
  // Legacy target.damage remains synchronous and must affirm primitive true.
  #applyTargetDamage(target, event) {
    if (typeof target.settleDamage !== 'function') {
      if (target.damage(event.amount) !== true) return false;
      this.#events.push(event);
      return true;
    }
    if (this.#pendingDamage || this.#settledDamage) return false;
    const token = { target, event };
    this.#pendingDamage = token;
    Promise.resolve().then(() => {
      if (this.#pendingDamage !== token || token.cancelled || this.#target !== target) return null;
      return target.settleDamage(event);
    }).then(ack => {
      if (this.#pendingDamage !== token) return;
      this.#pendingDamage = null;
      if (!token.cancelled && this.#target === target && ack?.status === 'committed' && ack.playEffect === true &&
          ack.outcome?.kind === 'damage' && Number.isSafeInteger(ack.receiptRevision) &&
          ack.receiptRevision > 0 && ack.outcome.healthBefore > ack.outcome.healthAfter &&
          ack.outcome.healthBefore - ack.outcome.healthAfter <= event.amount)
        this.#settledDamage = token;
    }).catch(() => {
      if (this.#pendingDamage === token) this.#pendingDamage = null;
    });
    return false; // pending is never a successful strike
  }

  #launch(mob,target) {
    if (this.#projectiles.length >= this.#maxProjectiles || !eligibleTarget(target) ||
        distanceTo(mob.position,target.position)>mob.species.combat.reach) return false;
    const position = eye(mob.position,mob.species.body.height);
    const aim = eye(target.position,target.height);
    if (!this.#world.lineOfSight(position,aim)) return false;
    const distance=distanceTo(position,aim);
    if (distance<.1) return false;
    const velocity=aim.map((value,axis)=>(value-position[axis])*8/distance);
    this.#projectiles.push({
      id:'bolt-'+(++this.#sequence),position,velocity,
      remaining:Math.min(1,(distance+.7)/8),targetId:target.id,
      source:mob.id,damage:mob.species.combat.damage,visual:hostileTactics[mob.species.id]?.projectile ?? 'projectile',sourceSpecies:mob.species.id
    });
    this.#events.push(Object.freeze({type:'projectile',source:mob.id,target:target.id}));
    return true;
  }

  #advanceProjectiles(target,seconds) {
    for (let index=this.#projectiles.length-1;index>=0;index--) {
      const bolt=this.#projectiles[index];
      const next=bolt.position.map((value,axis)=>value+bolt.velocity[axis]*seconds);
      if (!this.#world.residentAt(next) || !this.#world.lineOfSight(bolt.position,next) ||
          !eligibleTarget(target) || (typeof target.damage!=='function' && typeof target.settleDamage!=='function') || target.id!==bolt.targetId) {
        this.#projectiles.splice(index,1);
        continue;
      }
      const center=eye(target.position,target.height);
      const displacement=next.map((value,axis)=>value-bolt.position[axis]);
      const projection=displacement.reduce((sum,value,axis)=>sum+value*(center[axis]-bolt.position[axis]),0) /
        (8*seconds)**2;
      const closest=bolt.position.map((value,axis)=>value+displacement[axis]*Math.max(0,Math.min(1,projection)));
      if (distanceTo(closest,center)<.29 && this.#world.lineOfSight(closest,center)) {
        this.#applyTargetDamage(target,Object.freeze({type:'damage',source:bolt.source,target:bolt.targetId,amount:bolt.damage}));
        this.#projectiles.splice(index,1);
        continue;
      }
      bolt.position=next;
      bolt.remaining-=seconds;
      if (bolt.remaining<=0) this.#projectiles.splice(index,1);
    }
  }

  #strike(mob, target, applyDamage) {
    if (!active(mob) || !eligibleTarget(target) || target.id === mob.id ||
        distanceTo(mob.position, target.position) > mob.species.combat.reach ||
        !this.#world.lineOfSight(eye(mob.position, mob.species.body.height), eye(target.position, target.height)))
      return false;
    const { damage } = mob.species.combat;
    if (damage <= 0) return false;
    if (applyDamage === null) return this.#applyTargetDamage(target,Object.freeze({type:'damage',source:mob.id,target:target.id,amount:damage}));
    if (applyDamage(damage) !== true) return false;
    this.#events.push(Object.freeze({ type: 'damage', source: mob.id, target: target.id, amount: damage }));
    return true;
  }

  defend(companion, targetId) {
    const target = this.#engine.get(targetId);
    if (!companion?.important || !companion.species.behavior.defensive ||
        !active(target) || target.species.classification !== 'hostile') return false;
    return this.#strike(companion, { id: target.id, position: target.position, height: target.species.body.height },
      amount => this.#engine.damage(target.id, amount));
  }

  #tryObject(mob, seen) {
    if (!this.#access || this.#time < (this.#attempts.get(mob.id) ?? 0) ||
        !mob.species.interactions.length) return;
    this.#attempts.set(mob.id, this.#time + .55);
    for (const object of seen.objects) {
      if (this.#access.request(mob, object?.id)) {
        this.#events.push(Object.freeze({ type: 'object', source: mob.id, object: object.id }));
        break;
      }
    }
  }

  advance(seconds, target = null, context = {}) {
    this.#events = [];
    if (this.#target !== target) { if(this.#pendingDamage)this.#pendingDamage.cancelled=true; this.#projectiles.length=0; this.#target=target; this.#settledDamage=null; }
    if (this.#settledDamage) {
      if (this.#settledDamage.target===target) this.#events.push(this.#settledDamage.event);
      this.#settledDamage=null;
    }
    if (Number.isFinite(seconds) && seconds >= 0) this.#time += Math.min(seconds, 4 / 30);
    for (const id of this.#attempts.keys()) if (!this.#engine.get(id)) this.#attempts.delete(id);
    const steps = this.#behavior.advance(seconds, {
      ...context, target,
      onAttack: (mob, candidate) => {
        if (candidate !== target || (typeof target.damage !== 'function' && typeof target.settleDamage !== 'function')) return;
        if (hostileTactics[mob.species.id]?.attack === 'ranged') this.#launch(mob,target);
        else this.#strike(mob,target,null);
      },
      onBlocked: (mob, seen) => this.#tryObject(mob, seen)
    });
    for (let tick=0;tick<steps;tick++) this.#advanceProjectiles(target,FIXED_STEP);
    return steps;
  }
  // An unresolved asynchronous settlement is not serializable authority.
  // Require receipt reconciliation before snapshotting, never replay it.
  // Bind a predecessor-format projectile to its still-live actual source
  // before a terminal transaction removes that source. New bolts are
  // bound at launch. Never reconstruct a missing historical source.
  sealProjectileSource(id){
    const source=this.#engine.get(id);
    if(!source)return false;
    for(const p of this.#projectiles.filter(x=>x.source===id)){
      if(p.sourceSpecies!==undefined&&p.sourceSpecies!==source.species.id)return false;
      p.sourceSpecies=source.species.id;
    }
    return true;
  }
  privateCheckpoint(){
    if(this.#pendingDamage||this.#settledDamage||this.#access!==null)deny();
    const target=this.#target===null?null:targetFacts(this.#target);
    const s={version:1,worldRevision:scope(this.#world),engine:this.#engine.checkpoint(),time:this.#time,
      sequence:this.#sequence,maxProjectiles:this.#maxProjectiles,target,attempts:[...this.#attempts],events:this.#events,projectiles:this.#projectiles};
    return JSON.parse(canonical(s));
  }
  static fromPrivateCheckpoint(engine,world,behavior,state,verify,target=null){
    if(!exact(state,['version','worldRevision','engine','time','sequence','maxProjectiles','target','attempts','events','projectiles'])||
      state.version!==1||state.worldRevision!==scope(world)||!same(engine.checkpoint(),state.engine)||!clock(state.time)||
      !Number.isSafeInteger(state.sequence)||state.sequence<0||!Array.isArray(state.attempts)||state.attempts.length!==0||
      !Array.isArray(state.events)||state.events.length>256||!Array.isArray(state.projectiles)||
      !Number.isInteger(state.maxProjectiles)||state.maxProjectiles<1||state.maxProjectiles>32||state.projectiles.length>state.maxProjectiles||
      !same(state.target,target===null?null:targetFacts(target)))deny();
    const raw=authenticate(world,state,verify),s=JSON.parse(raw),c=new MobCombat(engine,world,behavior,null,{maxProjectiles:s.maxProjectiles});
    c.#time=s.time;c.#sequence=s.sequence;c.#target=target;
    const ids=new Set();
    for(const p of s.projectiles){
      const source=engine.get(p?.source),species=source?.species??getSpecies(p?.sourceSpecies);
      const base=state.engine,prefix='mob-'+(base.seed>>>0).toString(36)+'-',index=typeof p?.source==='string'&&p.source.startsWith(prefix)?parseInt(p.source.slice(prefix.length),36):NaN;
      const validSource=Number.isSafeInteger(index)&&index>=1&&index<=base.next&&prefix+index.toString(36)===p.source;
      const serial=typeof p?.id==='string'?Number(p.id.slice(5)):NaN;
      if(!exact(p,['id','position','velocity','remaining','targetId','source','damage','visual',...(p.sourceSpecies===undefined?[]:['sourceSpecies'])])||!Number.isSafeInteger(serial)||
        serial<1||serial>s.sequence||p.id!=='bolt-'+serial||ids.has(p.id)||!validPoint(p.position)||!validPoint(p.velocity)||
        Math.abs(Math.hypot(...p.velocity)-8)>1e-6||!Number.isFinite(p.remaining)||p.remaining<=0||p.remaining>1||
        !target||p.targetId!==target.id||!validSource||!species||(!source&&p.sourceSpecies===undefined)||(p.sourceSpecies!==undefined&&p.sourceSpecies!==species.id)||hostileTactics[species.id]?.attack!=='ranged'||
        p.damage!==species.combat.damage||p.visual!==(hostileTactics[species.id]?.projectile??'projectile')||
        world.residentAt(p.position)!==true)deny();
      ids.add(p.id);c.#projectiles.push(p);
    }
    for(const e of s.events){
      if(!e||typeof e.source!=='string'||e.source.length>128)deny();
      if(e.type==='projectile'){if(!exact(e,['type','source','target'])||typeof e.target!=='string'||e.target.length>128)deny();}
      else if(e.type==='damage'){if(!exact(e,['type','source','target','amount'])||typeof e.target!=='string'||e.target.length>128||!Number.isFinite(e.amount)||e.amount<=0||e.amount>500)deny();}
      else deny();
      c.#events.push(Object.freeze(e));
    }
    if(canonical(c.privateCheckpoint())!==raw||canonical(state)!==raw||scope(world)!==s.worldRevision)deny();
    return c;
  }

}
