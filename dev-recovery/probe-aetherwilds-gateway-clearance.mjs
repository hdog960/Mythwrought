import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_GENERATOR } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { networkAirAt } from '../src/living-underworld/worldwide-network.mjs';

const root = process.argv[2];
assert.ok(root, 'Pass the detached Aetherwilds source checkout');
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  '8540637a96455919916bc54a32531982a2790ffb');
const { planBoundGateway } = await import(pathToFileURL(resolve(root, 'src/aetherwilds/gateway.mjs')).href);

const seed = 180, world = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_GENERATOR));
const checked = [];
for (let x = 133; x <= 151; x++) for (let z = 120; z <= 136; z++) {
  const site = { x, y: -31, z };
  const result = planBoundGateway({ seed, site, revision: 0, observe(origin, blueprint, siteId) {
    let blocked = 0, supportMissing = 0, protectedCells = 0, outsideNetwork = 0;
    for (const cell of blueprint.cells) {
      const px = x + cell.x, py = site.y + cell.y, pz = z + cell.z;
      if (cell.y === 0 && world.get(px, py - 1, pz) === 0) supportMissing++;
      if (world.get(px, py, pz) === 0) continue;
      blocked++;
      if (world.environmentCaves.get(px, py, pz) !== undefined) protectedCells++;
      if (!networkAirAt(seed, px, py, pz)) outsideNetwork++;
    }
    const openEntrances = blueprint.entrances.filter(cell =>
      world.get(x + cell.x, site.y + cell.y, z + cell.z) === 0 &&
      world.get(x + cell.x, site.y + cell.y + 1, z + cell.z) === 0).length;
    checked.push({ siteId, site, blocked, supportMissing, protectedCells, outsideNetwork, openEntrances });
    return null;
  } });
  assert.equal(result.ok, false);
}
console.log(JSON.stringify({ seed, checked: checked.length,
  fullyCleared: checked.filter(row => !row.blocked && !row.supportMissing && row.openEntrances === 2).length,
  nearest: checked.sort((a, b) => a.blocked - b.blocked).slice(0, 3) }, null, 2));
