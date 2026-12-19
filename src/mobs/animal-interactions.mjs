import { distanceTo, eligibleTarget } from './behavior.mjs';
import { planAnimalCommand } from '../age-of-discovery/animal-command.mjs';
import { sameSpeciesProfile } from './species.mjs';

const isAwake = mob => mob && ['idle', 'active'].includes(mob.state);
const BREEDING_COOLDOWN_MS = 18_000;
const CARE_WINDOW_MS = 120_000;
const CARE_TO_MATURE_MS = 60_000;
const GESTATION_MS = 90_000;
const livestock = mob => mob?.species.id==='cow' || mob?.species.id==='horse';

export class AnimalInteractions {
  #engine;
  #world;
  #tamed = new Map();
  #staying = new Set();
  #care = new Map();
  #gestations = new Map();
  #recentParents = new Map();
  #mounts = new Map();
  #timeMs = 0;
  #nextGrowthCheck = 0;
  #lastGrowthAttempt = null;
  #nextBirthCheck = 0;

  constructor(engine, world) {
    this.#engine = engine;
    this.#world = world;
  }

  checkpoint() {
    return [...this.#tamed.entries()].filter(([id])=>this.#engine.get(id));
  }

  breedingCheckpoint() {
    const records = [];
    for (const [id, until] of this.#recentParents) {
      const remaining = Math.min(BREEDING_COOLDOWN_MS, Math.ceil(until - this.#timeMs));
      if (remaining > 0 && this.#engine.get(id)) records.push([id, remaining]);
    }
    return records;
  }

  stayingCheckpoint() {
    return [...this.#staying].filter(id => this.#tamed.has(id) && this.#engine.get(id));
  }

  careState(id) {
    const current=this.#care.get(id);
    return {graze:Math.max(0,Math.ceil((current?.graze??0)-this.#timeMs)),
      drink:Math.max(0,Math.ceil((current?.drink??0)-this.#timeMs)),
      growth:Math.floor(current?.growth??0)};
  }

  careCheckpoint() {
    const rows=[];
    for(const id of this.#care.keys()){
      const {graze,drink,growth}=this.careState(id);
      if(this.#tamed.has(id)&&this.#engine.get(id)&&(graze||drink||growth))
        rows.push([id,graze,drink,...(growth?[growth]:[])]);
    }
    return rows;
  }

  static fromCheckpoint(engine,world,records,breedingCooldowns=[],stayingTames=[],careRecords=[],gestationRecords=[]) {
    if (!Array.isArray(records) || records.length>128) throw TypeError('Invalid tame checkpoint');
    if (!Array.isArray(breedingCooldowns) || breedingCooldowns.length>128) throw TypeError('Invalid breeding cooldown checkpoint');
    if (!Array.isArray(stayingTames) || stayingTames.length>records.length) throw TypeError('Invalid saved tame order');
    const animals=new AnimalInteractions(engine,world);
    for (const row of records) {
      if (!Array.isArray(row) || row.length!==2) throw TypeError('Invalid tame ownership');
      const [id,owner]=row;
      const mob=engine.get(id);
      if (!mob?.species.taming.eligible || (mob.juvenile && mob.scaledJuvenile !== true) || typeof owner!=='string' ||
          !owner.length || owner.length>128 || animals.#tamed.has(id)) throw TypeError('Invalid tame ownership');
      animals.#tamed.set(id,owner);
    }
    for (const row of breedingCooldowns) {
      if (!Array.isArray(row) || row.length!==2) throw TypeError('Invalid breeding cooldown');
      const [id,remaining] = row;
      const parent = engine.get(id);
      if (!parent?.species.breeding.eligible || parent.juvenile || animals.#recentParents.has(id) ||
          !Number.isSafeInteger(remaining) || remaining<1 || remaining>BREEDING_COOLDOWN_MS)
        throw TypeError('Invalid breeding cooldown');
      animals.#recentParents.set(id,remaining);
    }
    for (const id of stayingTames) {
      if (!animals.#tamed.has(id) || animals.#staying.has(id)) throw TypeError('Invalid saved tame order');
      animals.#staying.add(id);
    }
    if(!Array.isArray(careRecords)||careRecords.length>records.length)throw TypeError('Invalid saved livestock care');
    for(const row of careRecords){
      if(!Array.isArray(row)||![3,4].includes(row.length))throw TypeError('Invalid saved livestock care row');
      const [id,graze,drink,growth=0]=row;
      const mob=engine.get(id);
      if(!animals.#tamed.has(id)||!livestock(mob)||animals.#care.has(id)||!(graze||drink||growth)||
        !Number.isSafeInteger(growth)||growth<0||growth>CARE_TO_MATURE_MS||(growth>0&&!mob.scaledJuvenile)||
        ![graze,drink].every(time=>Number.isSafeInteger(time)&&time>=0&&time<=CARE_WINDOW_MS))
        throw TypeError('Invalid saved livestock care row');
      animals.#care.set(id,{graze,drink,growth});
    }
    if(!Array.isArray(gestationRecords)||gestationRecords.length>64)throw TypeError('Invalid saved gestation');
    for(const row of gestationRecords){
      if(!Array.isArray(row)||row.length!==3)throw TypeError('Invalid saved gestation row');
      const [id,mate,remaining]=row;
      const first=engine.get(id),second=engine.get(mate),owner=animals.#tamed.get(id);
      if(id===mate||!livestock(first)||!livestock(second)||first.species!==second.species||
        first.juvenile||second.juvenile||!owner||owner!==animals.#tamed.get(mate)||
        animals.#reservedParent(id)||animals.#reservedParent(mate)||
        !Number.isSafeInteger(remaining)||remaining<0||remaining>GESTATION_MS)
        throw TypeError('Invalid saved gestation row');
      animals.#gestations.set(id,{mate,remaining});
    }
    return animals;
  }

  advance(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return;
    this.#timeMs += Math.min(.2, seconds) * 1000;
    for (const id of this.#tamed.keys()) if (!this.#engine.get(id)) {
      this.#tamed.delete(id);
      this.#staying.delete(id);
      this.#care.delete(id);
    }
    for (const [id, care] of this.#care)if(!care.growth&&care.graze<=this.#timeMs&&care.drink<=this.#timeMs)this.#care.delete(id);
    for (const [id, until] of this.#recentParents) if (this.#timeMs >= until) this.#recentParents.delete(id);
    for(const [id, {mate}] of this.#gestations)
      if(!this.#tamed.has(id)||!this.#tamed.has(mate)||!this.#engine.get(id)?.health||!this.#engine.get(mate)?.health)
        this.#gestations.delete(id);
    for (const [owner, mount] of this.#mounts) if (!isAwake(this.#engine.get(mount.id))) this.#mounts.delete(owner);
  }

  gestationCheckpoint() {
    return [...this.#gestations].map(([id,row])=>[id,row.mate,Math.ceil(row.remaining)]);
  }

  #reservedParent(id) {
    return this.#gestations.has(id)||[...this.#gestations.values()].some(row=>row.mate===id);
  }

  #fitOwnedParent(mob,owner) {
    return this.isTamed(mob?.id,owner)&&this.#near(mob,owner)&&mob.health>0&&
      this.#world.residentAt(mob.position)&&!this.#world.environment(mob.position).hazard&&
      this.#world.grounded(mob.position,mob.species.body);
  }

  startGestation(id,mate,owner,persist) {
    const first=this.#engine.get(id),second=this.#engine.get(mate);
    if(id===mate||!livestock(first)||first.species!==second?.species||first.juvenile||second.juvenile||
      this.#reservedParent(id)||this.#reservedParent(mate)||this.#recentParents.has(id)||this.#recentParents.has(mate)||
      !this.#fitOwnedParent(first,owner)||!this.#fitOwnedParent(second,owner)||
      distanceTo(first.position,second.position)>2.4||typeof persist!=='function')return 'ineligible';
    if(![id,mate].every(parent=>{
      const {graze,drink}=this.careState(parent);
      return graze>0&&drink>0;
    }))return 'care-needed';
    this.#gestations.set(id,{mate,remaining:GESTATION_MS});
    try{if(persist()===true)return 'reserved';}catch{}
    this.#gestations.delete(id);
    return 'save-failed';
  }

  advanceGestation(seconds,owner,persist) {
    const elapsed=Math.min(.2,seconds)*1000;
    let ready;
    for(const [id,record] of this.#gestations){
      const first=this.#engine.get(id),second=this.#engine.get(record.mate);
      if(!this.#fitOwnedParent(first,owner)||!this.#fitOwnedParent(second,owner)||
        distanceTo(first.position,second.position)>2.4)continue;
      record.remaining=Math.max(0,record.remaining-elapsed);
      if(record.remaining===0)ready??=id;
    }
    if(ready===undefined||this.#timeMs<this.#nextBirthCheck)return null;

    // A birth can persist the entire roster. Advance every attended pair first.
    const record=this.#gestations.get(ready);
    this.#nextBirthCheck=this.#timeMs+1000;
    this.#gestations.delete(ready);
    const child=this.breed(ready,record.mate,{owner,saveBirth:persist});
    if(!child)this.#gestations.set(ready,record);
    return child;
  }

  advanceOwnedGrowth(seconds,owner,persist) {
    if(!this.#care.size||!eligibleTarget(owner))return;
    const elapsed=Math.min(.2,seconds)*1000;
    const ready=this.#timeMs>=this.#nextGrowthCheck?[]:null;
    for(const [id,care] of this.#care){
      if(care.graze<=this.#timeMs||care.drink<=this.#timeMs||!this.isTamed(id,owner))continue;
      const mob=this.#engine.get(id);
      if(!mob?.scaledJuvenile||!isAwake(mob)||!mob.grounded||mob.health<=0||
        !this.#world.residentAt(mob.position)||this.#world.environment(mob.position).hazard)continue;
      care.growth=Math.min(CARE_TO_MATURE_MS,(care.growth??0)+elapsed);
      if(care.growth===CARE_TO_MATURE_MS)ready?.push(id);
    }
    if(!ready?.length)return;

    // Keep the same retry budget while giving each ready animal a turn.
    const id=ready[(ready.indexOf(this.#lastGrowthAttempt)+1)%ready.length];
    const care=this.#care.get(id);
    this.#lastGrowthAttempt=id;
    this.#nextGrowthCheck=this.#timeMs+1000;
    care.growth=0;
    if(!this.#engine.matureJuvenile(id,owner,persist))care.growth=CARE_TO_MATURE_MS;
  }

  #near(mob, owner, allowOwnedJuvenile = false) {
    if (!isAwake(mob) || !eligibleTarget(owner) || (mob.juvenile && !(allowOwnedJuvenile && mob.scaledJuvenile === true)) ||
        distanceTo(mob.position, owner.position) > 2) return false;
    const [x, y, z] = mob.position;
    const [ox, oy, oz] = owner.position;
    return this.#world.lineOfSight([x, y + mob.species.body.height * .6, z], [ox, oy + owner.height * .5, oz]);
  }

  tame(id, owner, persist = () => true) {
    const mob = this.#engine.get(id);
    if (!mob?.species.taming.eligible || !this.#near(mob, owner) || this.#tamed.has(id) ||
        this.#world.environment(mob.position).hazard) return false;
    this.#tamed.set(id, owner.id);
    try { if (persist() === true) return true; } catch {}
    this.#tamed.delete(id);
    return false;
  }

  isTamed(id, owner) {
    return Boolean(owner?.id && this.#tamed.get(id) === owner.id);
  }

  isStaying(id) {
    return this.#staying.has(id);
  }

  releaseReady(id, owner) {
    const mob = this.#engine.get(id);
    return !this.#reservedParent(id) && this.isTamed(id, owner) && this.#near(mob, owner) && !this.#world.environment(mob.position).hazard &&
      this.#world.grounded(mob.position, mob.species.body) && ![...this.#mounts.values()].some(mount => mount.id === id);
  }

  care(id,owner,command,scope,readSource,persist) {
    const mob=this.#engine.get(id);
    const current=()=>scope?.actorId===owner?.id&&this.isTamed(id,owner)&&
      this.#near(this.#engine.get(id),owner,true)&&!this.#world.environment(mob.position).hazard;
    if(!['graze','drink'].includes(command)||!livestock(mob)||!current()||
      typeof readSource!=='function'||typeof persist!=='function')return 'ineligible';
    if(this.careState(id)[command]>0)return 'satisfied';
    const revision=this.#world.revision();
    const careSource=readSource(mob,command);
    const request={scope,animalId:id,command,attemptId:id+':'+command,expectedSourceRevision:String(revision)};
    const frame={scope,animalId:id,speciesId:mob.species.id,ownerId:this.#tamed.get(id),sourceRevision:String(revision),
      mode:'survival',active:true,resident:this.#world.residentAt(mob.position),alive:mob.health>0,inReach:true,careSource};
    const approved=planAnimalCommand(request,frame,()=>current()&&this.#world.revision()===revision&&
      readSource(this.#engine.get(id),command)===careSource);
    if(!approved.ok)return 'no-source';
    const before=this.#care.get(id);
    this.#care.set(id,{graze:0,drink:0,...before,[command]:this.#timeMs+CARE_WINDOW_MS});
    try{if(persist()===true)return 'saved';}catch{}
    if(before)this.#care.set(id,before);
    else this.#care.delete(id);
    return 'save-failed';
  }

  command(id, owner, command, scope, { confirmed = false, persistRelease, persistOrder = () => true } = {}) {
    if (scope?.actorId !== owner?.id || !this.isTamed(id, owner)) return false;
    const mob = this.#engine.get(id);
    const guideJuvenile = command === 'follow' || command === 'stay';
    if (!this.#near(mob, owner, guideJuvenile) || this.#world.environment(mob.position).hazard) return false;
    const revision = this.#world.revision();
    const sourceRevision = String(revision);
    const request = { scope, animalId: id, command, confirmed, attemptId: id + ':' + command, expectedSourceRevision: sourceRevision };
    const frame = { scope, animalId: id, speciesId: mob.species.id, ownerId: this.#tamed.get(id), sourceRevision,
      mode: 'survival', active: true, resident: this.#world.residentAt(mob.position), alive: mob.health > 0, inReach: true,
      safeStay: command === 'stay' && this.#world.grounded(mob.position, mob.species.body), followAllowed: true,
      safeRelease: command === 'release' && this.releaseReady(id, owner), ownerReleaseAllowed: typeof persistRelease === 'function' };
    const reviewed = planAnimalCommand(request, frame, () => this.#world.revision() === revision &&
      this.isTamed(id, owner) && this.#near(this.#engine.get(id), owner, guideJuvenile) &&
      (command !== 'release' || this.releaseReady(id, owner)));
    if (!reviewed.ok) return false;
    if (reviewed.plan.ownerMutation === 'release') {
      const previousOwners = this.#tamed, previousOrders = this.#staying, previousCare = this.#care;
      this.#tamed = new Map(previousOwners);
      this.#staying = new Set(previousOrders);
      this.#care = new Map(previousCare);
      this.#tamed.delete(id);
      this.#staying.delete(id);
      this.#care.delete(id);
      try { if (persistRelease() === true) return true; }
      catch { /* Restore the previous live ownership if saving fails. */ }
      this.#tamed = previousOwners;
      this.#staying = previousOrders;
      this.#care = previousCare;
      return false;
    }
    const previous = this.#staying;
    this.#staying = new Set(previous);
    if (reviewed.plan.command === 'stay') this.#staying.add(id);
    else this.#staying.delete(id);
    try { if (persistOrder() === true) return true; } catch {}
    this.#staying = previous;
    return false;
  }

  mount(id, owner) {
    const mob = this.#engine.get(id);
    if (!mob?.species.riding.eligible || !this.isTamed(id, owner) || !this.#near(mob, owner) ||
        this.#mounts.has(owner.id) || [...this.#mounts.values()].some(mount => mount.id === id)) return false;
    const [x, y, z] = mob.position;
    if (this.#world.volume([x, y + mob.species.body.height, z], { radius: .24, height: owner.height }) !== 'clear')
      return false;
    this.#mounts.set(owner.id, { id, height: owner.height, direction: [0, 0], pace: 1 });
    return true;
  }

  steer(owner, direction, run = false) {
    const mount = this.#mounts.get(owner?.id);
    if (!mount || !Array.isArray(direction) || direction.length !== 2 || !direction.every(Number.isFinite)) return false;
    mount.direction = [...direction];
    mount.pace = run ? 1.55 : 1;
    return true;
  }

  dismount(owner) {
    return this.#mounts.delete(owner?.id);
  }

  riderPosition(owner) {
    const mount = this.#mounts.get(owner?.id);
    const mob = mount && this.#engine.get(mount.id);
    if (!isAwake(mob)) return null;
    const [x, y, z] = mob.position;
    return [x, y + mob.species.body.height, z];
  }

  directive(mob) {
    for (const mount of this.#mounts.values()) {
      if (mount.id === mob.id) return {
        state: mount.pace > 1 ? 'mounted-run' : 'mounted-walk',
        heading: { direction: mount.direction, pace: mount.pace, riderHeight: mount.height }
      };
    }
    return null;
  }

  breed(firstId, secondId, { owner = null, saveBirth = null } = {}) {
    const first = this.#engine.get(firstId);
    const second = this.#engine.get(secondId);
    if (firstId === secondId || this.#reservedParent(firstId) || this.#reservedParent(secondId) || !isAwake(first) || !isAwake(second) || first.species !== second.species ||
        first.juvenile || second.juvenile || !first.species.breeding.eligible ||
        this.#recentParents.has(firstId) || this.#recentParents.has(secondId) ||
        distanceTo(first.position, second.position) > 2.4) return null;
    if (owner && [first, second].some(parent =>
      !this.isTamed(parent.id, owner) || !this.#near(parent, owner) ||
      !this.#world.residentAt(parent.position) || this.#world.environment(parent.position).hazard)) return null;
    const { species } = first;
    const nearby = this.#engine.all().filter(mob =>
      sameSpeciesProfile(mob.species, species) && distanceTo(first.position, mob.position) <= 12);
    if (nearby.length >= Math.max(3, species.population.localLimit)) return null;
    const [x, y, z] = first.position;
    for (const [dx, dz] of [[0, 1.4], [0, -1.4], [-1.4, 0], [1.4, 0]]) {
      const point = [x + dx, y, z + dz];
      const { biome, light, hazard } = this.#world.environment(point);
      const { biomes, light: bounds, depth } = species.habitat;
      if (hazard || !biomes.includes(biome) || light === null ||
          light < bounds[0] || light > bounds[1] || y < depth[0] || y > depth[1] ||
          (!this.#world.grounded(point,species.body) &&
            !(species.movement.capabilities.includes('swim') && this.#world.volume(point,species.body)==='clear' &&
              this.#world.medium?.([point[0],point[1]+Math.min(.18,species.body.height*.3),point[2]])==='water')) ||
          nearby.some(mob => distanceTo(point, mob.position) < species.body.radius * 2)) continue;
      const child = this.#engine.spawn(species.id, point, { juvenile: true, scaledJuvenile: owner !== null });
      if (!child) return null;
      if (owner) {
        this.#tamed.set(child, owner.id);
        this.#staying.add(child);
      }
      for (const id of [firstId, secondId]) this.#recentParents.set(id, this.#timeMs + BREEDING_COOLDOWN_MS);
      if (saveBirth) {
        try { if (saveBirth() === true) return child; }
        catch { /* Restore the live animals if the roster write fails. */ }
        this.#recentParents.delete(firstId);
        this.#recentParents.delete(secondId);
        this.#tamed.delete(child);
        this.#staying.delete(child);
        this.#engine.transition(child, 'removed');
        return null;
      }
      return child;
    }
    return null;
  }
}
