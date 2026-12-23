import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_WILDS_UNCOMMON_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { inspectWildsLandmarkWalk } from '../../src/world-ascension/wilds-landmark-walk.mjs';
import { BLOCK, chunkWindow, meshChunk } from '../../src/voxel.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';
import { physicalRegionAt, runtimeMeshKey } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';

const [source, mode, ...extra] = process.argv.slice(2);
assert.ok(source && !extra.length && [undefined, '--tiles'].includes(mode),
  'Pass the clean, detached Enchanted Wilds source and optional --tiles');
const sourceHead = '276148350f66b86eae277d6d6faad86af83f4c25';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = file => import(pathToFileURL(resolve(source, 'src/manual-biomes', file)));
const [{ WildsFamilyResearchWorld }, { surveyWildsMonumentSite }] = await Promise.all([
  load('enchanted-wilds-family-source.mjs'), load('enchanted-wilds-monument-site.mjs'),
]);
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const seed = 42, archived = new WildsFamilyResearchWorld(seed), current = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const saved = current.save();
const terrain = {
  seed, edits: current.edits,
  get: current.get.bind(current), _columnPlan: current._columnPlan.bind(current),
  naturalAndLandmarkBlock: current.naturalAndLandmarkBlock.bind(current),
  upperNaturalOccupied: current.upperNaturalOccupied.bind(current),
  surfaceApproachUpperOccupied: current.surfaceApproachUpperOccupied.bind(current),
  environmentCaves: { get: (x, y, z) => current.naturalUnderworldCutAt(x, y, z)
    ? BLOCK.AIR : current.environmentCaves.get(x, y, z) },
  // Retain the archive's approach veto in addition to live collision and cave protection.
  wildsSource: { sourceVersion: generator, reserved: (x, y, z) => archived.wildsSource.reserved(x, y, z) },
};

function report(details) {
  assert.deepEqual(current.save(), saved);
  assert.equal(archived.edits.size, 0);
  console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), generator, seed, ...details }, null, 2));
}

if (mode === '--tiles') {
  const { surveyWildsMonumentTile } = await load('enchanted-wilds-monument-tiles.mjs');
  const limit = 1024, sliceLimit = 64;
  const tiles = [[-2, -5, 12], [-3, -5, 12], [12, -2, 15]].map(([tx, tz, id]) => {
    let cursor = null, result, probes = 0;
    const start = performance.now();
    do {
      result = surveyWildsMonumentTile(terrain, tx, tz, { ids: [id], cursor, limit: Math.min(sliceLimit, limit - probes) });
      probes += result.probes;
      cursor = result.cursor;
    } while (result.state === 'pending' && probes < limit);
    return { tile: [tx, tz], id, probes, milliseconds: Math.round(performance.now() - start), state: result.state,
      ...(result.entry ? { origin: result.entry.plan.origin, turn: result.entry.plan.turn, layoutSha256: sha(result.entry.plan),
        walk: result.route } : {}) };
  });
  report({ limit, sliceLimit, tiles });
  process.exit(0);
}

const sites = [
  { id: 12, x: -204, z: -580, turn: 0 },
  { id: 12, x: -206, z: -581, turn: 0 },
  { id: 15, x: 1628, z: -205, turn: 0 },
  { id: 14, x: -198, z: -575, turn: 0, allowFootingRelief: true },
  { id: 16, x: -206, z: -579, turn: 0, allowFootingRelief: true },
];

const witnesses = sites.map(site => {
  const original = surveyWildsMonumentSite(archived, site);
  assert.ok(original, `Archived site could not be replayed: ${JSON.stringify(site)}`);
  const { name, origin, cells, approach, footprint } = original.plan, layoutSha256 = sha(original.plan);
  const candidate = surveyWildsMonumentSite(terrain, site);
  if (!candidate || sha(candidate.plan) !== layoutSha256) {
    const footings = [...footprint, ...approach.filter(([, y]) => y === origin[1] + 1).map(([x, , z]) => [x, z])];
    const changedSupport = footings.map(([x, z]) => {
      const before = archived._columnPlan(x, z), after = current._columnPlan(x, z);
      return { point: [x, z], archivedFloor: Math.max(...before.keys()), currentFloor: Math.max(...after.keys()) };
    }).find(({ archivedFloor, currentFloor }) => archivedFloor !== currentFloor) ?? null;
    const conflict = [...cells, ...approach].map(([x, y, z]) => {
      const point = [x, y, z];
      return { point, retainedBlock: current.get(...point), protected: terrain.environmentCaves.get(...point) !== undefined };
    }).find(row => row.retainedBlock !== BLOCK.AIR || row.protected) ?? null;
    return { site, name, origin, proposedCells: cells.length, layoutSha256, accepted: false, changedSupport, conflict };
  }

  const { plan, witness } = candidate;
  const walk = inspectWildsLandmarkWalk(witness, plan);
  if (!walk) return { site, name, origin, proposedCells: cells.length, layoutSha256, accepted: false, reason: 'native walk' };
  assert.ok(walk.forward > 0 && walk.reverse > 0);
  const [x, floor, z] = origin, player = { x: x + .5, z: z + .5, feet: floor + 1 };
  const ground = chunkWindow(player.x, player.z, 2).map(owner => ({ ...owner, section: 0 }));
  const originalResidents = planHeightStream(witness, player, ground);
  const originalKeys = new Set(originalResidents.map(owner => runtimeMeshKey(owner.cx, owner.cz, owner.section)));
  const terrainOwners = new Set(candidate.upperOwners);
  const stagedView = Object.create(witness, { surfaceApproachUpperOccupied: { value: key =>
    terrainOwners.has(key) || terrain.surfaceApproachUpperOccupied(key) } });
  const residents = planHeightStream(stagedView, player, ground);
  const keys = new Set(residents.map(owner => runtimeMeshKey(owner.cx, owner.cz, owner.section)));
  const owners = [...new Set(cells.map(cell => physicalRegionAt(...cell.slice(0, 3)).key))].sort();
  assert.ok(owners.every(key => keys.has(key)) && residents.length <= 25);
  const upper = residents.filter(owner => owner.section > 0).map(({ cx, cz, section }) => ({
    owner: runtimeMeshKey(cx, cz, section), bytes: validateUpperSectionGeometry(meshChunk(witness, cx, cz, section), new Float32Array()),
  })).filter(({ bytes }) => bytes > 0);
  assert.ok(upper.length <= UPPER_GPU_OWNERS && upper.reduce((sum, owner) => sum + owner.bytes, 0) <= UPPER_RESIDENT_BYTES);
  for (const [x, y, z, id] of cells) assert.equal(witness.get(x, y, z), id);
  return { site, name, origin, proposedCells: cells.length, layoutSha256, accepted: true, walk, owners,
    missingWithoutApproachRegistration: owners.filter(key => !originalKeys.has(key)), residents: residents.length, upper };
});
report({ witnesses });
