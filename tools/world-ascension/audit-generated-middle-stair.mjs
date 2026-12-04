import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { compileGalleryConstructionFootprint } from '../../src/living-underworld/combined-stair-footprints.mjs';
import { GALLERY_CONSTRUCTION_LIMITS } from '../../src/living-underworld/entrance-mesh-costs.mjs';
import { surveyUnderworldEntrance } from '../../src/living-underworld/ordinary-surface-entrance.mjs';
import { isCandidateGeologyMaterial } from '../../src/living-underworld/protected-entrance-envelope.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { networkAirAt, planUnderworldRegion } from '../../src/living-underworld/worldwide-network.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { BLOCK, baseBlock, collides } from '../../src/voxel.mjs';

const [root, ...extra] = process.argv.slice(2);
const sourceHead = '9d8e601384dc8c5e0d225e0f885220b8abd2a475';
assert.ok(root && !extra.length, 'Pass the clean exact Underworld candidate checkout');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const [{ exactQualifiedInterlayer }, { actualGallerySectionCosts, auditGalleryEngineWorkingSet }] = await Promise.all([
  import(pathToFileURL(resolve(root, 'src/living-underworld/exact-qualified-socket.mjs'))),
  import(pathToFileURL(resolve(root, 'src/living-underworld/gallery-streaming-working-set.mjs'))),
]);
const originalHub = planUnderworldRegion(179, -3, -9).layers[0].hub;
const moves = exactQualifiedInterlayer().route.map(({ x, y, z }) => [x - originalHub.x, y - originalHub.y, z - originalHub.z]);
const rotations = [
  ([x, y, z]) => [x, y, z],
  ([x, y, z]) => [-z, y, x],
  ([x, y, z]) => [-x, y, -z],
  ([x, y, z]) => [z, y, -x],
];
const coordinates = key => key.split(',').map(Number);
const outcomes = [];
for (const seed of [179, 180, -743, 10301]) {
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const world = new Pack2LiveWorld(base);
  const source = {
    naturalAt: (x, y, z) => base.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => base.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => base._snowSource.raw(x, y, z) !== baseBlock(x, y, z, seed) ||
      base.naturalUnderworldCutAt(x, y, z) || base.shatteredPeaksDiscoveryReserves(x, y, z)
  };
  const biomeAt = (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains';
  const getPack2State = (x, y, z) => world.getPack2State(x, y, z);
  const regions = [];
  for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) regions.push([x, z]);
  regions.sort(([ax, az], [bx, bz]) => Math.hypot(ax, az) - Math.hypot(bx, bz) || ax - bx || az - bz);
  if (seed === 179) regions.unshift([-3, -9]);
  const refusals = {};
  let found = 0;
  function refuse(reason) {
    refusals[reason] = (refusals[reason] ?? 0) + 1;
  }
  for (const [rx, rz] of regions) {
    const { layers } = planUnderworldRegion(seed, rx, rz);
    const upper = layers[0].hub, middle = layers[1].room;
    const stationsFor = rotate => moves.map(offset => {
      const [dx, dy, dz] = rotate(offset);
      return { x: upper.x + dx, y: upper.y + dy, z: upper.z + dz };
    });
    for (const [turns, rotate] of rotations.entries()) {
      const stair = stationsFor(rotate), landing = stair[0];
      if (((landing.x-middle.x)/middle.rx)**2+((landing.y-middle.y)/middle.ry)**2+((landing.z-middle.z)/middle.rz)**2 > 1) {
        refuse('middle-landing-outside-network');
        continue;
      }
      const footprint = compileGalleryConstructionFootprint({ ok: true,
        segments: stair.slice(1).map((point, i) => ({ a: stair[i], b: point })) });
      if (!footprint.ok) {
        refuse(footprint.reason);
        continue;
      }
      const unsafe = (point, id) => !isCandidateGeologyMaterial(id) || source.protectedAt(...point) ||
        source.authoredAt(...point) !== undefined;
      const cuts = new Set();
      const validAir = [...footprint.clearance].every(key => {
        const point = coordinates(key), id = world.get(...point);
        if (!networkAirAt(seed, ...point) || (id !== BLOCK.AIR && unsafe(point, id))) return false;
        if (id !== BLOCK.AIR) cuts.add(key);
        return true;
      });
      const validSupport = [...footprint.support].every(key => {
        const point = coordinates(key), id = world.get(...point);
        return id !== BLOCK.AIR && !cuts.has(key) && !unsafe(point, id);
      });
      if (!validSupport || !validAir) {
        refuse(validAir ? 'protected-stair-support' : 'protected-stair-clearance');
        continue;
      }
      let cursor, survey, probes = 0;
      do {
        survey = surveyUnderworldEntrance(seed, rx, rz, { source, sourceId: generator, biomeAt,
          controller: { stepPlayer, collides }, getPack2State, cursor, limit: 8 });
        cursor = survey.cursor;
        probes += survey.probes;
      } while (cursor);
      if (!survey.plan) {
        refuse('natural-entrance-refused');
        continue;
      }
      const entrance = survey.plan;
      const terminal = stair.at(-1);
      const direction = [Math.sign(upper.x - terminal.x), Math.sign(upper.z - terminal.z)];
      assert.ok(Math.abs(direction[0]) + Math.abs(direction[1]) === 1 && terminal.y === upper.y);
      while (stair.at(-1).x !== upper.x || stair.at(-1).z !== upper.z) {
        const p = stair.at(-1);
        stair.push({ x: p.x + direction[0], y: upper.y, z: p.z + direction[1] });
      }
      const joined = [...stair.map(({ x, y, z }) => ({ x, feet: y, z })), ...entrance.route.slice(1)];
      const joinedCuts = new Set([...cuts, ...entrance.cuts]);
      const supports = new Set([...footprint.support, ...entrance.support]);
      let connector = true;
      for (const { x, y, z } of stair.slice(moves.length)) {
        const floor = [x, y - 1, z], id = world.get(...floor);
        if (id === BLOCK.AIR || unsafe(floor, id) || joinedCuts.has(floor.join(','))) {
          connector = false;
          break;
        }
        supports.add(floor.join(','));
        for (let dy = 0; dy < 2; dy++) {
          const point = [x, y + dy, z], key = point.join(',');
          const id = world.get(...point);
          if (id === BLOCK.AIR || joinedCuts.has(key)) continue;
          if (!networkAirAt(seed, ...point) || unsafe(point, id)) { connector = false; break; }
          joinedCuts.add(key);
        }
        if (!connector) break;
      }
      if (!connector || [...supports].some(key => joinedCuts.has(key))) {
        refuse('hub-connector-refused');
        continue;
      }
      const view = Object.create(world, {
        get: { value(x, y, z) { return joinedCuts.has(`${x},${y},${z}`) ? BLOCK.AIR : world.get(x, y, z); } }
      });
      const up = traverseRetainedDescent(view, joined);
      const down = traverseRetainedDescent(view, joined.toReversed());
      if (!up.ok || !down.ok) {
        refuse('native-route-refused');
        continue;
      }
      const rows = actualGallerySectionCosts(joinedCuts, source.naturalAt);
      const budget = auditGalleryEngineWorkingSet(rows);
      const faceLimit = GALLERY_CONSTRUCTION_LIMITS.faceGrowth;
      outcomes.push({ seed, region: [rx, rz], turns, probes, stations: joined.length, cuts: joinedCuts.size,
        up, down, residentFaces: budget.maxResidentFaces, stagingFaces: budget.maxEditStagedFaces,
        withinFaceLimit: budget.maxEditStagedFaces <= faceLimit });
      if (budget.maxEditStagedFaces <= faceLimit) found++;
    }
    if (found >= 2) break;
  }
  outcomes.push({ seed, refusals });
  assert.deepEqual(world.save().edits, []);
}
console.log(JSON.stringify({ sourceHead, generator, outcomes }, null, 2));
