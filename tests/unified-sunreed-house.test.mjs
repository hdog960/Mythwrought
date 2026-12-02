import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createBuildingCatalog } from '../src/building-pool/unified/catalog.mjs';
import { loadInheritedBuilding } from '../src/building-pool/unified/source-loader.mjs';
import { validateBlueprint } from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {
  planManualFivePackBlueprint, resolveManualFivePackAsset,
} from '../src/builder-assets/manual-five-pack.mjs';
import { BODY_HEIGHT, BODY_RADIUS } from '../src/voxel.mjs';
import {
  auditHearthsLintels, hearthsDeckDistances,
} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {
  hearthsDoorBoxes, hearthsDoorCrossing, transitionHearthsDoor,
} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import {
  buildSunreedWindbreakHouse, buildSunreedWindbreakDoorOverlay,
} from '../src/building-pool/unified/sunreed-windbreak-house.mjs';

test('Sunreed is an original desert house with seven connected rooms and genuine exterior voids', () => {
  const building = buildSunreedWindbreakHouse();
  validateBlueprint(building);
  assert.equal(building.id, 'r1:house:desert:small:020');
  assert.equal(building.placements.length, 3621);
  assert.equal(building.walkable.length, 477);
  assert.equal(building.rooms.length, 7);
  assert.equal(building.portals.length, 8);
  const { exteriorNotches, outdoorCourtyard } = building.architecturalIdentity;
  assert.equal(exteriorNotches.length, 3);
  const isIn = ([x, , z], [minX, minZ, maxX, maxZ]) =>
    x >= minX && x <= maxX && z >= minZ && z <= maxZ;
  assert.ok(building.placements.every(cell => !exteriorNotches.some(notch => isIn(cell.at, notch))));
  const court = building.placements.filter(cell => isIn(cell.at, outdoorCourtyard));
  assert.equal(court.filter(cell => cell.role === 'foundation').length, 30);
  assert.ok(court.every(cell => cell.role !== 'roof' && cell.role !== 'support'));
});

test('Sunreed authored roofs have immediate Pack3 contact and paired door states use actual Pack2 geometry', () => {
  const overlay = buildSunreedWindbreakDoorOverlay();
  const cells = new Map(overlay.original.placements.map(cell => [cell.at.join(','), cell]));
  const roofAsset = resolveManualFivePackAsset('pack3:024', { orientation: 'north' });
  assert.ok(roofAsset.collisionBoxes.some(box => box[1] === 0 && box[3] > box[0] && box[5] > box[2]));
  const wallAsset = resolveManualFivePackAsset('pack5:080', {
    orientation: 'north', variant: 'hearth-running-bond',
  });
  assert.deepEqual(wallAsset.collisionBoxes, [[0, 0, 0, 1, 1, 1]]);
  let roofContacts = 0;
  for (const cell of overlay.original.placements) {
    if (cell.role === 'roof') {
      const [x, y, z] = cell.at;
      const backing = cells.get([x, y - 1, z].join(','));
      assert.ok(backing.role === 'support' && backing.asset === 'live:wood' ||
        backing.role === 'wall' && backing.asset === wallAsset.symbol && backing.variant === wallAsset.variant);
      roofContacts++;
    }
    if (cell.asset.startsWith('pack5:')) assert.ok(cell.variant);
  }
  assert.equal(roofContacts, 724);
  assert.equal(overlay.doors.length, 8);
  assert.equal(overlay.restoredJambs.length, 8);

  const lintels = auditHearthsLintels(overlay);
  assert.equal(lintels.length, 21);
  assert.ok(lintels.every(({ lintel, left, right }) => lintel && left && right));
  const deck = hearthsDeckDistances(overlay.staticPlacements);
  assert.equal(deck.deck, 724);
  assert.equal(deck.max, 4);
  assert.equal(deck.beyond5, 0);

  for (const door of overlay.doors) {
    const body = hearthsDoorCrossing(door);
    assert.equal(transitionHearthsDoor(door, true, [body]).reason, 'occupied-destination');
    const closed = transitionHearthsDoor(door, true);
    assert.equal(closed.ok, true);
    assert.equal(closed.open, false);
    assert.equal(closed.panels.length, 2);
    assert.equal(transitionHearthsDoor(door, false).open, true);
  }
});


test('the original house is registered for versioned development retrieval', async () => {
  const docs = new URL('../docs/building-pool/unified/', import.meta.url);
  const readJson = async name => JSON.parse(await readFile(new URL(name, docs)));
  const ledger = await readJson('ownership-ledger.json');
  const authoring = await readJson('authored-sunreed.json');
  const [descriptor] = authoring.rows;
  const catalog = createBuildingCatalog(ledger, {
    sources: authoring.rows, loadSource: loadInheritedBuilding,
  });
  const building = await catalog.inspectBlueprint(descriptor.canonicalId, descriptor.version);
  const version = createHash('sha256').update(JSON.stringify(building)).digest('hex');
  assert.equal(version, descriptor.version);
  assert.equal(catalog.get(building.id).disposition, 'provisional');
  assert.equal(await catalog.loadBlueprint(building.id, { settlement: 'village' }), null);
});

