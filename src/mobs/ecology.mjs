import { CHUNK_SIZE } from '../voxel.mjs';
import { sectionForY } from '../depth.mjs';
import { getSpecies, speciesRegistry } from './species.mjs';
import { validPoint } from './world-query.mjs';
import {completeBeastCandidateCatalog} from './age-of-beasts/complete-catalog.mjs';
import { supportedPosition } from './movement.mjs';
import { distanceTo } from './behavior.mjs';
import { caveSpawnColumn, caveSupportedFallback } from './cave-spawn-column.mjs';

const MAX_REGIONS = 64;
const INTERVAL = .5;
const GRACE = 6;
const REPLENISH = 12;
const MAX_TESTS = 6;
const ACTIVE_RADIUS = 18;
const MIN_SPAWN_DISTANCE = 5;
const MAX_SPAWN_DISTANCE = 26;
const implementedIds=speciesRegistry.filter(species=>species.implementation==='preview').map(species=>species.id);

function hash(seed, cx, cz, section, sequence) {
  let number = seed ^ Math.imul(cx, 0x9e3779b9) ^ Math.imul(cz, 0x85ebca6b) ^
    Math.imul(section, 0xc2b2ae35) ^ Math.imul(sequence, 0x27d4eb2d);
  number = Math.imul(number ^ (number >>> 16), 0x7feb352d);
  number = Math.imul(number ^ (number >>> 15), 0x846ca68b);
  return (number ^ (number >>> 16)) >>> 0;
}

function validRegion(region) {
  return [region?.cx, region?.cz, region?.section].every(Number.isSafeInteger) &&
    Math.abs(region.cx) < 2 ** 22 && Math.abs(region.cz) < 2 ** 22 &&
    Number.isFinite(region.feet) && sectionForY(Math.floor(region.feet)) === region.section;
}

export function spawnEligible(world, species, point, observer) {
  if (!validPoint(point) || !validPoint(observer) || species?.implementation !== 'preview' ||
      !species.lifecycle.replenishes) return false;
  // Original source coordinates and the authoritative world version must
  // remain the same across habitat and physically supported spawn reads.
  // Admission never writes the world, engine or private ecology clock.
  const originalPoint = Object.freeze([...point]);
  const originalObserver = Object.freeze([...observer]);
  const hasRevision = typeof world.revision === 'function';
  const version = hasRevision ? world.revision() : null;
  const range = distanceTo(point, observer);
  if (range < MIN_SPAWN_DISTANCE || range > MAX_SPAWN_DISTANCE) return false;
  const { biome, light, hazard } = world.environment(point);
  const { biomes, depth, light: bounds } = species.habitat;
  const eligible = !hazard && biomes.includes(biome) && Number.isFinite(light) &&
    light >= bounds[0] && light <= bounds[1] && point[1] >= depth[0] &&
    point[1] <= depth[1] && (world.grounded(point, species.body) ||
      (species.movement.capabilities.includes('swim') && world.volume(point,species.body) === 'clear' &&
        world.medium?.([point[0],point[1] + Math.min(.18,species.body.height*.3),point[2]]) === 'water'));
  if (!eligible || originalPoint.some((value,i)=>!Object.is(value,point[i])) ||
      originalObserver.some((value,i)=>!Object.is(value,observer[i]))) return false;
  if (typeof world.residentAt === 'function' && world.residentAt(originalPoint)!==true)
    return false;
  if (hasRevision && !Object.is(world.revision(),version)) return false;
  return !originalPoint.some((value,i)=>!Object.is(value,point[i])) &&
    !originalObserver.some((value,i)=>!Object.is(value,observer[i]));
}

export class PopulationManager {
  #engine;
  #world;
  #species;
  #seed;
  #isProtected;
  #spawnOnFirstVisit;
  #candidateSpawn = null;
  #cursor = 0;
  #regions = new Map();
  #away = new Map();
  #time = 0;
  #next = INTERVAL;

