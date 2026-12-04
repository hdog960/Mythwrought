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
import { DRIFTING_STAIR_SPECS, driftingStairBody } from './drifting-stair-shape.mjs';

const [root, mode, ...extra] = process.argv.slice(2);
const drifting = mode === '--drifting';
const sourceHead = '9d8e601384dc8c5e0d225e0f885220b8abd2a475';
assert.ok(root && !extra.length && (!mode || drifting), 'Pass the pinned Underworld checkout and optional --drifting');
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
const cardinal = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const cellKey = ({ x, y, z }) => [x, y, z].join(',');

function connectUpper(terminal, upper, canClear, canSupport) {
  const first = { point: terminal, route: [], cuts: new Set(), supports: new Set() };
  const queue = [first], seen = new Set();
  const terminalKey = cellKey(terminal);
  const goal = cellKey(upper);
  const distance = p => Math.max(upper.y - p.y, Math.abs(p.x - upper.x) + Math.abs(p.z - upper.z));
  for (let i = 0; queue.length && i < 700; i++) {
    queue.sort((a, b) => a.route.length + distance(a.point) - b.route.length - distance(b.point) ||
      distance(a.point) - distance(b.point));
    const { point, route, cuts, supports } = queue.shift();
    if (cellKey(point) === goal) return { route, cuts, supports };
    for (const [dx, dz] of cardinal) for (const dy of [0, 1]) {
      const next = { x: point.x + dx, y: point.y + dy, z: point.z + dz };
      const { x, y, z } = next;
      if (Math.abs(x - upper.x) > 8 || Math.abs(z - upper.z) > 8 || y > upper.y) continue;
      const floor = [x, y - 1, z].join(',');
      const clearance = [[x, y, z].join(','), [x, y + 1, z].join(',')];
      // The controller crosses the lower tread before it reaches the upper one.
      if (dy) clearance.push([point.x, point.y + 2, point.z].join(','));
      if (cuts.has(floor) || clearance.includes(floor) || !canSupport(floor) ||
          clearance.some(key => supports.has(key) || !canClear(key))) continue;
      const nextCuts = new Set([...cuts, ...clearance]), nextSupports = new Set([...supports, floor]);
      const nextKey = cellKey(next);
      if (nextKey === terminalKey || route.some(p => cellKey(p) === nextKey)) continue;
      const key = nextKey + '|' + [...nextCuts].sort().join(';') + '|' + [...nextSupports].sort().join(';');
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ point: next, route: [...route, next], cuts: nextCuts, supports: nextSupports });
    }
  }
  return null;
}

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
  const radius = drifting ? 3 : 5;
  for (let z = -radius; z <= radius; z++) for (let x = -radius; x <= radius; x++) regions.push([x, z]);
  regions.sort(([ax, az], [bx, bz]) => Math.hypot(ax, az) - Math.hypot(bx, bz) || ax - bx || az - bz);
  if (seed === 179) regions.unshift([-3, -9]);
  const refusals = {}, nearestFailures = [];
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
    const shapes = drifting ? DRIFTING_STAIR_SPECS.map(spec => driftingStairBody(layers[1].hub, upper, spec)) :
      rotations.map(stationsFor);
    let survey, probes = 0;
    for (const [shape, stair] of shapes.entries()) {
      const landing = stair[0];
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
      if (!survey) {
        let cursor;
        do {
          survey = surveyUnderworldEntrance(seed, rx, rz, { source, sourceId: generator, biomeAt,
            controller: { stepPlayer, collides }, getPack2State, cursor, limit: 8 });
          cursor = survey.cursor;
          probes += survey.probes;
        } while (cursor);
      }
      if (!survey.plan) {
        refuse('natural-entrance-refused');
        continue;
      }
      const entrance = survey.plan;
      const terminal = stair.at(-1);
      const kept = new Set([...footprint.support, ...entrance.support]);
      const existingCuts = new Set([...cuts, ...entrance.cuts]);
      const connector = connectUpper(terminal, upper, key => {
        const point = coordinates(key), id = world.get(...point);
        return !kept.has(key) && (existingCuts.has(key) || id === BLOCK.AIR ||
          (networkAirAt(seed, ...point) && !unsafe(point, id)));
      }, key => {
        const point = coordinates(key), id = world.get(...point);
        return id !== BLOCK.AIR && !existingCuts.has(key) && !unsafe(point, id);
      });
      if (!connector) {
        refuse('hub-connector-refused');
        continue;
      }
      const joinedCuts = new Set(existingCuts);
      for (const key of connector.cuts) if (world.get(...coordinates(key)) !== BLOCK.AIR) joinedCuts.add(key);
      const supports = new Set([...kept, ...connector.supports]);
      if ([...supports].some(key => joinedCuts.has(key))) {
        refuse('hub-connector-refused');
        continue;
      }
      const hubIndex = stair.length + connector.route.length - 1;
      const joined = [...stair, ...connector.route].map(({ x, y, z }) => ({ x, feet: y, z }));
      joined.push(...entrance.route.slice(1));
      const view = Object.create(world, {
        get: { value(x, y, z) { return joinedCuts.has(`${x},${y},${z}`) ? BLOCK.AIR : world.get(x, y, z); } }
      });
      const up = traverseRetainedDescent(view, joined);
      const down = traverseRetainedDescent(view, joined.toReversed());
      if (!up.ok || !down.ok) {
        refuse('native-route-refused');
        for (const [direction, replay] of [['up', up], ['down', down]]) {
          if (replay.ok) continue;
          const index = direction === 'up' ? replay.reached : joined.length - 1 - replay.reached;
          const segment = index < stair.length ? 'body' : index <= hubIndex ? 'connector' : 'entrance';
          const step = direction === 'up' ? 1 : -1;
          nearestFailures.push({ region: [rx, rz], shape, direction, segment, stations: joined.length,
            reached: replay.reached, reason: replay.reason, from: joined[index - step] ?? null,
            to: joined[index], blockedAt: replay.blockedAt ?? null });
        }
        nearestFailures.sort((a, b) => b.reached / b.stations - a.reached / a.stations);
        nearestFailures.length = Math.min(nearestFailures.length, 6);
        continue;
      }
      const rows = actualGallerySectionCosts(joinedCuts, source.naturalAt);
      const budget = auditGalleryEngineWorkingSet(rows);
      const faceLimit = GALLERY_CONSTRUCTION_LIMITS.faceGrowth;
      outcomes.push({ seed, region: [rx, rz], shape, probes, stations: joined.length, cuts: joinedCuts.size,
        up, down, residentFaces: budget.maxResidentFaces, stagingFaces: budget.maxEditStagedFaces,
        withinFaceLimit: budget.maxEditStagedFaces <= faceLimit });
      if (budget.maxEditStagedFaces <= faceLimit) found++;
    }
    if (found >= 2) break;
  }
  outcomes.push({ seed, refusals, nearestFailures });
  assert.deepEqual(world.save().edits, []);
}
console.log(JSON.stringify({ sourceHead, generator, drifting, outcomes }, null, 2));
