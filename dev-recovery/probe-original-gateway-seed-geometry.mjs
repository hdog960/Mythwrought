import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const [checkout, output] = process.argv.slice(2);
const source = pathToFileURL(`${checkout}/src/`);
const { FourRegionWorld, fourRegionProfile, isCombinedSeedAdmissionRefusal } =
  await import(new URL('manual-biomes/profile-world.mjs', source));
const { WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR: generator } =
  await import(new URL('environment-ground.mjs', source));
const { Pack2LiveWorld } = await import(new URL('pack2-world.mjs', source));
const { planGatewaySite } = await import(new URL('aetherwilds/gateway.mjs', source));
const { isCandidateGeologyMaterial } = await import(new URL('living-underworld/protected-entrance-envelope.mjs', source));
const { planUnderworldRegion, networkAirAt } = await import(new URL('living-underworld/worldwide-network.mjs', source));
const { BLOCK } = await import(new URL('voxel.mjs', source));
const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const results = [];
for (const seed of [-757, 20, 30248, 32232, 27206]) {
  let base;
  try {
    base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  } catch (error) {
    if (!isCombinedSeedAdmissionRefusal(error)) throw error;
    const refused = { seed, generator, refused: error.message };
    results.push(refused);
    console.log(JSON.stringify(refused));
    continue;
  }
  assert.ok(base.celestialFrontierGate && base.celestialFrontierRavine);
  const world = new Pack2LiveWorld(base);
  const before = hash({ terrain: world.save(), pack2: world.pack2Snapshot() });
  const { hub } = planUnderworldRegion(seed, 0, 0).layers[0];
  const bounds = { x: [hub.x - 42, hub.x + 42], y: [hub.y - 6, hub.y + 4], z: [hub.z - 42, hub.z + 42] };
  const stats = { sites: 0, originalRarity: 0, dryThresholds: 0, geologicalFooting: 0 };
  const fits = [];
  function screen(site) {
    stats.sites++;
    planGatewaySite({ seed, site, observe(origin, shape, id) {
      stats.originalRarity++;
      const dry = shape.entrances.every(({ x, y, z }) => {
        const wx = origin.x + x, wy = origin.y + y, wz = origin.z + z;
        return world.get(wx, wy, wz) === BLOCK.AIR && world.get(wx, wy + 1, wz) === BLOCK.AIR &&
          isCandidateGeologyMaterial(world.get(wx, wy - 1, wz));
      });
      if (!dry) return null;
      stats.dryThresholds++;
      for (const { x, y, z } of shape.cells) {
        if (y === 0 && !isCandidateGeologyMaterial(world.get(origin.x + x, origin.y - 1, origin.z + z))) return null;
      }
      stats.geologicalFooting++;
      let occupied = 0;
      for (const { x, y, z } of shape.cells) {
        const wx = origin.x + x, wy = origin.y + y, wz = origin.z + z;
        const material = world.get(wx, wy, wz);
        if (material === BLOCK.AIR) continue;
        if (material !== BLOCK.STONE || !networkAirAt(seed, wx, wy, wz) ||
            base.environmentCaves.get(wx, wy, wz) !== undefined) return null;
        occupied++;
      }
      fits.push({ id, origin, occupied, blueprintCells: shape.cells.length });
      return null;
    } });
  }
  for (let y = bounds.y[0]; y <= bounds.y[1]; y++) for (let x = bounds.x[0]; x <= bounds.x[1]; x++) {
    for (let z = bounds.z[0]; z <= bounds.z[1]; z++) screen({ x, y, z });
  }
  if (seed === -757) {
    const control = fits.find(row => row.id === 'aw:gateway:v2:-757:96:-28:155');
    assert.equal(control?.occupied, 239);
  }
  assert.equal(hash({ terrain: world.save(), pack2: world.pack2Snapshot() }), before);
  const row = { seed, generator, hub, bounds, stats, fits, saveSha256: before };
  results.push(row);
  console.log(JSON.stringify({ seed, stats, fits: fits.length, first: fits[0] }));
}
await writeFile(output, JSON.stringify({ scope: 'Original gateway rarity, footing, threshold and enclosure survey', results }, null, 2) + '\n',
  { flag: 'wx' });