test('the kitchen successor mounts the Pack4 fixture against a full partition with clear door sweeps', async () => {
  const { buildSunreedKitchenMount, buildSunreedKitchenDoorOverlay } =
    await import('../src/building-pool/unified/sunreed-kitchen-mount.mjs');
  const original = buildSunreedWindbreakHouse();
  const successor = buildSunreedKitchenMount();
  assert.equal(successor.id, original.id);
  assert.equal(successor.placements.length, original.placements.length);
  assert.equal(successor.walkable.length, original.walkable.length);
  assert.deepEqual(successor.portals, original.portals);
  assert.deepEqual(successor.rooms, original.rooms);
  const fixture = successor.placements.find(cell => cell.asset === 'pack4:064');
  const previous = original.placements.find(cell => cell.asset === fixture.asset);
  assert.deepEqual(previous.at, [28, 1, 4]);
  assert.deepEqual(fixture.at, [25, 1, 8]);

  const shape = resolveManualFivePackAsset(fixture.asset, { orientation: fixture.orientation });
  assert.equal(shape.supportPolicy, 'wall-face');
  assert.deepEqual(shape.supportOffsets, [[0, 0, 1]]);
  const support = fixture.at.map((value, axis) => value + shape.supportOffsets[0][axis]);
  const partition = successor.placements.find(cell => cell.at.every((value, axis) => value === support[axis]));
  assert.equal(partition.role, 'partition');
  assert.deepEqual(resolveManualFivePackAsset(partition.asset, {
    orientation: partition.orientation, variant: partition.variant,
  }).collisionBoxes, [[0, 0, 0, 1, 1, 1]]);
  assert.ok(shape.collisionBoxes.some(([x0, y0, , x1, y1, z1]) => z1 === 1 && x1 > x0 && y1 > y0));

  const overlay = buildSunreedKitchenDoorOverlay();
  assert.equal(overlay.doors.length, 8);
  assert.ok(auditHearthsLintels(overlay).every(({ lintel, left, right }) => lintel && left && right));
});

test('Sunreed successor source collision clears all authored walk positions and has no mixed overlaps', async () => {
  const { buildSunreedKitchenDoorOverlay } = await import('../src/building-pool/unified/sunreed-kitchen-mount.mjs');
  const overlay = buildSunreedKitchenDoorOverlay();
  const live = overlay.staticPlacements.filter(cell => cell.asset.startsWith('live:'));
  const liveContacts = new Map(live.map(cell => [cell.at.join(','), cell]));
  const packed = planManualFivePackBlueprint(overlay.staticPlacements.filter(cell => cell.asset.startsWith('pack')));
  assert.equal(packed.instances, 1437);
  assert.equal(packed.physicalAssets.reduce((sum, asset) => sum + asset.selection.length, 0), 34192);
  assert.equal(packed.physicalAssets.reduce((sum, asset) => sum + asset.collision.length, 0), 5974);
  for (const support of packed.unresolvedSupports) {
    assert.equal(support.reason, 'requires-certified-world-support');
    assert.equal(liveContacts.get(support.at.join(','))?.occupancy.kind, 'full-cell');
  }
  assert.equal(packed.unresolvedSupports.length, 6);

  const cells = new Map();
  const overlaps = (a, b) => [0, 1, 2].every(i =>
    Math.min(a[i + 3], b[i + 3]) - Math.max(a[i], b[i]) > 1e-8);
  function indexBox(owner, box) {
    for (let x = Math.floor(box[0]); x < Math.ceil(box[3]); x++) {
      for (let y = Math.floor(box[1]); y < Math.ceil(box[4]); y++) {
        for (let z = Math.floor(box[2]); z < Math.ceil(box[5]); z++) {
          const key = [x, y, z].join(',');
          const bucket = cells.get(key) ?? [];
          assert.ok(bucket.every(previous => previous.owner === owner || !overlaps(previous.box, box)),
            `Physical collision overlap at ${key}`);
          bucket.push({ owner, box });
          cells.set(key, bucket);
        }
      }
    }
  }
  for (const asset of packed.physicalAssets) {
    for (const box of asset.collision) indexBox(asset.at.join(','), box);
  }
  for (const cell of live) {
    assert.equal(cell.occupancy.kind, 'full-cell');
    const [x, y, z] = cell.at;
    indexBox(cell.at.join(','), [x, y, z, x + 1, y + 1, z + 1]);
  }
  for (const door of overlay.doors) {
    for (const box of hearthsDoorBoxes(door, true)) indexBox(door.id, box);
  }

  const portals = new Map(overlay.doors.map(door => [door.portalAt.join(','), door]));
  for (const [x, y, z] of overlay.original.walkable) {
    const portal = portals.get([x, y, z].join(','));
    const body = portal ? hearthsDoorCrossing(portal) : [
      x + 0.5 - BODY_RADIUS, y, z + 0.5 - BODY_RADIUS,
      x + 0.5 + BODY_RADIUS, y + BODY_HEIGHT, z + 0.5 + BODY_RADIUS,
    ];
    for (let height = Math.floor(body[1]); height < Math.ceil(body[4]); height++) {
      assert.ok((cells.get([x, height, z].join(',')) ?? []).every(({ box }) => !overlaps(box, body)),
        `Blocked authored walk position ${[x, y, z].join(',')}`);
    }
  }
  assert.equal(overlay.original.walkable.length, 477);
});
