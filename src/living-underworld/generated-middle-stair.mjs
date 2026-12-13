import { compileGalleryConstructionFootprint } from './combined-stair-footprints.mjs';
import { surveyUnderworldEntrance } from './ordinary-surface-entrance.mjs';
import { isCandidateGeologyMaterial } from './protected-entrance-envelope.mjs';
import { traverseRetainedDescent } from './retained-switchback-descent-route.mjs';
import { networkAirAt, planUnderworldRegion } from './worldwide-network.mjs';
import { DRIFTING_STAIR_QUARTER_TURNS, DRIFTING_STAIR_SPECS, driftingStairBody, turnDriftingStairSpec } from './drifting-stair-shape.mjs';
import { stepPlayer } from '../physics.mjs';
import { BLOCK, collides } from '../voxel.mjs';

const coordinates = key => key.split(',').map(Number);
const cardinal = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const rotatedStairSpecs = [...DRIFTING_STAIR_SPECS, ...DRIFTING_STAIR_QUARTER_TURNS.flatMap(turn =>
  DRIFTING_STAIR_SPECS.map(spec => turnDriftingStairSpec(spec, turn)))];

const cellKey = ({ x, y, z }) => [x, y, z].join(',');

function enqueueConnector(queue, entry, earlier) {
  let index = queue.length;
  queue.push(entry);
  while (index > 0) {
    const parent = (index - 1) >> 1;
    if (earlier(entry, queue[parent]) >= 0) break;
    queue[index] = queue[parent];
    index = parent;
  }
  queue[index] = entry;
}

function takeConnector(queue, earlier) {
  const first = queue[0], tail = queue.pop();
  if (!queue.length) return first;
  let index = 0;
  while (2 * index + 1 < queue.length) {
    let child = 2 * index + 1;
    if (child + 1 < queue.length && earlier(queue[child + 1], queue[child]) < 0) child++;
    if (earlier(queue[child], tail) >= 0) break;
    queue[index] = queue[child];
    index = child;
  }
  queue[index] = tail;
  return first;
}

export function connectSupportedStair(terminal, upper, canClear, canSupport) {
  const terminalKey = cellKey(terminal);
  const goal = cellKey(upper);
  const distance = p => Math.max(upper.y - p.y, Math.abs(p.x - upper.x) + Math.abs(p.z - upper.z));
  const initialDistance = distance(terminal);
  const queue = [{ point: terminal, route: [], cuts: new Set(), supports: new Set(),
    priority: initialDistance, distance: initialDistance, order: 0 }];
  const seen = new Set(), clearanceReads = new Map(), supportReads = new Map();
  const earlier = (a, b) => a.priority - b.priority || a.distance - b.distance || a.order - b.order;
  const allowed = (cache, read, key) => {
    if (!cache.has(key)) cache.set(key, read(key));
    return cache.get(key);
  };
  let sequence = 0;
  for (let i = 0; queue.length && i < 700; i++) {
    const { point, route, cuts, supports } = takeConnector(queue, earlier);
    if (cellKey(point) === goal) return { route, cuts, supports };
    for (const [dx, dz] of cardinal) for (const dy of [0, 1]) {
      const next = { x: point.x + dx, y: point.y + dy, z: point.z + dz };
      const { x, y, z } = next;
      if (Math.abs(x - upper.x) > 8 || Math.abs(z - upper.z) > 8 || y > upper.y) continue;
      const floor = [x, y - 1, z].join(',');
      const clearance = [[x, y, z].join(','), [x, y + 1, z].join(',')];
      // The controller crosses the lower tread before it reaches the upper one.
      if (dy) clearance.push([point.x, point.y + 2, point.z].join(','));
      if (cuts.has(floor) || clearance.includes(floor) || !allowed(supportReads, canSupport, floor) ||
          clearance.some(key => supports.has(key) || !allowed(clearanceReads, canClear, key))) continue;
      const nextCuts = new Set([...cuts, ...clearance]), nextSupports = new Set([...supports, floor]);
      const nextKey = cellKey(next);
      if (nextKey === terminalKey || route.some(p => cellKey(p) === nextKey)) continue;
      const key = nextKey + '|' + [...nextCuts].sort().join(';') + '|' + [...nextSupports].sort().join(';');
      if (seen.has(key)) continue;
      seen.add(key);
      const remaining = distance(next);
      enqueueConnector(queue, { point: next, route: [...route, next], cuts: nextCuts, supports: nextSupports,
        priority: route.length + 1 + remaining, distance: remaining, order: ++sequence }, earlier);
    }
  }
  return null;
}


// Qualify a region against the receiving world's own blocks and movement.
// Candidate cuts are returned for staging by the caller after its mesh gate.
export function planGeneratedMiddleStairs(world, rx, rz, { source, sourceId, biomeAt, getPack2State, buildShapes, allowRotations = false }){
  const { seed } = world;
  const { layers } = planUnderworldRegion(seed, rx, rz);
  const upper = layers[0].hub, middle = layers[1].room;
  const specs = allowRotations ? rotatedStairSpecs : DRIFTING_STAIR_SPECS;
  const shapes = buildShapes ? buildShapes(upper) : specs.map(spec => driftingStairBody(layers[1].hub, upper, spec));
  const refusals = {}, nearestFailures = [], candidates = [];
  function refuse(reason) {
    refusals[reason] = (refusals[reason] ?? 0) + 1;
  }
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
        survey = surveyUnderworldEntrance(seed, rx, rz, { source, sourceId, biomeAt,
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
    const connector = connectSupportedStair(terminal, upper, key => {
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
        nearestFailures.push({ shape, direction, segment, stations: joined.length,
          reached: replay.reached, reason: replay.reason, from: joined[index - step] ?? null,
          to: joined[index], blockedAt: replay.blockedAt ?? null });
      }
      nearestFailures.sort((a, b) => b.reached / b.stations - a.reached / a.stations);
      nearestFailures.length = Math.min(nearestFailures.length, 6);
      continue;
    }
    candidates.push({ shape, probes, route: joined, cuts: joinedCuts, supports,
      openings: entrance.openings, up, down });
  }
  return { candidates, refusals, nearestFailures };
}