  constructor(engine, world, { seed = 179, species = implementedIds,
    isProtected = () => false, spawnOnFirstVisit = false, candidateCatalog = null, candidateSpawn = null } = {}) {
    const expansion = candidateCatalog !== null;
    if(expansion && (candidateCatalog!==completeBeastCandidateCatalog().index || candidateCatalog.size!==100 || !Array.isArray(candidateCatalog.records) || candidateCatalog.records.length!==100 || typeof candidateCatalog.get!=='function' || speciesRegistry.some(s=>candidateCatalog.get(s.id)!==s) || typeof candidateSpawn!=='function'))throw new TypeError('Invalid isolated ecology catalog');
    if(!expansion && candidateSpawn!==null)throw new TypeError('Candidate spawn requires catalog');
    this.#candidateSpawn=candidateSpawn;
    if (typeof isProtected !== 'function' ||
        typeof spawnOnFirstVisit !== 'boolean' ||
        !Number.isSafeInteger(seed) || !Array.isArray(species) ||
        !species.length || species.length > (expansion?100:40) || new Set(species).size !== species.length)
      throw new TypeError('Invalid ecology options');
    this.#engine = engine;
    this.#world = world;
    this.#seed = seed;
    // A tamed horse must be as persistent across chunk unload as a bonded
    // companion, but its schema-1 engine identity must NOT be forged into
    // a bonding-only important identity (checkpoint validation rejects that).
    // The gameplay host supplies the original AnimalInteractions ownership.
    this.#isProtected = isProtected;
    this.#spawnOnFirstVisit = spawnOnFirstVisit;
    this.#species = species.map(id => {
      const entry = expansion?candidateCatalog.get(id):getSpecies(id);
      if (entry?.implementation !== 'preview') throw new TypeError('Ecology requires an implemented species');
      return entry;
    });
  }

  #reconcile(observer, entities) {
    const live = new Set();
    for (const mob of entities) {
      live.add(mob.id);
      if(mob.encounter===true){this.#away.delete(mob.id);continue;}
      const nearby = distanceTo(observer, mob.position) <= ACTIVE_RADIUS;
      const resident = this.#world.residentAt(mob.position);
      if (nearby && resident) {
        this.#away.delete(mob.id);
        if (mob.state === 'dormant') this.#engine.transition(mob.id, 'idle');
        continue;
      }
      if (mob.state === 'active' || mob.state === 'idle') this.#engine.transition(mob.id, 'dormant');
      if (mob.important || this.#isProtected(mob)) {
        this.#away.delete(mob.id);
        continue;
      }
      if (!this.#away.has(mob.id)) this.#away.set(mob.id, this.#time);
      if (this.#time - this.#away.get(mob.id) >= GRACE) {
        this.#engine.transition(mob.id, 'removed');
        this.#away.delete(mob.id);
      }
    }
    for (const id of this.#away.keys()) if (!live.has(id)) this.#away.delete(id);
  }

  advance(seconds, observer, regions) {
    if (!Number.isFinite(seconds) || seconds < 0 || !validPoint(observer) || !Array.isArray(regions))
      return { evaluated: 0, spawned: null };
    this.#time += Math.min(1, seconds);
    if (this.#time < this.#next) return { evaluated: 0, spawned: null };
    this.#next = this.#time + INTERVAL;
    let entities = this.#engine.all();
    // In isolated expansion mode free distant slots before waking nearest
    // dormant creatures; default production ordering remains unchanged.
    if(this.#candidateSpawn){
      // Snapshot residency/distance once per actor, not per sort comparison.
      entities=entities.map(m=>{const distance=distanceTo(observer,m.position);return {m,distance,away:distance>ACTIVE_RADIUS||this.#world.residentAt(m.position)!==true};})
        .sort((a,b)=>Number(b.away)-Number(a.away)||a.distance-b.distance||a.m.id.localeCompare(b.m.id)).map(row=>row.m);
    }
    this.#reconcile(observer, entities);
    if(this.#candidateSpawn)entities=this.#engine.all();
    if (!regions.length) return { evaluated: 0, spawned: null };

    const region = regions[this.#cursor++ % Math.min(regions.length, MAX_REGIONS)];
    if (!validRegion(region)) return { evaluated: 0, spawned: null };
    const { cx, cz, section, feet } = region;
    const name = [cx, cz, section].join(',');
    let record = this.#regions.get(name);
    if (!record) {
      if (this.#regions.size >= MAX_REGIONS) {
        const stale = [...this.#regions].find(([, entry]) => entry.next <= this.#time - REPLENISH);
        if (!stale) return { evaluated: 0, spawned: null };
        this.#regions.delete(stale[0]);
      }
      // A complete new-world profile can survey freshly resident terrain
      // immediately. The original poll, range and per-tick ceiling remain.
      record = { serial: 0, next: this.#time+(this.#spawnOnFirstVisit?0:INTERVAL), high: new Map() };
      this.#regions.set(name, record);
    }
    const local = entities.filter(mob => mob.homeChunk === name);
    const mixedCounts=this.#candidateSpawn?new Map():null;
    if(mixedCounts)for(const mob of local)if(!mob.encounter&&!mob.important&&!this.#isProtected(mob))mixedCounts.set(mob.species.id,(mixedCounts.get(mob.species.id)??0)+1);
    for (const entry of this.#species) {
      const count = mixedCounts?(mixedCounts.get(entry.id)??0):local.filter(mob => mob.species === entry &&
        !mob.important && !this.#isProtected(mob)).length;
      if (count < (record.high.get(entry.id) ?? 0))
        record.next = Math.max(record.next, this.#time + REPLENISH);
      record.high.set(entry.id, count);
    }
    if (this.#time < record.next) return { evaluated: 0, spawned: null };

    // Candidate mode selects from the observed regional biome. Default pool
    // and deterministic original production selection remain byte-equivalent.
    const pools=this.#candidateSpawn?new Map():null;
    for (let evaluated = 1; evaluated <= MAX_TESTS; evaluated++) {
      const random = hash(this.#seed, cx, cz, section, ++record.serial);
      // Deep sections use a full-column permutation rather than repeat the
      // same species-coupled X residues. Surface selection stays identical.
      const column = section < 0 ? caveSpawnColumn(this.#seed,cx,cz,section,record.serial) :
        [random & 15,(random >>> 4) & 15];
      const x = cx * CHUNK_SIZE + column[0] + .5;
      const z = cz * CHUNK_SIZE + column[1] + .5;
      // Select the actual sampled column biome, not an unrelated chunk center.
      let pool=this.#species;
      if(pools){
        const biome=this.#world.environment([x,feet,z])?.biome;
        if(!pools.has(biome))pools.set(biome,this.#species.filter(s=>s.habitat.biomes.includes(biome)));
        pool=pools.get(biome);
      }
      if(!pool.length)continue;
      const species=pool[random%pool.length],count=record.high.get(species.id);
      if(count>=species.population.localLimit||(random>>>16)/65536>species.population.rarity)continue;
      // Expansion point ownership belongs to the source-backed habitat adapter.
      if(this.#candidateSpawn&&!getSpecies(species.id)){
        const spawned=this.#candidateSpawn({id:species.id,x,z,feet,section,serial:record.serial,rarityRoll:(random>>>16)/65536,observer,homeChunk:name,entities});
        if(!spawned)continue;
        record.high.set(species.id,count+1);record.next=this.#time+1.5;return {evaluated,spawned};
      }
      const point = supportedPosition(this.#world, x, z, feet + 1, feet - 1.5, species.body) ??
        (section < 0 ? caveSupportedFallback(this.#world,x,z,feet,species.body,section,sectionForY) : null);
      if (!point || sectionForY(Math.floor(point[1])) !== section ||
          !spawnEligible(this.#world, species, point, observer) ||
          entities.some(mob => distanceTo(mob.position, point) < 1.2)) continue;
      const spawned = this.#engine.spawn(species.id, point, {
        homeChunk: name, dormant: distanceTo(observer, point) > ACTIVE_RADIUS
      });
      if (!spawned) return { evaluated, spawned: null };
      record.high.set(species.id, count + 1);
      record.next = this.#time + 1.5;
      return { evaluated, spawned };
    }
    return { evaluated: MAX_TESTS, spawned: null };
  }
}
