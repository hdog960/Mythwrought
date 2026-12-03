import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { WORLD_ASCENSION_SANDS_GENERATOR, WORLD_ASCENSION_WILDS_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, chunkWindow, meshChunk } from '../../src/voxel.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { physicalBodyRegions, physicalRegionAt, runtimeMeshKey } from '../../src/world-height.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-03/wilds-landmark-mount.json', import.meta.url);
const signed = JSON.parse(await readFile(evidence, 'utf8'));
const generators = [WORLD_ASCENSION_SANDS_GENERATOR, WORLD_ASCENSION_WILDS_GENERATOR];
const sha256 = value => createHash('sha256').update(value).digest('hex');
const median = values => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

function measure(seed, generator, pose, [x, y, z, material]) {
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const world = new Pack2LiveWorld(base);
  const before = base.save();
  const legacy = chunkWindow(pose.x, pose.z).map(cell => ({ ...cell, section: 0 }));
  const start = performance.now();
  const owners = planHeightStream(world, pose, legacy);
  let windowWorkMs = performance.now() - start;
  const keys = owners.map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section));
  assert.equal(keys.length, 25);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(physicalBodyRegions(pose).every(({ key }) => keys.includes(key)));

  let upperBytes = 0, upperOwners = 0, slowestMeshMs = 0;
  const meshes = owners.map(({ cx, cz, section }, index) => {
    const meshStart = performance.now();
    const vertices = meshChunk(world, cx, cz, section);
    const water = pack2WaterSectionVertices(world, cx, cz, section);
    if (section > 0) {
      const bytes = validateUpperSectionGeometry(vertices, water);
      upperBytes += bytes;
      upperOwners += Number(bytes > 0);
    }
    const meshMs = performance.now() - meshStart;
    windowWorkMs += meshMs;
    slowestMeshMs = Math.max(slowestMeshMs, meshMs);
    const hash = array => sha256(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
    return { owner: keys[index], solidBytes: vertices.byteLength, waterBytes: water.byteLength,
      solidDigest: hash(vertices), waterDigest: hash(water) };
  });
  assert.ok(upperBytes <= UPPER_RESIDENT_BYTES && upperOwners <= UPPER_GPU_OWNERS);
  const windowMs = Math.round(windowWorkMs);
  assert.equal(world.get(x, y, z), generator === WORLD_ASCENSION_WILDS_GENERATOR ? material : BLOCK.AIR);
  assert.deepEqual(base.save(), before);
  return { meshes, upperBytes, upperOwners, windowMs, slowestMeshMs: Math.round(slowestMeshMs) };
}

const cases = signed.cases.map(({ seed, mountedLandmarks: [landmark], removedAndRestored }) => {
  const pose = landmark.walk.from;
  const samples = new Map(generators.map(generator => [generator, []]));
  for (let round = 0; round < 3; round++) {
    for (const generator of round % 2 ? generators.toReversed() : generators) {
      samples.get(generator).push(measure(seed, generator, pose, removedAndRestored));
    }
  }

  const results = generators.map(generator => {
    const trials = samples.get(generator);
    const { meshes, upperOwners, upperBytes } = trials[0];
    for (const trial of trials) assert.deepEqual(trial.meshes, meshes);
    const windowMs = trials.map(trial => trial.windowMs);
    const slowestMeshMs = trials.map(trial => trial.slowestMeshMs);
    return { generator, owners: meshes.length, upperOwners, upperBytes, windowMs, medianWindowMs: median(windowMs),
      slowestMeshMs, medianSlowestMeshMs: median(slowestMeshMs), windowDigest: sha256(JSON.stringify(meshes)) };
  });
  const legacyMeshes = samples.get(generators[0])[0].meshes;
  const wildsMeshes = samples.get(generators[1])[0].meshes;
  const legacyByOwner = new Map(legacyMeshes.map(mesh => [mesh.owner, mesh]));
  const changedOwners = wildsMeshes.filter(mesh => {
    const prior = legacyByOwner.get(mesh.owner);
    return !prior || prior.solidDigest !== mesh.solidDigest || prior.waterDigest !== mesh.waterDigest;
  }).map(mesh => mesh.owner);
  const landmarkOwner = physicalRegionAt(...removedAndRestored.slice(0, 3));
  const key = runtimeMeshKey(landmarkOwner.cx, landmarkOwner.cz, landmarkOwner.section);
  assert.ok(changedOwners.includes(key), 'The signed landmark must alter its own visible mesh');
  return { seed, landmark: landmark.name, pose, target: removedAndRestored, changedOwners, results };
});

console.log(JSON.stringify({ node: process.version, platform: process.platform, architecture: process.arch,
  landmarkSource: signed.sourceHead, cases }, null, 2));
