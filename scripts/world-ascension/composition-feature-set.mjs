import assert from 'node:assert/strict';

export async function assembleCompositionFeatures({ load, current, surfaceSources, cuts, baseline, V, H }) {
  const [sands, frost, peaks, caves, caveProfile, caveVoxel] = await Promise.all([
    load('forgotten-sands', 'manual-biomes/forgotten-sands-worldwyrm.mjs'),
    load('frostbound', 'frostbound/s6-whispering-stones.mjs'),
    load('shattered-peaks', 'manual-biomes/shattered-peaks-titans-arch.mjs'),
    load('underworld', 'living-underworld/chamber-crystal-discovery.mjs'),
    load('underworld', 'manual-biomes/profile-world.mjs'),
    load('underworld', 'voxel.mjs')
  ]);
  const seed = current.seed, { BLOCK } = V;
  const wyrm = sands.surveyDesertWorldwyrm(surfaceSources.desert.candidate, { x: 639, z: -179, axis: 'x' });
  assert.equal(wyrm?.cells.length, 155);
  const stones = frost.surveyWhisperingStones(surfaceSources.snow.candidate, { x: 155, z: 481, axis: 'x' });
  assert.equal(stones?.cells.length, 26);
  const wilds = surfaceSources.enchanted.candidate.wildsSource.landmark(-1, -37);
  assert.equal(wilds?.name, 'Fallen Sacred Arch');
  const arch = peaks.surveyTitansArch(surfaceSources.mountain.candidate, { x: -656, z: 128, axis: 'x' });
  assert.equal(arch?.cells.length, 210);
  const legacy = new caveVoxel.VoxelWorld(seed), caveSource = new caveProfile.FourRegionWorld(seed,
    caveProfile.fourRegionProfile(seed, caveProfile.M7_ENVIRONMENT_GENERATOR));
  const originalProtected = (x, y, z) => legacy.naturalAndLandmarkBlock(x, y, z) !== caveVoxel.baseBlock(x, y, z, seed);
  const discovery = caves.surveyChamberCrystalDiscovery(caveSource, { rx: -3, rz: -9, layer: 3, originalProtected });
  assert.equal(discovery?.cells.length, 40);
  const chamber = discovery.chamber;
  const verified = [...chamber.clearance, ...chamber.deck.flatMap(({ x, feet, z, headroom }) => [[x, feet - 1, z], [x, feet + headroom, z]])];
  for (const point of verified) assert.equal(current.get(...point), caveSource.get(...point), point.join(','));
  for (const key of chamber.cuts) cuts.add(key);
  const rows = new Map(), upper = new Set();
  for (const layout of [wyrm, stones, arch, discovery]) {
    for (const point of layout.footings ?? layout.roots) assert.notEqual(baseline.get(...point), BLOCK.AIR, layout.name);
    for (const [x, y, z, id] of layout.cells) {
      const key = V.worldKey(x, y, z);
      assert.equal(baseline.get(x, y, z), BLOCK.AIR, (layout.name ?? 'deep crystals') + ' at ' + key);
      assert.equal(current.environmentCaves.get(x, y, z), undefined, key);
      assert.equal(rows.has(key) || current.edits.has(key), false, key);
      rows.set(key, id);
      const owner = H.physicalRegionAt(x, y, z);
      if (owner.kind === 'upper') upper.add(owner.key);
    }
  }
  for (const [x, y, z, id] of wilds.cells) assert.equal(baseline.get(x, y, z), id, 'Forest landmark source drift');
  const caveTip = discovery.cells.reduce((top, row) => row[1] > top[1] ? row : top).slice(0, 3);
  const wyrmTip = wyrm.cells.find(([x, y, z]) => x === 637 && y === wyrm.origin[1] + 5 && z === -179).slice(0, 3);
  return {
    features: { cells: [...rows], upperOwners: [...upper].sort(), cutCount: cuts.size },
    counts: { fossil: wyrm.cells.length, stones: stones.cells.length, wilds: wilds.cells.length,
      arch: arch.cells.length, crystals: discovery.cells.length, chamberSourceCells: verified.length },
    points: [
      ['sands', wyrmTip], ['frostbound', [152, 11, 478], [150, 9, 481]],
      ['wilds', [-7, 8, -585], [-7, 8, -588]], ['peaks', [-656, 49, 128], [-662, 32, 141]],
      ['underworld', caveTip, [chamber.hub.x, chamber.feet, chamber.hub.z]]
    ]
  };
}
