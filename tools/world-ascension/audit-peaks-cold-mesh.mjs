import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';

const seed = 180;
const crest = [-528, 127, 0];
const tileReuse = { label: 'after-tile-reuse', head: '9521b38876e4e1bdd8c103d60ee80408fb832457' };
const measureMemo = process.argv[2] === '--memo';
const fixtures = measureMemo ? [tileReuse, {
  label: 'bounded-baseline-memo', tree: '2389b9c345360ec01c754bff1e8cbdafd82c9db0',
}] : [{ label: 'before-tile-reuse', head: '06abd8c1be06a25068e44b899f959d2582fdfeb1' }, tileReuse];
const roots = process.argv.slice(measureMemo ? 3 : 2);
assert.equal(roots.length, fixtures.length, 'Pass the two clean Peaks worktrees for this comparison');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const load = (root, path) => import(pathToFileURL(resolve(root, path)).href);

async function readFixture(fixture, root) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const head = git('rev-parse', 'HEAD'), tree = git('rev-parse', 'HEAD^{tree}');
  if (fixture.head) assert.equal(head, fixture.head);
  if (fixture.tree) assert.equal(tree, fixture.tree);
  assert.equal(git('status', '--porcelain'), '');
  const [profile, voxel, height, budget, stream] = await Promise.all([
    load(root, 'src/manual-biomes/profile-world.mjs'),
    load(root, 'src/voxel.mjs'),
    load(root, 'src/world-height.mjs'),
    load(root, 'src/world-height-budget.mjs'),
    load(root, 'src/world-height-stream.mjs'),
  ]);
  return { ...fixture, head, tree, profile, voxel, height, budget, stream };
}

const revisions = await Promise.all(fixtures.map((fixture, index) => readFixture(fixture, roots[index])));
const [x, y, z] = crest;
const profile = fourRegionProfile(seed, WORLD_ASCENSION_GENERATOR);
const current = new FourRegionWorld(seed, profile);
const historicSave = current.save();
assert.equal(current.get(...crest), BLOCK.AIR);

function meshWitness({ profile: owner, voxel, height, budget }, region) {
  const world = new owner.FourRegionWorld(seed, profile);
  const { cx, cz, section } = height.physicalRegionAt(...crest);
  const start = performance.now();
  const vertices = voxel.meshChunk(world, cx, cz, region === 'summit' ? section + 1 : 0);
  const ms = Math.round(performance.now() - start);
  assert.ok(vertices.length > 0);
  if (region === 'summit') {
    assert.equal(budget.validateUpperSectionGeometry(vertices, new Float32Array()), vertices.byteLength);
  }
  return { ms, bytes: vertices.byteLength,
    sha256: sha256(new Uint8Array(vertices.buffer, vertices.byteOffset, vertices.byteLength)) };
}

function verifyWorld({ profile: owner, voxel, height, budget, stream }) {
  const world = owner.restoreFourRegionWorld(historicSave, profile);
  assert.deepEqual(world.generationProfile, profile);
  assert.deepEqual(world.save(), historicSave);
  const crestMaterial = world.get(...crest);
  assert.notEqual(crestMaterial, voxel.BLOCK.AIR);
  assert.equal(world.get(x, y + 1, z), voxel.BLOCK.AIR);
  assert.equal(voxel.collides(world, x + .5, y + .99, z + .5), true);
  assert.deepEqual(voxel.raycast(world, [x + .5, y + 2, z + .5], [0, -1, 0], 3)?.hit, crest);
  const ground = voxel.chunkWindow(x + .5, z + .5, 2).map(chunk => ({ ...chunk, section: 0 }));
  const visibility = [9, y + 1].map(feet => {
    const player = { x: x + .5, feet, z: z + .5 };
    const owners = stream.planHeightStream(world, player, ground);
    assert.equal(owners.length, 25);
    const occupiedUpper = owners.filter(row => row.section > 0 && row.occupied).length;
    assert.ok(occupiedUpper > 0 && occupiedUpper <= budget.UPPER_GPU_OWNERS);
    assert.ok(height.physicalBodyRegions(player).every(body => owners.some(row =>
      height.runtimeMeshKey(row.cx, row.cz, row.section) === body.key)));
    return { feet, owners: owners.length, occupiedUpper };
  });
  return { crestMaterial, visibility };
}

const samples = new Map(revisions.map(revision => [revision.label, { ground: [], summit: [] }]));
for (let round = 0; round < 3; round++) {
  for (const revision of round % 2 === 0 ? revisions : [...revisions].reverse()) {
    for (const region of ['ground', 'summit']) {
      samples.get(revision.label)[region].push(meshWitness(revision, region));
    }
  }
}

function summarize(results) {
  const durationsMs = results.map(sample => sample.ms);
  const { bytes, sha256: digest } = results[0];
  assert.ok(results.every(sample => sample.bytes === bytes && sample.sha256 === digest));
  return { durationsMs, medianMs: [...durationsMs].sort((a, b) => a - b)[1], bytes, sha256: digest };
}

const report = revisions.map(revision => {
  const { label, head, tree } = revision;
  const measured = samples.get(label);
  return { label, head, tree, ground: summarize(measured.ground), summit: summarize(measured.summit),
    ...verifyWorld(revision) };
});
for (const region of ['ground', 'summit']) {
  assert.equal(report[0][region].sha256, report[1][region].sha256);
  assert.equal(report[0][region].bytes, report[1][region].bytes);
}
assert.equal(report[0].crestMaterial, report[1].crestMaterial);
assert.deepEqual(report[0].visibility, report[1].visibility);

console.log(JSON.stringify({
  seed, crest, profile, node: process.version, platform: process.platform, architecture: process.arch,
  receivingHead: execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: new URL('../../', import.meta.url), encoding: 'utf8',
  }).trim(),
  historicSaveSha256: sha256(JSON.stringify(historicSave)),
  receivingCrestMaterial: current.get(...crest),
  revisions: report,
}, null, 2));
