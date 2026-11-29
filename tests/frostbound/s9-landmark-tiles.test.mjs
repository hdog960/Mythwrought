import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { surveyFrostboundLandmarkTile, surveyGlacierBridgeTile } from '../../src/frostbound/s9-landmark-tiles.mjs';

function survey(world, tx, tz, limit, surveyTile = surveyGlacierBridgeTile) {
  let cursor = null, probes = 0, slices = 0;
  for (;;) {
    const result = surveyTile(world, tx, tz, { cursor, limit });
    assert.ok(result.probes >= 0 && result.probes <= limit);
    probes += result.probes;
    slices++;
    if (result.state !== 'pending') return { ...result, probes, slices };
    assert.equal(result.cursor.next, probes);
    cursor = JSON.parse(JSON.stringify(result.cursor));
  }
}

test('Glacier Bridge placement is sparse and stable across tiles, seeds and work schedules', () => {
  const world = new FrostboundSixRegionsCandidate(42), cold = new FrostboundSixRegionsCandidate(42);
  const first = survey(world, -1, 2, 13), resumed = survey(cold, -1, 2, 64);
  assert.equal(first.state, 'admitted');
  assert.equal(first.probes, 2375);
  assert.deepEqual(first.bridge.origin, [-112, 9, 362]);
  assert.deepEqual(resumed.bridge, first.bridge);
  assert.deepEqual(resumed.walk, first.walk);
  assert.equal(resumed.probes, first.probes);
  const neighbor = survey(world, -1, 3, 64);
  assert.deepEqual(neighbor.bridge.origin, [-109, 5, 403]);
  assert.ok(Math.abs(neighbor.bridge.origin[2] - first.bridge.origin[2]) > first.bridge.span + neighbor.bridge.span);
  const other = survey(new FrostboundSixRegionsCandidate(-28480), -2, 2, 17);
  assert.deepEqual(other.bridge.origin, [-162, 10, 351]);
  for (const [result, tx, tz] of [[first, -1, 2], [neighbor, -1, 3], [other, -2, 2]]) {
    assert.ok(result.walk?.forward > 0 && result.walk.reverse > 0);
    for (const [x, , z] of [...result.bridge.cells, ...result.bridge.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
  }
  const initial = surveyGlacierBridgeTile(world, -1, 2, { limit: 2 });
  assert.throws(() => surveyGlacierBridgeTile(world, -1, 3, { cursor: initial.cursor }), /Stale/);
  assert.throws(() => surveyGlacierBridgeTile(new FrostboundSixRegionsCandidate(179), -1, 2, { cursor: initial.cursor }), /Stale/);
  assert.ok(world.set(0, 17, 0, BLOCK.STONE));
  assert.throws(() => surveyGlacierBridgeTile(world, -1, 2, { cursor: initial.cursor }), /unedited/);
  console.log('FROSTBOUND BRIDGE TILE PLACEMENTS ' + JSON.stringify([first, resumed, neighbor, other].map(result =>
    ({ origin: result.bridge.origin, probes: result.probes, slices: result.slices, walk: result.walk }))));
});

test('the four-family Frostbound catalog replays signed seeds without filling every tile', () => {
  const results = [];
  for (const [seed, tx, tz, family, origin, probes] of [
    [-743, -2, 4, 'Frozen Worldwyrm', [-176, 9, 545], 138],
    [-743, 1, 5, 'Crown of Winter', [149, 9, 658], 1056],
    [19777, -2, 3, 'Glacier Bridge', [-145, 10, 438], 108],
    [19777, -3, 7, 'Whispering Stones', [-320, 7, 1003], 3842]
  ]) {
    const first = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 13, surveyFrostboundLandmarkTile);
    const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, surveyFrostboundLandmarkTile);
    assert.equal(first.state, 'admitted');
    assert.match(first.identity, /^frostbound-landmark-tile-v2:/);
    assert.equal(first.family, family);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.deepEqual(first.walk, replay.walk);
    assert.ok(first.walk.forward > 0 && first.walk.reverse > 0);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    results.push({ seed, tile: [tx, tz], family, origin, probes, walk: first.walk });
  }
  const world = new FrostboundSixRegionsCandidate(19777);
  const initial = surveyFrostboundLandmarkTile(world, -3, 7, { limit: 1 });
  assert.ok(initial.cursor);
  assert.throws(() => surveyGlacierBridgeTile(world, -3, 7, { cursor: initial.cursor }), /Stale/);
  const empty = [];
  for (let tx = -3; tx <= 3; tx++) for (let tz = 1; tz <= 7; tz++) {
    const first = surveyFrostboundLandmarkTile(world, tx, tz, { limit: 1 });
    if (first.state === 'empty' && first.probes === 0) empty.push([tx, tz]);
  }
  assert.ok(empty.length >= 32);
  console.log('FROSTBOUND LANDMARK CATALOG ' + JSON.stringify({ results, unassignedTerritories: empty.length, territories: 49 }));
});

