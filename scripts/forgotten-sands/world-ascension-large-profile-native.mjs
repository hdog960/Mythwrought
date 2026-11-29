// Verify cold edit replay on the pinned large pyramids and the 63-block distant geometry.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { qualifyP0LargeRelease } from '../../src/manual-biomes/forgotten-sands-large-release-witness.mjs';
import { prepareP0ContinuousPyramid } from '../../src/manual-biomes/forgotten-sands-continuous-pyramid.mjs';
import { coalesceP0VisibleRanges, createP0FastVista } from '../../src/manual-biomes/forgotten-sands-fast-vista.mjs';
import { P0_FAR_MAX_BYTES } from '../../src/manual-biomes/forgotten-sands-far-shell.mjs';

assert.ok(process.env.UNIFIED_GAME_SOURCE && process.env.ASCENSION_SOURCE,
  'Set UNIFIED_GAME_SOURCE to released Physics and ASCENSION_SOURCE to the World Ascension master checkout');
const root = resolve(process.env.UNIFIED_GAME_SOURCE), master = resolve(process.env.ASCENSION_SOURCE, 'scripts/world-ascension');
const release = 'e237994d21538461584ce29cffd3ba770f8c71a4';
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), release);
const load = (base, file) => import(pathToFileURL(resolve(base, file)).href);
const [P, V, F, H, { VEILREACH_GENERATOR: generator }, profile] = await Promise.all([
  ...['manual-biomes/profile-world.mjs', 'voxel.mjs', 'physics.mjs', 'world-height.mjs', 'environment-ground.mjs']
    .map(file => load(resolve(root, 'src'), file)),
  load(master, 'candidate-profile-replay.mjs')
]);
const sha = value => createHash('sha256').update(value).digest('hex');
const helpers = await Promise.all(['candidate-profile-replay.mjs', 'candidate-edit-snapshot.mjs'].map(file => readFile(resolve(master, file))));
const continuous = process.argv.includes('--continuous-pyramid');
const sources = { P, V, F, H, generator };
const open = () => continuous ? prepareP0ContinuousPyramid({ ...sources, reserved: () => false }) : qualifyP0LargeRelease(sources);
const pyramid = open(), { site, floor, maxY } = pyramid;
const geometry = sha(JSON.stringify(pyramid.cells));
assert.equal(geometry, continuous ? '29b41fa3e245cbe4ed72c0ffb2d385420b43549e6c0ae53b25eef9008f0aed09' :
  'a16241d13273baa96b2dc5950b60428f23959abd0dd430340d1f2a6be8bd8591');
const identity = profile.candidateIdentity(site.seed, { release, geometry, replay: sha(Buffer.concat(helpers)) }, generator);
const base = new P.FourRegionWorld(site.seed, pyramid.baseProfile), historical = JSON.stringify(base.save());
const fixture = world => Object.create(world, {
  naturalAndLandmarkBlock: { value: (x, y, z) => world.naturalAndLandmarkBlock(x, y, z) }
});
const candidate = profile.openEditableCandidate(fixture(pyramid.world), V.VoxelWorld);
const chamber = [site.x, floor + 1, site.z];
const edits = [[pyramid.cells.find(([, y]) => y < 20).slice(0, 3), V.BLOCK.AIR],
  [[site.x, maxY, site.z], V.BLOCK.AIR], [chamber, V.BLOCK.STONE]].map(([point, after]) =>
  ({ point, before: candidate.get(...point), after }));
const monumentStone = continuous ? 261 : V.BLOCK.STONE;
assert.equal(edits[0].before, monumentStone);
assert.equal(edits[1].before, monumentStone);
assert.equal(edits[2].before, V.BLOCK.AIR);

const eye = [site.x - 64 + .5, 14.55, site.z + .5];
const near = V.chunkWindow(eye[0], eye[2], 2).slice(0, 18).map(({ cx, cz }) => `${cx},${cz},0`);
let sourceRevision = 0;
function far(world) {
  const revision = sourceRevision;
  return createP0FastVista(base, world, [site], { eye, snapshotCurrent: () => revision === sourceRevision });
}
const initial = continuous ? null : far(candidate), initialBytes = initial?.copyVertices();
for (const { point, after } of edits) {
  assert.ok(candidate.set(...point, after));
  sourceRevision++;
}
if (initial) assert.throws(() => initial.copyVertices(), /Stale/);
assert.ok(V.collides(candidate, site.x + .5, chamber[1], site.z + .5));

const output = resolve(process.env.RUNNER_TEMP ?? 'artifacts', continuous ? 'forgotten-sands-continuous-profile' : 'forgotten-sands-large-profile');
await mkdir(output, { recursive: true });
const file = resolve(output, 'candidate.json'), raw = profile.encodeCandidateProfile(identity, candidate);
const temporary = file + '.' + process.pid + '.tmp';
await writeFile(temporary, raw);
await rename(temporary, file);
const cold = open(), saved = await readFile(file, 'utf8');
assert.equal(sha(JSON.stringify(cold.cells)), geometry);
assert.equal(saved, raw);
const reopened = profile.replayCandidateProfile(saved, identity, fixture(cold.world), V.VoxelWorld);
assert.equal(profile.encodeCandidateProfile(identity, reopened), raw);
assert.equal(reopened.edits.size, 3);
assert.throws(() => profile.replayCandidateProfile(saved, { ...identity, sources: { ...identity.sources, geometry: 'changed' } },
  fixture(cold.world), V.VoxelWorld), /source identity changed/);
const damaged = { ...JSON.parse(saved), sha256: 'invalid' };
assert.throws(() => profile.replayCandidateProfile(JSON.stringify(damaged), identity, fixture(cold.world), V.VoxelWorld), /Damaged/);
for (const { point, before, after } of edits) {
  assert.equal(reopened.get(...point), after);
  assert.ok(reopened.set(...point, before));
  sourceRevision++;
}
assert.equal(reopened.edits.size, 0);
assert.ok(!V.collides(reopened, site.x + .5, chamber[1], site.z + .5));
assert.equal(JSON.stringify(base.save()), historical);
const report = { identity, site, originalCells: pyramid.sourceCells, edits, profileSha256: sha(raw), historicalByteExact: true };
if (initial) {
  const restored = far(reopened), vertices = restored.copyVertices();
  assert.deepEqual(vertices, initialBytes);
  const visible = restored.select(near), ranges = coalesceP0VisibleRanges(restored.ranges, new Set(near));
  assert.ok(visible.faces > 0 && visible.omitted > 0 && ranges.length > 0 && vertices.byteLength <= P0_FAR_MAX_BYTES);
  report.far = { eye, ...restored.stats, visibleFaces: visible.faces, omittedFaces: visible.omitted, drawRanges: ranges.length,
    bytesRestored: sha(Buffer.from(vertices.buffer)), detached: true };
}
await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
