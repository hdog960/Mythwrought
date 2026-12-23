import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { OPEN_FLUE_MASONRY } from '../../src/block-packs/pack-4/hearth-civic.mjs';
import { PAIRED_STONE_SLAB } from '../../src/block-packs/pack-1/stone-shapes.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { inspectOriginalBlacksmithWorkplace } from '../../src/civilization/original-blacksmith-workplace.mjs';
import { collides } from '../../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, output, geometryDirectory, ...inputs] = process.argv.slice(2);
const atAnvil = inputs.includes('--anvil');
const reports = inputs.filter(input => input !== '--anvil');
assert.ok(builder && output && geometryDirectory && reports.length >= 1 && reports.length <= 8,
  'Pass BUILDER OUTPUT GEOMETRY_DIRECTORY and up to eight native forge assessment reports, with optional --anvil.');
const { species: baseWorker } = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:seed-trader');
const worker = { ...baseWorker, movement: { ...baseWorker.movement, stepHeight: 0 } };
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const originals = new Map();
const results = [];
let archiveReads = 0;

function workday(world, blueprint, origin) {
  const { modules, features, navigation, spaces } = blueprint;
  const room = kind => spaces.find(space => space.kind === kind);
  const [stock, work] = ['storage', 'forge'].map(kind => navigation.nodes.find(node => node.id === room(kind)?.accessNode));
  assert.ok(stock && work && navigation.edges.some(edge => edge.kind === 'level' && edge.from === work.id && edge.to === stock.id));
  assert.equal(stock.y, work.y);
  assert.ok(stock.x === work.x || stock.z === work.z);
  const at = local => local.map((value, axis) => value + origin[axis]);
  const feature = (name, asset) => features.find(row => row.name === name && row.assetRef === asset)?.position;
  const anvil = at(feature('anvil', 'pack5:088'));
  const hearth = at(feature('forge-mouth', 'pack4:064'));
  assert.equal(world.pack5Layer.cell(anvil)?.variant, 'blackiron-horn');
  assert.equal(world.manual14Layer.get([anvil[0], anvil[1] - 1, anvil[2]])?.variant, PAIRED_STONE_SLAB);
  assert.equal(world.manual14Layer.get(hearth)?.variant, OPEN_FLUE_MASONRY);
  const length = Math.abs(work.x - stock.x) + Math.abs(work.z - stock.z);
  assert.ok(length > 0);
  const deck = new Set(modules.flatMap(({ cells }) => cells.filter(([, y, , asset]) => y === stock.y - 1 && asset === 'pack1:007')
    .map(([x, , z]) => [x, z].join(','))));
  const local = Array.from({ length: length + 1 }, (_, index) => {
    const x = stock.x + index * Math.sign(work.x - stock.x);
    const z = stock.z + index * Math.sign(work.z - stock.z);
    assert.ok(deck.has([x, z].join(',')), 'The authored route leaves the original stone slab deck');
    return [x, stock.y - .5, z];
  });
  const route = local.map(point => {
    const [x, y, z] = at(point);
    assert.equal(collides(world, x + .5, y, z + .5), false);
    assert.equal(collides(world, x + .5, y - .002, z + .5), true);
    return [x + .5, y, z + .5];
  });
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const forward = walkResidentRoute(query, route, world.seed, worker);
  const reverse = walkResidentRoute(query, route.toReversed(), world.seed, worker);
  return { anvil, hearth, local, route, forward, reverse,
    state: forward.ok && reverse.ok ? 'native-workday' : 'native-workday-refusal' };
}

for (const report of reports) {
  const terrain = JSON.parse(await readFile(report, 'utf8'));
  assert.deepEqual([terrain.builderHead, terrain.builderTree], [builderHead, builderTree]);
  assert.ok(terrain.saveUnchanged && terrain.site.classification === 'city' && terrain.results.length <= 8);
  for (const { canonicalId, sourceVersion, state, accepted } of terrain.results) {
    if (state !== 'native-placement' || inherited.get(canonicalId)?.category !== 'blacksmith') continue;
    const original = sources.get(canonicalId);
    assert.equal(original.version, sourceVersion);
    if (!originals.has(sourceVersion)) {
      assert.equal(original.sourceBlob, git('rev-parse', builderHead + ':' + original.sourcePath));
      const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, original, geometryDirectory);
      archiveReads += Number(archiveRead);
      originals.set(sourceVersion, blueprint);
    }
    const { origin, turns, stageSha256 } = accepted;
    const stage = await readFile(report + '.' + canonicalId.replaceAll(':', '-') + '.stage.json', 'utf8');
    assert.equal(sha(stage), stageSha256);
    const evidence = await inspectSavedVillageStage(stage, world => {
      assert.equal(world.seed, terrain.seed);
      const snapshot = () => JSON.stringify([world.save(), world.manual14Layer.snapshot(), world.pack5Layer.snapshot()]);
      const before = snapshot();
      const blueprint = originals.get(sourceVersion);
      let result;
      if (atAnvil) {
        const course = inspectOriginalBlacksmithWorkplace(world, blueprint, { canonicalId, sourceVersion, origin, turns });
        if (course) {
          const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
          const forward = walkResidentRoute(query, course.route, world.seed, worker);
          const reverse = walkResidentRoute(query, course.route.toReversed(), world.seed, worker);
          result = { ...course, forward, reverse, state: forward.ok && reverse.ok ? 'native-workday' : 'native-workday-refusal' };
        } else result = { state: 'native-anvil-access-refusal' };
      } else result = workday(world, blueprint, origin);
      assert.equal(snapshot(), before);
      return result;
    }, { allowCompactPack1: true });
    results.push({ canonicalId, sourceVersion, site: terrain.site.id, origin, stageSha256, ...evidence });
    console.log(JSON.stringify({ canonicalId, site: terrain.site.id, state: evidence.state, positions: evidence.route?.length ?? 0 }));
  }
}
await writeFile(output, JSON.stringify({ builderHead, builderTree, archiveReads, transferReads: originals.size - archiveReads,
  exactMountedSave: true, results, milliseconds: Math.round(performance.now() - began) }, null, 2) + '\n', { flag: 'wx' });