test('the expanded catalog places the Sleeping Titan and Frostfire Shrine without reusing older cursors', () => {
  const extended = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 3 });
  const observations = [];
  for (const [seed, tx, tz, name, origin, probes] of [
    [42, -3, 5, 'Sleeping Titan', [-367, 11, 672], 2799],
    [179, 11, 12, 'Frostfire Shrine', [1428, 8, 1634], 129]
  ]) {
    const world = new FrostboundSixRegionsCandidate(seed), cold = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, extended), replay = survey(cold, tx, tz, 64, extended);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, name);
    assert.equal(first.probes, probes);
    assert.equal(first.identity, replay.identity);
    assert.match(first.identity, /^frostbound-landmark-tile-v3:/);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.deepEqual(first.walk, replay.walk);
    assert.equal(replay.probes, probes);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = extended(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { cursor: pending.cursor }), /Stale/);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 18 }), /Unknown/);
    observations.push({ seed, tile: [tx, tz], name, origin, probes, walk: first.walk });
  }
  console.log('FROSTBOUND EXPANDED CATALOG ' + JSON.stringify(observations));
});

test('the Frostfather Grove atlas follows the original forest roots under bounded chunk probes', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 4 });
  const observations = [];
  for (const [seed, tx, tz, origin, probes] of [
    [179, 13, 10, [1720, 12, 1336], 42],
    [-28480, 11, 13, [1480, 10, 1736], 49]
  ]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 7, atlas);
    const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Frostfather Grove');
    assert.match(first.identity, /^frostbound-landmark-tile-v4:/);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.deepEqual(first.walk, { forward: 200, reverse: 200 });
    assert.equal(first.formation.ancient, world.forestChunk(Math.floor(origin[0] / 16), Math.floor(origin[2] / 16)).site);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const initial = atlas(world, tx, tz, { limit: 1 });
    assert.ok(initial.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 3, cursor: initial.cursor }), /Stale/);
    observations.push({ seed, tile: [tx, tz], origin, probes, walk: first.walk });
  }
  console.log('FROSTFATHER GROVE ATLAS ' + JSON.stringify(observations));
});

test('the Broken Crown atlas qualifies separate ice rims and preserves the older catalog identity', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 5 });
  const observations = [];
  for (const [seed, tx, tz, origin, probes] of [[179, -4, 13, [-456, 8, 1691], 49], [-2026, 12, 13, [1614, 9, 1680], 75]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 11, atlas), replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Broken Crown');
    assert.match(first.identity, /^frostbound-landmark-tile-v5:/);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.deepEqual(first.walk, { forward: 172, reverse: 172 });
    assert.equal(first.formation.clusterSizes.length, 2);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const initial = atlas(world, tx, tz, { limit: 1 });
    assert.ok(initial.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 4, cursor: initial.cursor }), /Stale/);
    observations.push({ seed, tile: [tx, tz], origin, probes, walk: first.walk });
  }
  console.log('BROKEN CROWN ATLAS ' + JSON.stringify(observations));
});

