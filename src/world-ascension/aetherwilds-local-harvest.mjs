import { ACQUISITION16, harvestCandidate16 } from '../aetherwilds/harvest-sixteen.mjs';
import { RESOURCE_FAMILIES10, resourceEligibility10 } from '../aetherwilds/content-ten.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { aetherwildsFloraRenewal } from './aetherwilds-flora-renewal.mjs';
import { WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR, WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR,
  WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR,
  usesSurveyedAetherwildsWillow }
  from '../environment-ground.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED, SURVEYED_AETHERWILDS_GATEWAY_SEED } from './aetherwilds-gateway.mjs';

const source = 'aetherwilds:natural-harvest';
const miningSource = 'aetherwilds:natural-mining';
const exact = (value, keys) => value && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const cellKey = cell => cell.join(':');
const mature = new Map(ACQUISITION16.filter(entry => /mature.*harvest/.test(entry.method))
  .map(entry => [entry.source, entry.item]));
const miningFamilies = new Map(RESOURCE_FAMILIES10.filter(family => family.method === 'mining')
  .map(family => [family.id, Object.freeze({ ...family,
    item: ACQUISITION16.find(entry => entry.source === family.material)?.item ?? family.id })]));
// Each finite deposit has an original terrain and supported mining approach.
const miningSites = new Map([
  [19, new Map([
    ['-1896:36:-1992', 'verdant-timber'],
    ['-1396:-51:-2264', 'verdant-stone'],
    ['-2220:40:-1838', 'elder-bark'],
    ['-1863:-58:-3429', 'fungal-stone'],
    ['1309:-42:524', 'mire-mineral'],
    ['-1207:-35:-1952', 'prism-mineral'],
    ['-478:-37:-2560', 'sun-stone'],
  ])],
  [GENERATED_AETHERWILDS_GATEWAY_SEED, new Map([
    ['296:23:-520', 'verdant-timber'],
    ['177:-26:-227', 'verdant-stone'],
  ])],
]);

const surveyedDreamwood = '264:24:1224';
const surveyedVerdantStone = '24:41:1058';
const surveyedRegionalMining = new Map([
  ['776:41:1513', 'elder-bark'],
  ['83:37:727', 'prism-mineral'],
  ['1249:-54:1061', 'fungal-stone'],
  ['-282:-56:31', 'mire-mineral'],
  ['-794:-55:544', 'sun-stone'],
]);

export function aetherwildsMiningFamily(seed, cell, generator) {
  const key = cellKey(cell);
  if (seed === SURVEYED_AETHERWILDS_GATEWAY_SEED) {
    const withStone = generator === WORLD_ASCENSION_AETHERWILDS_VERDANT_STONE_GENERATOR ||
      usesSurveyedAetherwildsWillow(generator);
    if ((withStone || generator === WORLD_ASCENSION_AETHERWILDS_DREAMWOOD_GENERATOR) && key === surveyedDreamwood)
      return miningFamilies.get('verdant-timber');
    if (withStone && key === surveyedVerdantStone) return miningFamilies.get('verdant-stone');
    if (generator === WORLD_ASCENSION_AETHERWILDS_PRISM_AND_MIRE_GENERATOR)
      return miningFamilies.get(surveyedRegionalMining.get(key));
  }
  return miningFamilies.get(miningSites.get(seed)?.get(key));
}

export const aetherwildsItemName = id => id.replace(/^aw:/, '').split('-')
  .map(word => word[0].toUpperCase() + word.slice(1)).join(' ');

