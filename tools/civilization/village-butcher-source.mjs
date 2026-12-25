// Developer source check for registered small Village butchers. It reads the frozen original only: no placement, worker,
// stock or catalog authority. The registry row must agree with every authored cell it names.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { readOriginalButcherFixtures } from '../../src/civilization/original-trade-shop-fixtures.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex'), key = at => at.join(',');
const nativeCellLimit = 3000, supportDepth = 4;

/** The exact stock contract for a registered row, after its counter, courses and fixtures match the original's cells. */
export function villageButcherPlacement(blueprint, row, createTradeFixtureContract) {
  assert.equal(hash(blueprint), row.sourceVersion, 'Changed original butcher');
  assert.deepEqual([blueprint.id, blueprint.category, blueprint.biome, blueprint.extents],
    [row.canonicalId, 'butcher', row.biome, row.extents], 'Foreign original butcher');
  assert.ok(!blueprint.nativeMaterialOverrides?.length);
  const cells = new Map(blueprint.voxels.map(cell => [key([cell.x, cell.y, cell.z]), cell]));
  const floorOf = ([x, y, z]) => cells.get(key([x, y - 1, z]));
  const clear = ([x, y, z]) => floorOf([x, y, z])?.kind === 'floor' && !cells.has(key([x, y, z])) && !cells.has(key([x, y + 1, z]));
  const connected = course => course.slice(1).every((at, i) => at[1] === course[i][1] &&
    Math.abs(at[0] - course[i][0]) + Math.abs(at[2] - course[i][2]) === 1);
  const { route, publicCourse, publicCell, fixtures } = row, station = route.at(-1);
  assert.ok(route.every(clear) && connected(route), 'The butcher course must stay on the authored floor');
  assert.ok([...route, publicCell].every(at => resolveManualFivePackAsset(floorOf(at).material, { orientation: 0 }).numericId === row.floor),
    'The butcher course must keep one authored floor');
  assert.ok(publicCourse.every(clear) && connected(publicCourse) && key(publicCourse.at(-1)) === key(publicCell),
    'The customer course must stay on the authored floor');
  const doors = blueprint.openings.filter(({ type }) => type === 'entrance');
  assert.ok(doors.length === 1 && doors[0].doorSymbol === 'pack2:020' && doors[0].z === 0 &&
    key([doors[0].x, doors[0].y, 0]) === key(publicCourse[0]), 'Expected one exact north door');
  const inside = ([x, , z], uses) => blueprint.rooms.some(({ uses: own, bounds }) => own?.some(use => uses.includes(use)) &&
    bounds && x >= bounds.x0 && x <= bounds.x1 && z >= bounds.z0 && z <= bounds.z1);
  assert.ok(inside(publicCell, ['service-counter']) && inside(station, ['service-counter']) &&
    inside(route[0], ['butcher-workspace', 'cold-storage']), 'The course must join the original stock or work room to its public counter');
  // Counters and trays: the stock choice for every one of them, in the original's order, and nothing invented.
  const stock = readOriginalButcherFixtures(blueprint)?.map(({ at, asset, orientation, variant }) => ({ asset, at, orientation, variant }));
  assert.deepEqual(fixtures.filter(({ asset }) => asset), stock, 'Changed stock butcher fixtures');
  const facing = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  assert.ok(stock.some(({ asset, at: [x, y, z], orientation }) => {
    const [dx, dz] = facing[orientation];
    return asset === 'pack5:086' && key([x + dx, y, z + dz]) === key(publicCell) && key([x - dx, y, z - dz]) === key(station);
  }), 'The worker and customer must face each other across one original counter');
  for (const { at, numericId, orientation } of fixtures.filter(({ asset }) => !asset)) {
    const cell = cells.get(key(at));
    assert.ok(cell?.kind === 'fixture' && (cell.orientation ?? 0) === orientation &&
      resolveManualFivePackAsset(cell.material, { orientation }).numericId === numericId, 'Changed original room fixture');
  }
  const contacts = blueprint.voxels.filter(({ kind }) => kind === 'foundation').length;
  const placement = createTradeFixtureContract(blueprint, { sourceVersion: row.sourceVersion, turns: 0,
    maxFoundationCells: Math.min(nativeCellLimit, contacts * supportDepth) });
  assert.equal(hash(placement), row.placementContractSha256, 'Changed original butcher contract');
  return placement;
}
