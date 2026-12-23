import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { worldKey } from '../../src/voxel.mjs';

const [output, fixture] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh read-only dungeon route report path');
const historical = new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-12/v898-native-lowest-to-dungeon-hub.json', import.meta.url);
const { seed, generator, route, site, cutDigest, cuts, dungeon: originalDungeon } =
  JSON.parse(await readFile(fixture ?? historical, 'utf8'));
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const live = new Pack2LiveWorld(base);
const saved = JSON.stringify(live.save());
const refuse = () => { throw Error('The original terrain and dungeon route are read-only'); };
const world = mountClosedV41Entrance(live, { getItem: () => null, setItem: refuse, removeItem: refuse });
const dungeon = world.forgottenDepthsSource;
assert.deepEqual(dungeon, originalDungeon);
assert.deepEqual(base.generatedDungeonSite, site);
assert.deepEqual(route[0], base.lowestUnderworldLanding);
assert.deepEqual(route.at(-1), dungeon.hub);
const approach = route.findIndex(point => point.every((coordinate, axis) => coordinate === site.approach[0][axis]));
assert.ok(approach > 0);
const keys = new Set(base.generatedUnderworldCutKeys());
assert.equal(keys.size, cuts);
assert.equal(createHash('sha256').update([...keys].sort().join(';')).digest('hex'), cutDigest);
for (const [x, y, z] of route.slice(0, approach + 1)) {
  assert.ok([y, y + 1, y + 2].some(height => keys.has(worldKey(x, height, z))) ||
    base.naturalUnderworldCutAt(x, y, z), 'The path left the original cave network');
}
const positions = route.map(([x, feet, z]) => ({ x, feet, z }));
const forward = traverseRetainedDescent(world, positions);
const reverse = traverseRetainedDescent(world, positions.toReversed());
assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
assert.equal(JSON.stringify(live.save()), saved);
assert.deepEqual(world.pack2Snapshot().cells, []);
const report = { seed, generator, site, dungeon, cutDigest, cuts, approach, route, forward, reverse,
  saveUnchanged: true, scope: 'Original lowest Underworld landing to the mounted original dungeon hub' };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ seed, generator, approach, forward, reverse, hub: dungeon.hub }));