export function observeAetherwildsHarvest(terrain, player, eye, facing, resident) {
  if (!player?.onGround || !collides(terrain.world, player.x, player.feet - .05, player.z)) return null;
  const revision = terrain.harvestRevision();
  const target = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
    terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
  if (!target || !resident(...target.cell) || terrain.harvestRevision() !== revision) return null;
  if (terrain.hasPlantedCrop(...target.cell)) return null;
  const material = terrain.material(terrain.getVisual(...target.cell));
  if (!material) return null;
  const family = aetherwildsMiningFamily(terrain.world.seed, target.cell, terrain.generator);
  const [x, y, z] = target.cell;
  const renewal = aetherwildsFloraRenewal(terrain.world.seed, target.cell, material.id, terrain.generator);
  if (renewal && !terrain.isNaturalRenewal(x, y, z, material.id)) return null;
  if (!family && !renewal &&
      (!mature.has(material.id) || !terrain.isNaturalHarvest(x, y, z, material.id))) return null;
  if (material.solid) {
    if (!family && !renewal && !terrain.isNaturalBloom(x, y, z)) return null;
    const afterCut = { get: (X, Y, Z) => X === x && Y === y && Z === z ? BLOCK.AIR : terrain.world.get(X, Y, Z) };
    if (!collides(afterCut, player.x, player.feet - .05, player.z)) return null;
  }
  if (renewal) return { cell: target.cell, plant: material.id, item: renewal.item, [renewal.observation]: true, revision };
  if (family) {
    const candidate = resourceEligibility10(family.id, { dimension: DIMENSION, biome: terrain.biomeAt(x, z),
      material: material.id, method: 'mining', resident: true, edited: false, revision,
      natural: terrain.isNaturalDeposit(x, y, z, family.material) });
    return candidate ? { cell: target.cell, material: material.id, resource: family.id, item: family.item, revision } : null;
  }
  const candidate = harvestCandidate16(material.id, { dimension: DIMENSION, material: material.id,
    natural: true, edited: false, mature: true, resident: true, revision, x, y, z });
  return candidate ? { cell: target.cell, plant: candidate.source, item: candidate.item, revision } : null;
}

export function createAetherwildsHarvestOwner(site, actorId, seed, readPlant, { generator } = {}) {
  const action = observation => observation.resource ? miningSource : source;
  const key = observation => site.id + (observation.resource ? ':resource:' : ':flora:') + cellKey(observation.cell);
  const revision = observation => (observation.resource ? 'mining:' : 'flora:') + observation.revision;
  const evidence = observation => JSON.stringify(observation);
  const renewing = observation => aetherwildsFloraRenewal(seed, observation.cell, observation.plant, generator);
  function matches(request) {
    const observation = readPlant();
    return observation && !renewing(observation) && request.source === action(observation) && request.attemptId === key(observation) &&
      request.sourceRevision === revision(observation) && request.evidence === evidence(observation) ?
      observation : null;
  }
  function validate(records) {
    const cells = new Set();
    return Array.isArray(records) && records.every(record => {
      if (!exact(record, ['cell', 'plant', 'item']) || !Array.isArray(record.cell) || record.cell.length !== 3 ||
          !record.cell.every(Number.isSafeInteger) || !mature.has(record.plant) ||
          mature.get(record.plant) !== record.item || cells.has(cellKey(record.cell))) return false;
      cells.add(cellKey(record.cell));
      return true;
    });
  }
  function counts(records) {
    return records.reduce((inventory, { item }) => {
      inventory[item] = (inventory[item] ?? 0) + 1;
      return inventory;
    }, {});
  }
  function validateMined(records) {
    const cells = new Set();
    return Array.isArray(records) && records.every(record => {
      if (!exact(record, ['cell', 'material', 'resource', 'item']) || !Array.isArray(record.cell) ||
          record.cell.length !== 3 || !record.cell.every(Number.isSafeInteger) || cells.has(cellKey(record.cell))) return false;
      const family = aetherwildsMiningFamily(seed, record.cell, generator);
      if (!family || record.resource !== family.id || record.material !== family.material || record.item !== family.item) return false;
      cells.add(cellKey(record.cell));
      return true;
    });
  }
  function plan(request, state) {
    if (state.crossing?.pending || state.crossing?.player.dimension !== DIMENSION) return null;
    const observation = matches(request);
    if (!observation) return null;
    const { cell, plant, material, item, resource } = observation;
    const field = resource ? 'minedResources' : 'harvestedFlora', previous = state[field] ?? [];
    if (previous.some(record => cellKey(record.cell) === cellKey(cell))) return null;
    const record = resource ? { cell, material, resource, item } : { cell, plant, item };
    return { claim: key(observation), state: JSON.stringify({ ...state,
      [field]: [...previous, record],
      inventory: { ...state.inventory, [item]: (state.inventory[item] ?? 0) + 1 } }),
      outcome: JSON.stringify({ ...record, quantity: 1 }) };
  }
  async function gather(owner) {
    const observation = readPlant();
    if (!observation || renewing(observation)) return { ok: false, reason: 'plant-unavailable' };
    const saved = await owner.read();
    if (!saved.ok) return saved;
    return owner.commit({ actorId, source: action(observation), sourceRevision: revision(observation),
      expectedRevision: saved.revision, attemptId: key(observation), evidence: evidence(observation) });
  }
  return Object.freeze({ handles: candidate => candidate === source || candidate === miningSource,
    matches, validate, validateMined, counts, plan, gather });
}
