import assert from 'node:assert/strict';
import { openCompositionReader } from './composition-reader.mjs';

export async function prepareCurrentFeatures(load, readerOptions, caveSource, originalProtected, V, H, regionalLandmarks = false) {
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

  const regional = regionalLandmarks ? await prepareRegionalLandmarks(load, surfaceSources) : null;
  const cuts = chamber.cuts, { fixture: baseline } = openCompositionReader({ ...readerOptions, cuts });
  const checked = [...chamber.clearance, ...chamber.deck.flatMap(({ x, feet, z, headroom }) =>
    [[x, feet - 1, z], [x, feet + headroom, z]])];
  for (const point of checked) assert.equal(current.get(...point), caveSource.get(...point), point.join(','));

  const originalShapes = [sun, crown, sanctuary, shard];
  const geometry = compositionFeatureCells([...originalShapes, ...(regional?.additions ?? [])], baseline, current, V, H);
  const features = { ordinary: true, current: true, cutCount: cuts.size, ...geometry,
    ...(regional ? { regionalLandmarks: true } : {}) };
  const targets = regional ? regional.targets : [
    ['desert', [sun.center[0], sun.center[1] + 5, sun.center[2]], sun.route[0]],
    ['snow', crown.tip, crown.route[0]],
    ['enchanted', sanctuary.cells.find(cell => cell[1] >= 20).slice(0, 3), [-198, 10, -586]],
    ['mountain', shard.cells.find(cell => cell[1] === shard.origin[1] + 3 && cell[3] === V.BLOCK.CRYSTAL).slice(0, 3)]
  ];
  targets.push(['underworld', [chamber.hub.x, chamber.feet + 2, chamber.hub.z], [chamber.hub.x - 3, chamber.feet, chamber.hub.z]]);
  const counts = { hollowSun: sun.cells.length, crownOfWinter: crown.cells.length, sanctuary: sanctuary.cells.length,
    skyshard: shard.cells.length, chamberFloor: chamber.deck.length, chamberSourceCells: checked.length, ...regional?.counts };
  return { cuts, features, targets, counts, chamber, routes: chamber.routes, surfaceShapes: originalShapes,
    regionalRoutes: regional?.routes };
}

export function compositionFeatureCells(shapes, baseline, current, V, H) {
  const additions = new Map(), upper = new Set();
  for (const shape of shapes) {
    for (const point of shape.footings ?? []) assert.notEqual(baseline.get(...point), V.BLOCK.AIR);
    for (const point of shape.backing ?? []) assert.notEqual(baseline.get(...point), V.BLOCK.AIR);
    for (const [x, y, z, id, previous = V.BLOCK.AIR] of shape.cells) {
      const key = V.worldKey(x, y, z);
      assert.equal(baseline.get(x, y, z), previous, shape.name + ' at ' + key);
      assert.equal(current.environmentCaves.get(x, y, z), undefined);
      assert.equal(current.edits.has(key), false);
      assert.equal(additions.has(key), false);
      additions.set(key, id);
      const owner = H.physicalRegionAt(x, y, z);
      if (owner.kind === 'upper') upper.add(owner.key);
    }
  }
  return { cells: [...additions], upperOwners: [...upper].sort() };
}

async function prepareRegionalLandmarks(load, sources) {
  const [{ surveyDesertDiscoveryTile }, { surveyEverfrozenFalls }, { inspectWildsLandmarkWalk }, { surveyBrokenStair }] =
    await Promise.all([
      load('forgotten-sands', 'manual-biomes/forgotten-sands-discovery-distribution.mjs'),
      load('frostbound', 'frostbound/s5-everfrozen-falls.mjs'),
      load('enchanted-wilds', 'manual-biomes/enchanted-wilds-landmark-walk.mjs'),
      load('shattered-peaks', 'manual-biomes/shattered-peaks-broken-stair.mjs')
    ]);
  const spires = surveyDesertDiscoveryTile(sources.desert.candidate, 5, 1, { catalog: 'celestial', limit: 64 }).plan;
  const falls = surveyEverfrozenFalls(sources.snow.candidate, { x: -156, z: 342, turn: 2 });
  const circle = sources.enchanted.candidate.wildsSource.landmark(-14, -40);
  const stair = surveyBrokenStair(sources.mountain.candidate, { x: -502, z: -132, turn: 2 });
  assert.equal(spires?.name, 'Singing Spires');
  assert.equal(circle?.name, 'Runestone Circle');
  assert.deepEqual([spires.cells.length, falls?.cells.length, stair?.cells.length], [76, 17, 9]);
  const { from } = inspectWildsLandmarkWalk(sources.enchanted.candidate, circle);
  const spireTip = spires.cells.reduce((tip, cell) => cell[1] > tip[1] ? cell : tip).slice(0, 3);
  const [{ x, feet, z }] = stair.route;
  return {
    additions: [spires, falls, stair],
    targets: [
      ['desert', spireTip, spires.route[6]],
      ['snow', falls.crest, falls.route[3]],
      ['enchanted', circle.cells[0].slice(0, 3), [Math.floor(from.x), from.feet, Math.floor(from.z)]],
      ['mountain', stair.cells[0].slice(0, 3), [x, feet, z]]
    ],
    counts: { singingSpires: spires.cells.length, everfrozenFalls: falls.cells.length,
      runestoneCircle: circle.cells.length, brokenStair: stair.cells.length },
    routes: [[spires.name, spires.route.map(([x, feet, z]) => ({ x, feet, z }))],
      [falls.name, falls.route.map(([x, feet, z]) => ({ x, feet, z }))], [stair.name, stair.route]]
  };
}

