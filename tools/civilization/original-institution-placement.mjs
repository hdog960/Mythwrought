import assert from 'node:assert/strict';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { collides, worldKey } from '../../src/voxel.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';

const directions = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };

export function prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract) {
  const { entries, materials, placement, overlay, publicApproach } = originalInstitutionPlacement(blueprint, sourceVersion);
  return { entries, materials, contract: createPlacementContract(placement), overlay, publicApproach };
}

export function verifyOriginalInstitution(world, blueprint, { entries, materials, overlay, publicApproach }, plan, doorCrossing) {
  const { at, playerAt } = housePositions(overlay, plan);
  if (publicApproach.length > 1) {
    const route = publicApproach.map(local => {
      const [x, feet, z] = at(local);
      return { x, feet, z };
    });
    const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ reason: 'original-civic-forecourt', forward, reverse }));
  }
  const fixtureMaterials = new Map(materials.map(material => [material.ref, material]));
  const fixtures = overlay.staticPlacements.filter(({ asset }) => fixtureMaterials.has(asset))
    .map(({ at: position, asset, orientation }) => {
      const { numericId: id, pack } = fixtureMaterials.get(asset);
      return { at: at(position), id, ...(pack === 2 && { rotation: (Object.keys(directions).indexOf(orientation) + plan.turns) % 4 }) };
    });
  for (const fixture of fixtures) {
    if (fixture.rotation === undefined) assert.equal(world.manual14Layer.get(fixture.at)?.numericId, fixture.id);
    else {
      assert.equal(world.get(...fixture.at), fixture.id);
      assert.equal(world.getPack2State(...fixture.at)?.rotation, fixture.rotation);
    }
  }
  if (blueprint.schema === 'mythwrought.building-pool.roadmap-4.v1' &&
      (blueprint.type === 'civic-hall' || blueprint.type === 'castle-palace'))
    return { rooms: verifyCivicGallery(world, blueprint, playerAt, entries[0].at), fixtures };

  const originalRoutes = new Set(blueprint.navigation.map(({ at }) => at.join(',')));
  const queue = [entries[0].at];
  const pathByPosition = new Map([[queue[0].join(','), null]]);
  for (let index = 0; index < queue.length; index++) {
    const [x, y, z] = queue[index];
    for (const [dx, dz] of Object.values(directions)) {
      const next = [x + dx, y, z + dz], key = next.join(',');
      if (!originalRoutes.has(key) || pathByPosition.has(key)) continue;
      pathByPosition.set(key, queue[index]);
      queue.push(next);
    }
  }

  const doors = new Map(overlay.doors.map(door => [door.portalAt.join(','), door]));
  const rooms = blueprint.spaces.map(({ kind, access }) => {
    assert.ok(pathByPosition.has(access.join(',')), kind + ' lacks its original navigation route');
    const route = [];
    for (let current = access; current; current = pathByPosition.get(current.join(','))) {
      const door = doors.get(current.join(','));
      const box = door && doorCrossing(door);
      const point = box ? [(box[0] + box[3]) / 2, box[1], (box[2] + box[5]) / 2] :
        [current[0] + .5, current[1], current[2] + .5];
      const [x, feet, z] = playerAt(point);
      route.push({ x: x - .5, feet, z: z - .5 });
    }
    const forward = traverseRetainedDescent(world, route.toReversed());
    const reverse = traverseRetainedDescent(world, route);
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ kind, forward, reverse }));
    return { kind, entranceToRoom: route.length, forward: forward.reached, reverse: reverse.reached };
  });
  return { rooms, fixtures };
}

// Gallery paths share thousands of integer voxel reads across movement
// frames. Reuse only block IDs during this synchronous, read-only walk.
// Shape, water, door state and every overlay collision are still live. The
// next cold mount always starts from an empty cache.
function verifyCivicGallery(world, blueprint, playerAt, entrance) {
  const source=createMobSourceRevision(world), initial=source(), get=world.get;
  const ids=new Map();
  const reader={
    get(x,y,z) {
      const k=worldKey(x,y,z);
      if(!ids.has(k))ids.set(k,get.call(world,x,y,z));
      return ids.get(k);
    },
    getPack2State: world.getPack2State?.bind(world),
    rotationAt: world.rotationAt?.bind(world),
    pack3Runtime: world.pack3Runtime,
    manual14Collision: world.manual14Collision?.bind(world),
    pack5Collision: world.pack5Collision?.bind(world),
    stagedNonblockCollision: world.stagedNonblockCollision?.bind(world),
  };
  const rooms=walkCivicGallery(reader,blueprint,playerAt,entrance);
  assert.ok(source()===initial&&get===world.get,'Changed mounted gallery');
  return rooms;
}

function walkCivicGallery(world, blueprint, playerAt, entrance) {
  const navigation = new Map(blueprint.navigation.flatMap(({ at, mode }) => {
    const [x, y, z] = playerAt([at[0] + .5, at[1], at[2] + .5]);
    const heights = mode === 'walk' ? [y] : [y, y - .5, y - .25, y - .75];
    const feet = heights.find(height => !collides(world, x, height, z) && collides(world, x, height - .002, z));
    return feet === undefined ? [] : [[at.join(','), { at, mode, point: { x: x - .5, feet, z: z - .5 } }]];
  }));
  const entry = navigation.get(entrance.join(','));
  assert.ok(entry, 'Original civic entrance has no mounted floor');
  const queue = [entry], previous = new Map([[entrance.join(','), null]]);
  const checkedEdges = new Set();
  for (const current of queue) {
    const [x, y, z] = current.at;
    for (const [dx, dz] of Object.values(directions)) for (const dy of [0, 1, -1]) {
      const key = [x + dx, y + dy, z + dz].join(','), next = navigation.get(key);
      if (!next || previous.has(key) || dy && current.mode === 'walk' && next.mode === 'walk') continue;
      const edge = [current.at.join(','), key].sort().join('|');
      if (checkedEdges.has(edge)) continue;
      checkedEdges.add(edge);
      const leg = [current.point, next.point];
      if (!traverseRetainedDescent(world, leg).ok || !traverseRetainedDescent(world, leg.toReversed()).ok) continue;
      previous.set(key, current);
      queue.push(next);
    }
  }
  return blueprint.spaces.map(({ kind, access }) => {
    assert.ok(previous.has(access.join(',')), kind + ' lacks a grounded civic route');
    const route = [];
    for (let node = navigation.get(access.join(',')); node; node = previous.get(node.at.join(','))) route.push(node);
    const points = route.map(node => node.point);
    const forward = traverseRetainedDescent(world, points.toReversed()), reverse = traverseRetainedDescent(world, points);
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ kind, forward, reverse }));
    return { kind, entranceToRoom: route.length, steps: route.filter(node => node.mode !== 'walk').length,
      forward: forward.frames, reverse: reverse.frames };
  });
}