test('the Everfrozen Falls atlas selects a native drop under either probe schedule', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 6 });
  const seed = 195, tx = -2, tz = 4;
  const world = new FrostboundSixRegionsCandidate(seed);
  const first = survey(world, tx, tz, 13, atlas), replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
  assert.equal(first.state, 'admitted');
  assert.equal(first.family, 'Everfrozen Falls');
  assert.match(first.identity, /^frostbound-landmark-tile-v6:/);
  assert.equal(first.probes, 2082);
  assert.equal(replay.probes, 2082);
  assert.deepEqual(first.formation.origin, [-164, 8, 540]);
  assert.deepEqual(first.formation, replay.formation);
  assert.deepEqual(first.walk, { forward: 87, reverse: 87 });
  for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
    assert.equal(Math.floor(x / 128), tx);
    assert.equal(Math.floor(z / 128), tz);
  }
  const initial = atlas(world, tx, tz, { limit: 1 });
  assert.ok(initial.cursor);
  assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 5, cursor: initial.cursor }), /Stale/);
  console.log('EVERFROZEN FALLS ATLAS ' + JSON.stringify({ seed, tile: [tx, tz], origin: first.formation.origin,
    probes: first.probes, walk: first.walk }));
});

test('the Mammoth Graveyard atlas replays three rooted skeletons on signed seeds', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 7 });
  const observations = [];
  for (const [seed, tx, tz, origin, probes] of [[179, -8, 5, [-981, 10, 683], 119], [-2026, -12, 1, [-1472, 7, 150], 100]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, atlas), replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Mammoth Graveyard');
    assert.match(first.identity, /^frostbound-landmark-tile-v7:/);
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.deepEqual(first.walk, { forward: 256, reverse: 256 });
    assert.deepEqual(first.walk, replay.walk);
    assert.equal(first.formation.footings.length, 18);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const initial = atlas(world, tx, tz, { limit: 1 });
    assert.ok(initial.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 6, cursor: initial.cursor }), /Stale/);
    observations.push({ seed, tile: [tx, tz], origin, probes, walk: first.walk });
  }
  console.log('MAMMOTH GRAVEYARD ATLAS ' + JSON.stringify(observations));
});

test('the Frostbound Gateway atlas replays its glacial passage on signed seeds', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 8 });
  const observations = [];
  for (const [seed, tx, tz, origin, probes] of [[179, -10, 2, [-1197, 9, 347], 70], [-28480, -18, 6, [-2238, 9, 867], 105]]) {
    const world = new FrostboundSixRegionsCandidate(seed), cold = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, atlas), replay = survey(cold, tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Frostbound Gateway');
    assert.match(first.identity, /^frostbound-landmark-tile-v8:/);
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation.crest, [origin[0], origin[1] + 8, origin[2]]);
    assert.deepEqual(first.formation, replay.formation);
    assert.deepEqual(first.walk, { forward: 172, reverse: 172 });
    assert.deepEqual(first.walk, replay.walk);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = atlas(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 7, cursor: pending.cursor }), /Stale/);
    observations.push({ seed, tile: [tx, tz], origin, probes, walk: first.walk });
  }
  console.log('FROSTBOUND GATEWAY ATLAS ' + JSON.stringify(observations));
});

test('the Frozen Leviathan atlas places whole silhouettes with open signed-seed approaches', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 9 });
  const observations = [];
  for (const [seed, tx, tz, origin, probes] of [[179, -4, 13, [-452, 10, 1683], 33], [-28480, 2, 15, [335, 8, 1938], 296]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 11, atlas), replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Frozen Leviathan');
    assert.match(first.identity, /^frostbound-landmark-tile-v9:/);
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.deepEqual(first.walk, { forward: 284, reverse: 284 });
    assert.deepEqual(first.walk, replay.walk);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = atlas(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 8, cursor: pending.cursor }), /Stale/);
    observations.push({ seed, tile: [tx, tz], origin, probes, walk: first.walk });
  }
  console.log('FROZEN LEVIATHAN ATLAS ' + JSON.stringify(observations));
});

test('the Giant’s Stairway atlas resumes a capped tile survey and retains both native banks', () => {
  const seed = 179, tx = 18, tz = 15;
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 10 });
  const world = new FrostboundSixRegionsCandidate(seed);
  const first = survey(world, tx, tz, 13, atlas);
  const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
  assert.equal(first.state, 'admitted');
  assert.equal(first.family, "Giant's Stairway");
  assert.match(first.identity, /^frostbound-landmark-tile-v10:/);
  assert.equal(first.identity, replay.identity);
  assert.equal(first.probes, 634);
  assert.equal(replay.probes, first.probes);
  assert.deepEqual(first.formation.origin, [2350, 8, 1990]);
  assert.deepEqual(first.formation, replay.formation);
  assert.deepEqual(first.walk, { forward: 228, reverse: 228 });
  assert.deepEqual(first.walk, replay.walk);
  for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
    assert.equal(Math.floor(x / 128), tx);
    assert.equal(Math.floor(z / 128), tz);
  }
  const pending = atlas(world, tx, tz, { limit: 1 });
  assert.ok(pending.cursor);
  assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 9, cursor: pending.cursor }), /Stale/);
  console.log('GIANT STAIRWAY ATLAS ' + JSON.stringify({ seed, tile: [tx, tz], probes: first.probes, walk: first.walk }));
});

