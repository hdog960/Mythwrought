import { ACQUISITION16 } from '../aetherwilds/harvest-sixteen.mjs';
import { DIMENSION } from '../aetherwilds/provider.mjs';
import { FULL_CUBE, raycastShapes } from '../voxel-shape-interactions.mjs';
import { SKY_DAY_MS } from '../world-clock.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED } from './aetherwilds-gateway.mjs';

const source = 'aetherwilds:seed-propagation';
const sameCell = (a, b) => Array.isArray(a) && a.length === 3 && a.every((value, index) => value === b[index]);
const recipes = ACQUISITION16.filter(entry => entry.renewal === 'seed propagation');
const plotsBySeed = new Map([
  [19, [
    [[-1979, 33, -2016], 'aw:sun-grass'],
    [[-1979, 36, -2044], 'aw:cloud-clover'],
  ]],
  [GENERATED_AETHERWILDS_GATEWAY_SEED, [
    [[229, 26, -553], 'aw:sun-grass'],
    [[222, 27, -553], 'aw:cloud-clover'],
  ]],
].map(([seed, sites]) => [seed, sites.map(([cell, plant]) => Object.freeze({
  cell: Object.freeze(cell), soil: 'aw:dreamwood', plant, item: recipes.find(({ source }) => source === plant).item,
}))]));
const safeTime = value => Number.isSafeInteger(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER - SKY_DAY_MS;

export function aetherwildsSeedPlot(seed, cell) {
  return plotsBySeed.get(seed)?.find(plot => sameCell(cell, plot.cell));
}

export function observeAetherwildsSeedPlot(terrain, pose, eye, facing, resident) {
  const { seed } = terrain.world;
  if (!pose?.onGround || !plotsBySeed.get(seed)?.some(({ cell: [x, y, z] }) =>
    Math.abs(pose.x - x - .5) <= 6 && Math.abs(pose.z - z - .5) <= 6 && Math.abs(pose.feet - y) <= 5)) return null;
  const revision = terrain.harvestRevision();
  const hit = raycastShapes(eye, facing, (x, y, z) => resident(x, y, z) ?
    terrain.material(terrain.getVisual(x, y, z)) ?? null : FULL_CUBE, 4.5);
  if (!hit || terrain.harvestRevision() !== revision) return null;
  const [x, y, z] = hit.cell;
  const crop = aetherwildsSeedPlot(seed, hit.cell);
  if (crop && resident(x, y, z) && terrain.seedPlotReady(crop) && terrain.hasOriginalSeedSoil(crop))
    return { action: 'harvest', ...crop, revision };
  if (hit.normal[1] !== 1) return null;
  const plot = aetherwildsSeedPlot(seed, [x, y + 1, z]);
  if (!plot || !resident(x, y, z) || !resident(x, y + 1, z) || !terrain.hasOriginalSeedSoil(plot)) return null;
  const action = terrain.seedPlotReady(plot) ? 'mature' : terrain.seedPlotOccupied(plot) ? 'growing' : 'plant';
  return { action, ...plot, revision };
}

export function createAetherwildsSeedPropagationOwner(site, actorId, seed, readPlot, readTime) {
  let pending = null;
  const key = (action, plant, cycles) => site.id + ':seed:' + plant + ':' + action + ':' + cycles;
  const limit = plotsBySeed.get(seed)?.length ?? 0;
  function validate(records) {
    if (!Array.isArray(records) || records.length > limit) return false;
    const cells = new Set();
    return records.every(record => {
      const fields = ['cell', 'plant', 'item', 'cycles', 'readyAt'];
      if (!record || Object.keys(record).length !== fields.length || !fields.every(field => Object.hasOwn(record, field))) return false;
      const plot = aetherwildsSeedPlot(seed, record.cell);
      if (!plot || cells.has(plot) || record.plant !== plot.plant || record.item !== plot.item ||
          !Number.isSafeInteger(record.cycles) || record.cycles < 1 ||
          (record.readyAt !== null && !safeTime(record.readyAt))) return false;
      cells.add(plot);
      return true;
    });
  }
  function plan(request, state) {
    const observation = readPlot();
    if (!pending || !observation || request.source !== source || state.crossing?.player.dimension !== DIMENSION ||
        state.crossing.pending || request.expectedRevision !== pending.revision || request.evidence !== pending.evidence ||
        request.sourceRevision !== 'seed-plot:' + observation.revision ||
        JSON.stringify(observation) !== pending.target) return null;
    const { action, cell, plant, item } = observation;
    const rows = state.seedPropagation ?? [], previous = rows.find(crop => crop.plant === plant), planting = action === 'plant';
    if (planting ? (previous && previous.readyAt !== null) || !(state.inventory[item] > 0) :
      action !== 'harvest' || !previous || previous.readyAt === null || previous.readyAt > pending.time) return null;
    const cycles = (previous?.cycles ?? 0) + Number(planting);
    const claim = key(action, plant, cycles);
    if (request.attemptId !== claim) return null;
    const record = { cell, plant, item, cycles, readyAt: planting ? pending.time + SKY_DAY_MS : null };
    const next = [...rows.filter(row => row.plant !== plant), record];
    if (!validate(next)) return null;
    const quantity = planting ? -1 : 1;
    return { claim, state: JSON.stringify({ ...state, seedPropagation: next,
      inventory: { ...state.inventory, [item]: state.inventory[item] + quantity } }),
      outcome: JSON.stringify({ action, cell, plant, item, quantity, readyAt: record.readyAt }) };
  }
  async function perform(owner, action) {
    if (pending) return { ok: false, reason: 'propagation-in-progress' };
    const observation = readPlot();
    if (observation?.action !== action) return { ok: false, reason: 'seed-plot-unavailable' };
    const snapshot = await owner.read();
    if (!snapshot.ok) return snapshot;
    if (pending) return { ok: false, reason: 'propagation-in-progress' };
    const time = readTime(), state = JSON.parse(snapshot.state);
    const previous = state.seedPropagation?.find(crop => crop.plant === observation.plant);
    if (!safeTime(time) || (action === 'plant' && !(state.inventory[observation.item] > 0)))
      return { ok: false, reason: 'seed-unavailable' };
    const cycles = (previous?.cycles ?? 0) + Number(action === 'plant');
    const evidence = JSON.stringify({ ...observation, time });
    const request = { actorId, source, sourceRevision: 'seed-plot:' + observation.revision,
      expectedRevision: snapshot.revision, attemptId: key(action, observation.plant, cycles), evidence };
    pending = { time, revision: snapshot.revision, evidence, target: JSON.stringify(observation) };
    try {
      const result = await owner.commit(request).catch(() => null);
      return result?.ok ? result : owner.recover(request);
    } finally {
      pending = null;
    }
  }
  return Object.freeze({ handles: candidate => candidate === source, validate, plan, perform });
}