export function findCandidateGameplayTargets(world, V, { surfaceShapes, chamber, gameplayCameras }, caveEdits = null) {
  const surface = surfaceShapes.map((shape, index) => {
    const replace = index === surfaceShapes.length - 1;
    function checkSightline([x, y, z, id], [a, feet, b]) {
      const point = [x, y, z], key = V.worldKey(...point);
      const eye = [a + .5, feet + 1.55, b + .5], direction = [x - a, y + .5 - eye[1], z - b];
      if (V.collides(world, eye[0], feet + .01, eye[2]) ||
          !V.collides(world, eye[0], feet - .02, eye[2]) || V.raycast(world, eye, direction, 6)?.hit.join(',') !== key)
        return null;
      if (replace) {
        const mined = Object.create(world, { get: { value: (c, d, e) =>
          c === x && d === y && e === z ? V.BLOCK.AIR : world.get(c, d, e) } });
        if (V.raycast(mined, eye, direction, 6)?.adjacent?.join(',') !== key) return null;
      }
      return { name: shape.name, point, camera: [a, feet, b], id, replace };
    }
    const preferred = gameplayCameras?.[index];
    if (preferred) {
      for (const cell of shape.cells) {
        const target = checkSightline(cell, preferred);
        if (target) return target;
      }
    }
    for (const cell of shape.cells) {
      const [x, y, z] = cell;
      for (const [dx, dz] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, 2], [2, -2]]) {
        for (const feet of [y - 1, y, y - 2, y + 1, y - 3]) {
          const target = checkSightline(cell, [x + dx, feet, z + dz]);
          if (target) return target;
        }
      }
    }
    throw Error('No original gameplay target for ' + shape.name);
  });
  let travel;
  if (caveEdits?.sectionForY) {
    const route = chamber.routes[0], first = route[0], last = route.at(-1);
    assert.ok(route.length > 32 && route.every(({ z, feet }) => z === first.z && feet === first.feet));
    assert.ok(last.x > first.x);
    const sections = [...new Set([first.feet, first.feet - 1].map(caveEdits.sectionForY))];
    travel = { start: [first.x, first.feet, first.z], finish: [last.x, last.feet, last.z], sections };
  }
  for (const { x, feet, z } of caveEdits ? chamber.deck : chamber.routes[0]) {
    const point = [x, feet, z], key = V.worldKey(...point);
    if (!chamber.cuts.has(key)) continue;
    const owners = caveEdits?.owners(x, feet, z);
    if (caveEdits && owners.length !== 6) continue;
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const a = x + dx + .5, b = z + dz + .5;
      if (V.collides(world, a, feet + .01, b) || !V.collides(world, a, feet - .02, b)) continue;
      const direction = [-dx, -2.05, -dz], hit = V.raycast(world, [a, feet + 1.55, b], direction, 6);
      if (hit?.adjacent?.join(',') === key) return [...surface, { name: chamber.name ?? 'Wide cavern', point,
        camera: [x + dx, feet, z + dz], aim: [x, feet - 1, z], id: V.BLOCK.AIR, placeOnly: true,
        ...(caveEdits ? { editOwners: owners, repeat: 3, residentLimit: caveEdits.limit } : {}),
        ...(travel ? { travel } : {}) }];
    }
  }
  throw Error('No original placement target on the floor of ' + (chamber.name ?? 'Wide cavern'));
}
