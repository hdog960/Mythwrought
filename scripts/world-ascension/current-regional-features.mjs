import assert from 'node:assert/strict';
import { openCompositionReader } from './composition-reader.mjs';

export async function prepareCurrentFeatures(load, readerOptions, caveSource, originalProtected, V, H) {
  const [sands, frost, wilds, peaks, caves] = await Promise.all([
    load('forgotten-sands', 'manual-biomes/forgotten-sands-hollow-sun.mjs'),
    load('frostbound', 'frostbound/s8-crown-of-winter.mjs'),
    load('enchanted-wilds', 'manual-biomes/enchanted-wilds-monument-site.mjs'),
    load('shattered-peaks', 'manual-biomes/shattered-peaks-skyshard.mjs'),
    load('underworld', 'living-underworld/supported-network-chamber.mjs')
  ]);
  const { current, surfaceSources } = readerOptions;
  assert.equal(current.seed, 42);
  const sun = sands.surveyHollowSun(surfaceSources.desert.candidate, { x: 705, z: -238, axis: 'z' });
  const crown = frost.surveyCrownOfWinter(surfaceSources.snow.candidate, { x: 104, z: 611, turn: 2 });
  const sanctuary = wilds.surveyWildsMonumentSite(surfaceSources.enchanted.candidate,
    { id: 14, x: -198, z: -575, turn: 0, allowFootingRelief: true })?.plan;
  const shard = peaks.surveySkyshard(surfaceSources.mountain.candidate, -49, -3);
  const chamber = caves.surveySupportedNetworkChamber(caveSource, { rx: -1, rz: -1, layer: 3, originalProtected, size: 'wide' });
  assert.deepEqual([sun?.cells.length, crown?.cells.length, sanctuary?.cells.length, shard?.cells.length, chamber?.deck.length],
    [120, 159, 134, 80, 1063]);

  const cuts = chamber.cuts, { fixture: baseline } = openCompositionReader({ ...readerOptions, cuts });
  const checked = [...chamber.clearance, ...chamber.deck.flatMap(({ x, feet, z, headroom }) =>
    [[x, feet - 1, z], [x, feet + headroom, z]])];
  for (const point of checked) assert.equal(current.get(...point), caveSource.get(...point), point.join(','));

  const additions = new Map(), upper = new Set();
  for (const shape of [sun, crown, sanctuary, shard]) {
    for (const point of shape.footings ?? []) assert.notEqual(baseline.get(...point), V.BLOCK.AIR);
    for (const [x, y, z, id] of shape.cells) {
      const key = V.worldKey(x, y, z);
      assert.equal(baseline.get(x, y, z), V.BLOCK.AIR, shape.name + ' at ' + key);
      assert.equal(current.environmentCaves.get(x, y, z), undefined);
      assert.equal(additions.has(key), false);
      additions.set(key, id);
      const owner = H.physicalRegionAt(x, y, z);
      if (owner.kind === 'upper') upper.add(owner.key);
    }
  }
  const features = { ordinary: true, current: true, cutCount: cuts.size, cells: [...additions], upperOwners: [...upper].sort() };
  const targets = [
    ['desert', [sun.center[0], sun.center[1] + 5, sun.center[2]], sun.route[0]],
    ['snow', crown.tip, crown.route[0]],
    ['enchanted', sanctuary.cells.find(cell => cell[1] >= 20).slice(0, 3), [-198, 10, -586]],
    ['mountain', shard.cells.find(cell => cell[1] === shard.origin[1] + 3 && cell[3] === V.BLOCK.CRYSTAL).slice(0, 3)],
    ['underworld', [chamber.hub.x, chamber.feet + 2, chamber.hub.z], [chamber.hub.x - 3, chamber.feet, chamber.hub.z]]
  ];
  const counts = { hollowSun: sun.cells.length, crownOfWinter: crown.cells.length, sanctuary: sanctuary.cells.length,
    skyshard: shard.cells.length, chamberFloor: chamber.deck.length, chamberSourceCells: checked.length };
  return { cuts, features, targets, counts, routes: chamber.routes };
}
