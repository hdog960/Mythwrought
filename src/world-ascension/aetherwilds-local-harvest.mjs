import { ACQUISITION16, harvestCandidate16 } from '../aetherwilds/harvest-sixteen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { BLOCK, collides } from '../voxel.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';

const source = 'aetherwilds:natural-harvest';
const exact = (value, keys) => value && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const cellKey = cell => cell.join(':');
const mature = new Map(ACQUISITION16.filter(entry => /mature.*harvest/.test(entry.method))
  .map(entry => [entry.source, entry.item]));

export const aetherwildsItemName = id => id.replace(/^aw:/, '').split('-')
  .map(word => word[0].toUpperCase() + word.slice(1)).join(' ');

export function observeAetherwildsHarvest(terrain, player, eye, facing, resident) {
  if (!player?.onGround || !collides(terrain.world, player.x, player.feet - .05, player.z)) return null;
  const revision = terrain.harvestRevision();
  const target = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
    terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
  if (!target || !resident(...target.cell) || terrain.harvestRevision() !== revision) return null;
  const material = terrain.material(terrain.getVisual(...target.cell));
  if (!material || !mature.has(material.id)) return null;
  const [x, y, z] = target.cell;
  if (material.solid) {
    if (!terrain.isNaturalBloom(x, y, z)) return null;
    const afterCut = { get: (X, Y, Z) => X === x && Y === y && Z === z ? BLOCK.AIR : terrain.world.get(X, Y, Z) };
    if (!collides(afterCut, player.x, player.feet - .05, player.z)) return null;
  }
  const candidate = harvestCandidate16(material.id, { dimension: DIMENSION, material: material.id,
    natural: true, edited: false, mature: true, resident: true, revision, x, y, z });
  return candidate ? { cell: target.cell, plant: candidate.source, item: candidate.item, revision } : null;
}

export function createAetherwildsHarvestOwner(site, actorId, readPlant) {
  const key = observation => site.id + ':flora:' + cellKey(observation.cell);
  const evidence = observation => JSON.stringify(observation);
  function matches(request) {
    const observation = readPlant();
    return observation && request.source === source && request.attemptId === key(observation) &&
      request.sourceRevision === 'flora:' + observation.revision && request.evidence === evidence(observation) ?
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
  function plan(request, state) {
    if (state.crossing?.pending || state.crossing?.player.dimension !== DIMENSION) return null;
    const observation = matches(request);
    if (!observation || state.harvestedFlora?.some(record => cellKey(record.cell) === cellKey(observation.cell))) return null;
    const { cell, plant, item } = observation;
    const record = { cell, plant, item };
    return { claim: key(observation), state: JSON.stringify({ ...state,
      harvestedFlora: [...(state.harvestedFlora ?? []), record],
      inventory: { ...state.inventory, [item]: (state.inventory[item] ?? 0) + 1 } }),
      outcome: JSON.stringify({ ...record, quantity: 1 }) };
  }
  async function gather(owner) {
    const observation = readPlant();
    if (!observation) return { ok: false, reason: 'plant-unavailable' };
    const saved = await owner.read();
    if (!saved.ok) return saved;
    return owner.commit({ actorId, source, sourceRevision: 'flora:' + observation.revision,
      expectedRevision: saved.revision, attemptId: key(observation), evidence: evidence(observation) });
  }
  return Object.freeze({ handles: candidate => candidate === source, matches, validate, counts, plan, gather });
}