test('the Crystal Labyrinth atlas replays a winding route across signed seeds and probe schedules', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 11 });
  const placements = [];
  for (const [seed, tx, tz, origin, probes] of [[-743, 10, -2, [1390, 11, -156], 201],
    [19777, -18, 0, [-2235, 11, 19], 174]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, atlas);
    const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Crystal Labyrinth');
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.equal(first.formation.route.length, 41);
    assert.ok(first.walk.forward > 500 && first.walk.reverse > 500);
    assert.deepEqual(first.walk, replay.walk);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = atlas(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 10, cursor: pending.cursor }), /Stale/);
    placements.push({ seed, tile: [tx, tz], probes, origin, walk: first.walk });
  }
  console.log('CRYSTAL LABYRINTH ATLAS ' + JSON.stringify(placements));
});

test('the Shattered Spire atlas replays both shards under two probe schedules', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 12 });
  const placements = [];
  for (const [seed, tx, tz, origin, probes] of [[179, 18, 8, [2386, 7, 1041], 121],
    [-77, 18, 0, [2403, 7, 16], 69]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, atlas);
    const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Shattered Spire');
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.equal(first.formation.tips.length, 2);
    assert.equal(first.formation.crest[1], 20);
    assert.deepEqual(first.walk, { forward: 200, reverse: 200 });
    assert.deepEqual(first.walk, replay.walk);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = atlas(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 11, cursor: pending.cursor }), /Stale/);
    placements.push({ seed, tile: [tx, tz], probes, origin, tips: first.formation.tips });
  }
  console.log('SHATTERED SPIRE ATLAS ' + JSON.stringify(placements));
});

test('the Winter King’s Tomb atlas preserves its covered passage under signed-seed replays', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 13 });
  const placements = [];
  for (const [seed, tx, tz, origin, probes] of [[25, 0, 5, [70, 8, 670], 26],
    [-142, 0, 5, [80, 7, 661], 113]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, atlas);
    const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, "Winter King's Tomb");
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.equal(first.formation.footings.length, 21);
    assert.equal(first.formation.route.length, 15);
    assert.deepEqual(first.walk, { forward: 200, reverse: 200 });
    assert.deepEqual(first.walk, replay.walk);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = atlas(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 12, cursor: pending.cursor }), /Stale/);
    placements.push({ seed, tile: [tx, tz], probes, origin, casket: first.formation.casket });
  }
  console.log('WINTER KING TOMB ATLAS ' + JSON.stringify(placements));
});

test('the Icebound Fortress atlas preserves four towers and two approaches on signed seeds', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 14 });
  const placements = [];
  for (const [seed, tx, tz, origin, probes] of [[20, 0, 4, [107, 13, 604], 101],
    [-24, 1, 5, [144, 7, 662], 513]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, atlas);
    const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Icebound Fortress');
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.equal(first.formation.crests.length, 4);
    assert.equal(first.formation.gates.length, 2);
    assert.deepEqual(first.walk, { forward: 228, reverse: 228 });
    assert.deepEqual(first.walk, replay.walk);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = atlas(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 13, cursor: pending.cursor }), /Stale/);
    placements.push({ seed, tile: [tx, tz], probes, origin, towers: first.formation.crests });
  }
  console.log('ICEBOUND FORTRESS ATLAS ' + JSON.stringify(placements));
});

