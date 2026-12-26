// Bind an exact paired-door Village bakery to its original cells. No site or admission authority.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { getCivicInterior } from '../../src/block-packs/pack-5/civic-interiors.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const key = point => point.join(',');
const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const variants = { 'pack5:086': 'ledger-service', 'pack5:087': 'stepped-market-tray', 'pack5:090': 'ashstone-bake-oven',
  'pack5:091': 'cartographers-oak-desk' };

export function villageBakeryPlacement(blueprint, row, createTradeFixtureContract, createPlacementContract) {
  assert.equal(hash(blueprint), row.sourceVersion, 'Changed original bakery');
  assert.deepEqual([blueprint.id, blueprint.category, blueprint.biome, blueprint.extents, row.occupation, row.turns],
    [row.canonicalId, 'bakery', row.biome, row.extents, 'baker', 0]);
  assert.ok(!blueprint.nativeMaterialOverrides?.length);
  const cells = new Map(blueprint.voxels.map(cell => [key([cell.x, cell.y, cell.z]), cell]));
  assert.equal(cells.size, blueprint.voxels.length, 'Repeated original cell');
  const { route, paired, publicCell, fixtures } = row;
  const { x: width, y: height, z: depth } = row.extents;
  assert.deepEqual(row.contractDimensions, [width, height, depth]);
  const inside = ([x, , z], use) => blueprint.rooms.some(({ uses, bounds }) => uses?.includes(use) &&
    bounds && x >= bounds.x0 && x <= bounds.x1 && z >= bounds.z0 && z <= bounds.z1);
  const clear = ([x, y, z]) => {
    const floor = cells.get(key([x, y - 1, z]));
    return floor?.kind === 'floor' && resolveManualFivePackAsset(floor.material, { orientation: 0 }).numericId === row.floor &&
      !cells.has(key([x, y, z])) && !cells.has(key([x, y + 1, z]));
  };
  const course = points => points.length > 1 && points.every(clear) && points.slice(1).every(([x, y, z], index) =>
    y === points[index][1] && Math.abs(x - points[index][0]) + Math.abs(z - points[index][2]) === 1);
  assert.ok(course(route) && inside(route[0], 'food-preparation') && inside(route.at(-1), 'service-counter') &&
    inside(publicCell, 'service-counter'), 'Baker must move between the original preparation room and staffed counter');

  // The original doors are recessed. Both leaves must open across empty columns to the same outer edge.
  const doors = blueprint.openings.filter(o => o.type === 'entrance' || o.doorSymbol === 'pack2:020');
  assert.ok(doors.length === 2 && doors.every(o => o.type === 'entrance' && o.doorSymbol === 'pack2:020' && o.clearHeightCells >= 2));
  const [a, b] = doors;
  const facing = a.x === b.x ? 'west' : 'north';
  assert.ok(a.y === b.y && Math.abs(a.x - b.x) + Math.abs(a.z - b.z) === 1 &&
    doors.every(o => !o.intendedFacing || o.intendedFacing === facing), 'Expected adjacent original front doors');
  const entrances = doors.map(({ x, y, z }) => ({ at: [x, y, z], facing, road: true }));
  assert.deepEqual(paired.entrances, entrances);
  assert.deepEqual(paired.doors, entrances.map(({ at }) => ({ at, facing, external: true })));
  assert.equal(paired.publicCourses.length, 2);
  assert.equal(paired.corridors.length, 2);
  for (const [index, { at: entry }] of entrances.entries()) {
    const [x, , z] = entry, north = facing === 'north';
    const clearSourceColumns = Array.from({ length: north ? z : x }, (_, i) => north ? [x, z - 1 - i] : [x - 1 - i, z]);
    const boundaryExit = north ? [x, -1] : [-1, z];
    assert.deepEqual(paired.corridors[index], { entry, facing, clearSourceColumns, boundaryExit });
    assert.ok(clearSourceColumns.every(([px, pz]) => !blueprint.voxels.some(v => v.x === px && v.z === pz)), 'Blocked original frontage');
    const path = paired.publicCourses[index];
    assert.deepEqual([path.entry, path.facing, path.route[0], path.route.at(-1)], [entry, facing, entry, publicCell]);
    assert.ok(course(path.route), 'Customer must reach the bakery counter from each original door');
  }
  assert.deepEqual(row.publicCourse, paired.publicCourses[0].route);

  const remaining = new Set(blueprint.voxels.filter(v => v.kind === 'fixture').map(v => key([v.x, v.y, v.z])));
  const seen = new Set();
  for (const fixture of fixtures) {
    const { at, orientation, asset, variant, numericId } = fixture, v = cells.get(key(at));
    assert.ok(v && !seen.has(key(at)) && (v.kind === 'fixture' || v.kind === 'decor') &&
      Number.isInteger(orientation) && orientation >= 0 && orientation < 4, 'Changed bakery fixture');
    seen.add(key(at));
    remaining.delete(key(at));
    if (asset?.startsWith('pack5:')) {
      assert.ok(v.kind === 'fixture' && asset === v.material && variants[asset] === variant && variant &&
        (v.physicalVariant === undefined || v.physicalVariant === variant) &&
        (v.orientation === undefined || v.orientation === orientation), 'Changed stock bakery furnishing');
      const shape = resolveManualFivePackAsset(asset, { orientation, variant });
      assert.equal(shape.sourcePack, 5);
      if (asset === 'pack5:091') {
        assert.ok(blueprint.id === 'r2:bakery:desert:small:03' && v.role === 'food-preparation' &&
          inside(at, v.role) && orientation === 0 && ['7,2,18', '26,2,18'].includes(key(at)), 'Changed original preparation desk');
        const desk = getCivicInterior(asset, variant);
        assert.deepEqual([desk.inventory, desk.trade, desk.interaction, desk.magic], [false, false, false, false]);
        assert.deepEqual(shape.occupiedOffsets, [[0, 0, 0]]);
        assert.deepEqual(shape.supportOffsets, [[0, -1, 0]]);
        assert.equal(cells.get(key([at[0], at[1] - 1, at[2]]))?.kind, 'floor');
      }
    } else {
      assert.ok(v.material.startsWith('pack4:') && (!asset || asset === v.material) && (v.orientation ?? 0) === orientation &&
        resolveManualFivePackAsset(v.material, { orientation }).numericId === numericId, 'Changed original manual fixture');
    }
  }
  assert.equal(remaining.size, 0, 'Missing bakery fixture');
  assert.ok(fixtures.some(f => f.asset === 'pack5:090' && inside(f.at, 'oven')), 'Missing original bake oven');
  assert.ok(fixtures.some(({ asset, at: [x, y, z], orientation }) => {
    const [dx, dz] = directions[orientation];
    return asset === 'pack5:086' && key([x + dx, y, z + dz]) === key(publicCell) &&
      key([x - dx, y, z - dz]) === key(route.at(-1));
  }), 'Baker and customer must meet across an original service counter');

  const contacts = blueprint.voxels.filter(v => v.kind === 'foundation').length;
  const stock = createTradeFixtureContract(blueprint, { sourceVersion: row.sourceVersion, turns: 0,
    maxFoundationCells: Math.min(3000, contacts * 4) });
  const placement = createPlacementContract({ ...stock, entrances });
  assert.equal(hash(placement), row.placementContractSha256, 'Changed original bakery contract');
  return placement;
}
