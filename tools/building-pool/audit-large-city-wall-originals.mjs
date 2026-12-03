import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { buildFrostlineCityWall, buildMossarchCityWall, buildSunrackCityWall }
  from '../../src/building-pool/unified/session58-medium-walls.mjs';
import { buildReedcrossCityWall, buildShalegateCityWall } from '../../src/building-pool/unified/regional-city-walls.mjs';
import { buildAlderrootGreenwall, buildDuneclaspFreightCircuit } from '../../src/building-pool/unified/large-city-wall-originals.mjs';
import { ASSET_CATALOG } from '../../src/building-pool/roadmap-3b/assets.mjs';
import { validateBlueprint } from '../../src/building-pool/roadmap-3b/contract.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../../src/voxel.mjs';

const key = (...at) => at.join(',');
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const axes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const eps = 1e-6;
const digest = blueprint => createHash('sha256').update(JSON.stringify(blueprint)).digest('hex');
const stairs = resolveManualFivePackAsset('pack2:017', { orientation: 0 });
const lantern = resolveManualFivePackAsset('pack4:035', { orientation: 0 });
assert.deepEqual(stairs.collisionBoxes, [[0, 0, 0, 1, .5, 1], [0, .5, .5, 1, 1, 1]]);

function audit(blueprint) {
  const contract = validateBlueprint(blueprint, ASSET_CATALOG);
  const { envelope: { width, depth }, navigation, fortification } = blueprint;
  const cells = blueprint.modules.flatMap(group => group.cells);
  const occupied = new Map(cells.map(cell => [key(...cell.slice(0, 3)), cell]));
  assert.equal(occupied.size, cells.length);
  assert.equal(contract.cellCount, cells.length);
  const asset = (...at) => occupied.get(key(...at))?.[3];
  const full = (...at) => ['builtin:stone', 'builtin:wood'].includes(asset(...at));
  const node = new Map(navigation.nodes.map(n => [n.id, n]));
  let levelLaneCells = 0;
  for (const edge of navigation.edges.filter(row => row.kind === 'level')) {
    const a = node.get(edge.from);
    const b = node.get(edge.to);
    assert.ok(a.y === b.y && (a.x === b.x || a.z === b.z));
    for (let x = Math.min(a.x, b.x); x < Math.max(a.x, b.x) + 2; x++) {
      for (let z = Math.min(a.z, b.z); z <= Math.max(a.z, b.z); z++) {
        const deck = asset(x, a.y - 1, z);
        assert.ok(full(x, a.y - 1, z) || (deck === 'pack2:017' && edge.from.includes('-step-')),
          `Unsupported ${edge.from} to ${edge.to} at ${key(x, a.y - 1, z)}`);
        for (let y = a.y; y < a.y + 3; y++) assert.ok(!asset(x, y, z), 'Level lane obstruction');
        levelLaneCells++;
      }
    }
  }

  let bodyChecks = 0;
  function clear([x, y, z]) {
    bodyChecks++;
    const min = [x - BODY_RADIUS, y, z - BODY_RADIUS];
    const max = [x + BODY_RADIUS, y + BODY_HEIGHT, z + BODY_RADIUS];
    for (let a = Math.floor(min[0]); a <= Math.floor(max[0] - eps); a++) {
      for (let b = Math.floor(min[1]); b <= Math.floor(max[1] - eps); b++) {
        for (let c = Math.floor(min[2]); c <= Math.floor(max[2] - eps); c++) {
          const ref = asset(a, b, c);
          if (!ref) continue;
          const local = ref === 'pack2:017' ? stairs.collisionBoxes : ref === 'pack4:035' ? lantern.collisionBoxes : [[0, 0, 0, 1, 1, 1]];
          const offset = [a, b, c];
          if (local.some(box => offset.every((delta, axis) => Math.min(max[axis], delta + box[axis + 3]) -
              Math.max(min[axis], delta + box[axis]) > eps))) return false;
        }
      }
    }
    return true;
  }
  function segment(from, to) {
    for (let index = 0; index <= 10; index++) {
      const at = from.map((value, axis) => value + (to[axis] - value) * index / 10);
      if (!clear(at)) return false;
    }
    return true;
  }

  let checkedStairCells = 0;
  for (const run of fortification.stairRuns) {
    for (let i = 0; i < run.rise; i++) {
      const z = run.firstZ + i;
      const y = 1 + i;
      for (let x = run.x; x < run.x + run.width; x++) {
        assert.equal(asset(x, y, z), 'pack2:017');
        assert.ok(full(x, y - 1, z));
        const steps = [
          [x + .5, y, z - .31], [x + .5, y + .5, z - .31], [x + .5, y + .5, z + .19],
          [x + .5, y + 1, z + .19], [x + .5, y + 1, z + .69],
        ];
        if (i === run.rise - 1) steps.push([x + .5, y + 1, z + 1.5]);
        assert.ok(steps.slice(1).every((to, index) => segment(steps[index], to)),
          `Player envelope blocked on physical stair ${key(x, y, z)}`);
        checkedStairCells++;
      }
    }
  }

  for (const excluded of fortification.stairRuns.keys()) {
    const blocked = `ascent-${excluded}`;
    const remaining = new Map(navigation.nodes.filter(n => !n.id.startsWith(blocked)).map(n => [n.id, []]));
    for (const { from, to } of navigation.edges) {
      if (!remaining.has(from) || !remaining.has(to)) continue;
      remaining.get(from).push(to);
      remaining.get(to).push(from);
    }
    const reachable = new Set([navigation.entry]);
    const queue = [navigation.entry];
    for (const from of queue) {
      for (const to of remaining.get(from)) {
        if (reachable.has(to)) continue;
        reachable.add(to);
        queue.push(to);
      }
    }
    assert.ok(navigation.nodes.filter(n => n.id.startsWith('perimeter-')).every(n => reachable.has(n.id)));
    assert.ok(blueprint.spaces.filter(s => s.kind === 'provision-hall' || s.kind === 'covered-sentry')
      .every(s => reachable.has(s.accessNode)));
  }

  function groundFlood(closed) {
    const stride = width + 2;
    const visited = new Uint8Array((depth + 2) * stride);
    const start = stride + 1;
    const queue = [start];
    visited[start] = 1;
    for (const position of queue) {
      const x = position % stride - 1;
      const z = Math.floor(position / stride) - 1;
      for (const [dx, dz] of directions) {
        const a = x + dx;
        const b = z + dz;
        if (a < -1 || a > width || b < -1 || b > depth) continue;
        const index = (b + 1) * stride + a + 1;
        if (visited[index] || asset(a, 2, b) ||
          (closed && b === 6 && fortification.gateIndices.some(gate => a >= gate && a < gate + 2))) continue;
        visited[index] = 1;
        queue.push(index);
      }
    }
    const [x, z] = fortification.interiorWitness;
    return { interiorReachable: visited[(z + 1) * stride + x + 1] === 1, visited: queue.length };
  }
  const openPerimeter = groundFlood(false);
  const sealedPerimeter = groundFlood(true);
  assert.equal(openPerimeter.interiorReachable, true);
  assert.equal(sealedPerimeter.interiorReachable, false);

  const components = new Set([key(...cells[0].slice(0, 3))]);
  const componentQueue = [cells[0]];
  for (const [x, y, z] of componentQueue) {
    for (const [dx, dy, dz] of axes) {
      const at = key(x + dx, y + dy, z + dz);
      if (components.has(at) || !occupied.has(at)) continue;
      components.add(at);
      componentQueue.push(occupied.get(at));
    }
  }
  assert.equal(components.size, cells.length, 'Disconnected authored structure');
  const roofCells = blueprint.modules.find(group => group.role === 'roof').cells;
  const roofMask = new Set(roofCells.map(([x, y, z]) => key(x, y, z)));
  const roofQueue = roofCells.filter(([x, y, z]) => full(x, y - 1, z));
  const distances = new Map(roofQueue.map(([x, y, z]) => [key(x, y, z), 0]));
  for (const [x, y, z] of roofQueue) {
    const distance = distances.get(key(x, y, z));
    for (const [dx, dz] of directions) {
      const next = [x + dx, y, z + dz];
      const at = key(...next);
      if (distances.has(at) || !roofMask.has(at)) continue;
      roofQueue.push(next);
      distances.set(at, distance + 1);
    }
  }
  assert.equal(distances.size, roofCells.length);
  const maxRoofBearingDistance = Math.max(...distances.values());
  assert.ok(maxRoofBearingDistance <= 5, `Roof backing reached ${maxRoofBearingDistance} at ${[...distances].find(([, steps]) => steps === maxRoofBearingDistance)?.[0]}`);
  assert.ok(blueprint.modules.find(group => group.role === 'furnishing').cells.every(([x, y, z]) => full(x, y - 1, z)));
  return {
    canonicalId: blueprint.id, version: digest(blueprint), cells: cells.length, spaces: blueprint.spaces.length,
    routeNodes: navigation.nodes.length, routeEdges: navigation.edges.length, levelLaneCells,
    checkedStairCells, exactStairBodyChecks: bodyChecks, independentStairRuns: fortification.stairRuns.length,
    openPerimeter, sealedPerimeter, directlyConnectedCells: components.size,
    roofCells: roofCells.length, maxRoofBearingDistance,
  };
}

const released = process.argv.includes('--session58');
const regional = process.argv.includes('--regional');
const walls = released ? [buildSunrackCityWall, buildMossarchCityWall, buildFrostlineCityWall] : regional ? [buildShalegateCityWall, buildReedcrossCityWall] : [buildDuneclaspFreightCircuit, buildAlderrootGreenwall];
const rows = walls.map(make => audit(make()));
const contents = JSON.stringify({
  scope: 'Source schema and geometry, supported passage cells, exact Pack2 horizontal/vertical stair envelopes and independent alternate routes. Sealed-perimeter flood uses a virtual gate occupancy stencil.',
  rows,
}, null, 2) + '\n';
const filename = released ? 'session58-medium-walls-physical' : regional ? 'regional-city-wall-physical' : 'large-city-wall-physical';
const output = new URL(`../../docs/building-pool/unified/qualification/${filename}.json`, import.meta.url);
if (process.argv.includes('--check')) assert.equal(contents, await readFile(output, 'utf8'));
else await writeFile(output, contents);
for (const row of rows) console.log(`${row.canonicalId}: ${row.cells} connected placements and ${row.checkedStairCells} clear physical stairs`);