test('the Eternal Winter cathedral atlas replays its spire and nave on signed seeds', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 15 });
  const placements = [];
  for (const [seed, tx, tz, origin, probes] of [[24, 0, 4, [62, 9, 610], 89],
    [-110, 0, 5, [107, 8, 657], 85]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, atlas);
    const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Cathedral of Eternal Winter');
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.equal(first.formation.crest[1], origin[1] + 16);
    assert.equal(first.formation.route.length, 19);
    assert.deepEqual(first.walk, { forward: 256, reverse: 256 });
    assert.deepEqual(first.walk, replay.walk);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = atlas(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 14, cursor: pending.cursor }), /Stale/);
    placements.push({ seed, tile: [tx, tz], probes, origin, crest: first.formation.crest });
  }
  console.log('ETERNAL WINTER CATHEDRAL ATLAS ' + JSON.stringify(placements));
});

test('the Sunken Temple atlas preserves the natural shelves and basin identity on signed seeds', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 16 });
  const placements = [];
  for (const [seed, tx, tz, origin, probes, water] of [[86, 0, 3, [112, 7, 406], 95, 62],
    [-31, 1, 3, [154, 9, 440], 569, 21]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, atlas);
    const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Sunken Temple');
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.equal(first.formation.bankSteps.length, 2);
    assert.equal(first.formation.pond.water.length, water);
    assert.ok(first.walk.forward > 80 && first.walk.reverse > 80);
    assert.deepEqual(first.walk, replay.walk);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route, ...first.formation.pond.water]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = atlas(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 15, cursor: pending.cursor }), /Stale/);
    placements.push({ seed, tile: [tx, tz], probes, origin, water, steps: first.formation.bankSteps });
  }
  console.log('SUNKEN TEMPLE ATLAS ' + JSON.stringify(placements));
});

test('the Hollow Glacier atlas retains both openings under signed-seed replay', () => {
  const atlas = (world, x, z, options) => surveyFrostboundLandmarkTile(world, x, z, { ...options, version: 17 });
  const placements = [];
  for (const [seed, tx, tz, origin, probes, walk] of [[5, -1, 2, [-108, 9, 363], 417, { forward: 284, reverse: 285 }],
    [-84, -2, 3, [-183, 11, 471], 142, { forward: 284, reverse: 284 }]]) {
    const world = new FrostboundSixRegionsCandidate(seed);
    const first = survey(world, tx, tz, 13, atlas);
    const replay = survey(new FrostboundSixRegionsCandidate(seed), tx, tz, 64, atlas);
    assert.equal(first.state, 'admitted');
    assert.equal(first.family, 'Hollow Glacier');
    assert.equal(first.identity, replay.identity);
    assert.equal(first.probes, probes);
    assert.equal(replay.probes, probes);
    assert.deepEqual(first.formation.origin, origin);
    assert.deepEqual(first.formation, replay.formation);
    assert.equal(first.formation.footings.length, 34);
    assert.equal(first.formation.route.length, 21);
    assert.deepEqual(first.walk, walk);
    assert.deepEqual(first.walk, replay.walk);
    for (const [x, , z] of [...first.formation.cells, ...first.formation.route]) {
      assert.equal(Math.floor(x / 128), tx);
      assert.equal(Math.floor(z / 128), tz);
    }
    const pending = atlas(world, tx, tz, { limit: 1 });
    assert.ok(pending.cursor);
    assert.throws(() => surveyFrostboundLandmarkTile(world, tx, tz, { version: 16, cursor: pending.cursor }), /Stale/);
    placements.push({ seed, tile: [tx, tz], origin, probes, crest: first.formation.crest });
  }
  console.log('HOLLOW GLACIER ATLAS ' + JSON.stringify(placements));
});

test('the current atlas carries all twenty approved Frostbound landmark families', () => {
  const approved = ['Frozen Worldwyrm', 'Sleeping Titan', 'Cathedral of Eternal Winter', 'Everfrozen Falls',
    'Crown of Winter', 'Frostbound Gateway', 'Mammoth Graveyard', 'Crystal Labyrinth', 'Frozen Leviathan',
    'Glacier Bridge', "Winter King's Tomb", 'Broken Crown', 'Icebound Fortress', 'Frostfather Grove',
    'Shattered Spire', 'Whispering Stones', 'Sunken Temple', "Giant's Stairway", 'Frostfire Shrine', 'Hollow Glacier'];
  const world = new FrostboundSixRegionsCandidate(42), names = new Set();
  for (let x = 0; x < 128; x++) names.add(surveyFrostboundLandmarkTile(world, x, 0, { version: 17, limit: 1 }).family);
  assert.deepEqual([...names].sort(), approved.sort());
});
