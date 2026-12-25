import assert from 'node:assert/strict';
import { resolvePack3BuilderAsset } from '../../src/builder-assets/pack3.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openRegionalAnimalShelter, openStandaloneStableShelter } from '../../src/civilization/icetrail-animal-shelter.mjs';
import { originalRegionalStableShelters } from '../../src/civilization/original-stable-shelters.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { findRoute } from '../../src/mobs/navigation.mjs';
import { getSpecies } from '../../src/mobs/species.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { waterImmersion } from '../../src/physics.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';

const penNames = new Set(['west-front', 'east-front', 'west-rear', 'east-rear']);
const brambleclaspPens = new Set([
  'west-root-stalls-front', 'west-root-stalls-back', 'east-high-lantern-front', 'east-high-lantern-back',
]);
const stableFloor = new Map([['live:stone', BLOCK.STONE], ['live:wood', BLOCK.WOOD]]);
const facings = ['north', 'east', 'south', 'west'];
const center = ([x, feet, z]) => [x + .5, feet, z + .5];
const distanceTo = (point, target) => point.reduce((sum, value, axis) => sum + Math.abs(value - target[axis]), 0);

/** Authored arrival may connect a stable with two, four or more pens. The
 * exact passable interior portal, not a room-count heuristic, chooses loading stances. */
export function stableLoadingApproach({blueprint,loading,aisleRoom,linkedPolicy,rooms}){
 const portal=(linkedPolicy||rooms.length>4)&&blueprint.portals.find(({from,to,passable})=>passable&&(from===loading.id&&to===aisleRoom.id||to===loading.id&&from===aisleRoom.id));
 if(linkedPolicy)assert.ok(portal,'No authored livestock passage from loading room to aisle');
 const points=portal?blueprint.walkable.filter(point=>point.every((n,i)=>n>=loading.min[i]&&n<loading.max[i])).sort((a,b)=>distanceTo(a,portal.at)-distanceTo(b,portal.at)):blueprint.walkable;
 return{portal:portal||null,points};
}
export function verifyOriginalStableShelter(world, blueprint, plan, overlay, reviewedPolicy) {
  const legacyPlan = blueprint.architecturalIdentity?.plan === 'stable';
  if (blueprint.category !== 'stable') return undefined;
  const brambleclasp = blueprint.id === 'r1:stable:enchanted-forest:medium:005';
  const registeredPolicy = originalRegionalStableShelters.find(policy => policy.canonicalId === blueprint.id &&
    policy.sourceVersion === plan.sourceVersion && policy.turns === plan.turns && policy.linkedPenAisle);
  if(reviewedPolicy){
    assert.deepEqual([reviewedPolicy.canonicalId,reviewedPolicy.sourceVersion,reviewedPolicy.turns],[blueprint.id,plan.sourceVersion,plan.turns]);
    if(registeredPolicy)assert.deepEqual(reviewedPolicy,registeredPolicy);
  }
  const threePenDraft = !registeredPolicy&&!reviewedPolicy&&blueprint.id==='r1:stable:desert:small:002'&&plan.sourceVersion==='d932ce5f03055dfe822b42013ee37066fc727f568e9e890a8dccaffe20f32f21' ? {penNames:['west-stall','east-stall','rear-stall'],linkedPenAisle:'aisle'} : null;
  const linkedPolicy = registeredPolicy??reviewedPolicy??threePenDraft;
  const linkedPens = brambleclasp || Boolean(linkedPolicy);
  const authoredPens = legacyPlan ? penNames : brambleclasp ? brambleclaspPens :
    linkedPolicy ? new Set(linkedPolicy.penNames) : null;
  const rooms = blueprint.rooms.filter(room => authoredPens ? authoredPens.has(room.id) :
    /^(?:west|east)-(?:forward|middle|rear)$|^(?:west|east)-.+-(?:stall|shelter)$|^(?:west|east)-.+-pen(?:-|$)/.test(room.id));
  const authoredAisle = legacyPlan ? 'aisle' : brambleclasp ? 'front-bough-reception' : linkedPolicy?.linkedPenAisle;
  const namedAisle = blueprint.rooms.find(room => authoredAisle ? room.id === authoredAisle : /aisle|carriage-lane/.test(room.id));
  const splitAisles = !authoredPens ? blueprint.rooms.filter(room => /^(?:west|east)-aisle$/.test(room.id)) : [];
  const penIds = new Set(rooms.map(room => room.id));
  const adjoining = new Map();
  for (const { from, to } of blueprint.portals) {
    const [pen, neighbor] = penIds.has(from) ? [from, to] : [to, from];
    if (!penIds.has(pen) || penIds.has(neighbor) || neighbor === 'outside') continue;
    const connected = adjoining.get(neighbor) ?? new Set();
    connected.add(pen);
    adjoining.set(neighbor, connected);
  }
  const junctions = blueprint.rooms.filter(room => adjoining.get(room.id)?.size === rooms.length);
  const aisleRoom = namedAisle ?? (!legacyPlan && junctions.length === 1 ? junctions[0] : undefined);
  const entrance = blueprint.portals.find(portal => portal.from === 'outside');
  if (!authoredPens && (!aisleRoom || rooms.length < 4)) return undefined;
  if (authoredPens) assert.equal(rooms.length, authoredPens.size);
  assert.ok(entrance && aisleRoom);
  const { at, playerAt } = housePositions(overlay, plan);
  const placements = new Map(overlay.staticPlacements.map(cell => [cell.at.join(','), cell]));
  const roofColumns = new Map(overlay.staticPlacements.filter(cell => cell.role === 'roof')
    .map(cell => [[cell.at[0], cell.at[2]].join(','), cell]));
  const animal = getSpecies('cow');
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
  const inRoom = (point, room) => point.every((value, axis) => value >= room.min[axis] && value < room.max[axis]);
  const groundedInside = (point, room) => inRoom(point, room) && query.grounded(playerAt(center(point)), animal.body);
  const aisleCenter = aisleRoom.min.map((value, axis) => (value + aisleRoom.max[axis] - 1) / 2);
  const aislePoints = rooms.length > 4 || linkedPens ? blueprint.walkable.filter(point => inRoom(point, aisleRoom))
    .sort((first, second) => distanceTo(first, aisleCenter) - distanceTo(second, aisleCenter)) : blueprint.walkable;
  const aisleStance = aislePoints.find(point => groundedInside(point, aisleRoom));
  assert.ok(aisleStance, 'No grounded livestock stance inside the original aisle');
  const aisle = playerAt(center(aisleStance));
  const options = { quota: 384, radius: 24 };
  const traversable = (from, to) => findRoute(query, animal, from, to, options).status === 'complete' &&
    findRoute(query, animal, to, from, options).status === 'complete';
  const linkedAisles = new Map();
  const connects = (portal, first, second) => portal.passable && (portal.from === first && portal.to === second ||
    portal.from === second && portal.to === first);
  const crosses = (from, portal, to) => {
    const threshold = playerAt(center(portal.at));
    return query.grounded(threshold, animal.body) && traversable(from, threshold) && traversable(threshold, to);
  };
  if (splitAisles.length > 1) {
    const loading = blueprint.rooms.find(room => room.id === entrance.to);
    assert.ok(loading, 'The original animal entrance does not name an interior room');
    const start = blueprint.walkable.filter(point => inRoom(point, loading))
      .sort((first, second) => distanceTo(first, entrance.at) - distanceTo(second, entrance.at))
      .find(point => groundedInside(point, loading));
    assert.ok(start, 'No grounded livestock stance inside the original loading room');
    for (const room of splitAisles) {
      const portal = blueprint.portals.find(link => connects(link, loading.id, room.id));
      assert.ok(portal, 'No authored livestock passage to ' + room.id);
      const stance = blueprint.walkable.filter(point => inRoom(point, room))
        .sort((first, second) => distanceTo(first, portal.at) - distanceTo(second, portal.at))
        .find(point => groundedInside(point, room) && crosses(playerAt(center(start)), portal, playerAt(center(point))));
      assert.ok(stance, 'No reversible livestock route through the original entrance to ' + room.id);
      linkedAisles.set(room.id, stance);
    }
  } else if (entrance.to !== aisleRoom.id) {
    const loading = blueprint.rooms.find(room => room.id === entrance.to);
    assert.ok(loading, 'The original animal entrance does not name an interior room');
    const {portal,points:loadingPoints}=stableLoadingApproach({blueprint,loading,aisleRoom,linkedPolicy,rooms});
    // Bounded by original authored stances; each candidate must physically traverse
    // both ways. When there is a real portal, test its actual threshold as well.
    const stance=loadingPoints.find(point=>groundedInside(point,loading)&&(portal&&linkedPolicy?crosses(playerAt(center(point)),portal,aisle):traversable(playerAt(center(point)),aisle)));
    assert.ok(stance,'No reversible livestock route from the original loading room');
  }
  const pens = [];
  const reachedRooms = new Map([[aisleRoom.id, aisle]]);
  for (const room of rooms) {
    const stances = blueprint.walkable.filter(point => inRoom(point, room));
    const certified = [];
    for (const [x, y, z] of stances) {
      const floor = [x, y - 1, z], floorId = stableFloor.get(placements.get(floor.join(','))?.asset);
      const roof = roofColumns.get([x, z].join(','));
      if (floorId === undefined || world.get(...at(floor)) !== floorId || !roof || roof.at[1] < y + 2) continue;
      const roofId = stableFloor.get(roof.asset);
      let roofYaw = 0;
      if (roofId === undefined) {
        if (!roof.asset.startsWith('pack3:')) continue;
        roofYaw = (facings.indexOf(roof.orientation === 'none' ? 'north' : roof.orientation) + plan.turns) % 4;
        const mounted = world.pack3Runtime?.get(at(roof.at));
        if (mounted?.id !== resolvePack3BuilderAsset(roof.asset, roofYaw).blockId || mounted.yaw !== roofYaw) continue;
      } else if (world.get(...at(roof.at)) !== roofId) continue;
      certified.push({ at: [x, y, z], floor: floorId, roof: roof.at, roofAsset: roof.asset, ...(linkedPens && { roofYaw }) });
    }
    // The split wings enter each rear pen through its already verified front pen.
    const linked = linkedPens && blueprint.portals.find(({ from, to, passable }) =>
      to === room.id && passable && reachedRooms.has(from));
    if (linkedPens) assert.ok(linked, 'No reached authored passage to the original covered pen ' + room.id);
    const sides = [...linkedAisles].flatMap(([id, start]) => {
      const portal = blueprint.portals.find(link => connects(link, id, room.id));
      return portal ? [{ id, start, portal }] : [];
    });
    if (linkedAisles.size) assert.equal(sides.length, 1, 'Expected one reached aisle for the original covered pen ' + room.id);
    const side = sides[0];
    const departure = side ? playerAt(center(side.start)) : linked ? reachedRooms.get(linked.from) : aisle;
    const stance = certified.find(cell => {
      const target = playerAt(center(cell.at));
      if (!query.grounded(target, animal.body)) return false;
      return side ? crosses(departure, side.portal, target) : traversable(departure, target);
    });
    assert.ok(stance, 'No reversible native cow route to the original covered pen ' + room.id);
    reachedRooms.set(room.id, playerAt(center(stance.at)));
    pens.push({ room: room.id, stance: stance.at, certified, ...((side || linked) && { via: side?.id ?? linked.from }) });
  }
  const inspect = reviewedPolicy ? openStandaloneStableShelter(world, { ...plan, canonicalId: blueprint.id }, () => true, reviewedPolicy) : openRegionalAnimalShelter(world, [{ ...plan, canonicalId: blueprint.id }], () => true);
  if (inspect) for (const { stance } of pens) {
    const position = playerAt(center(stance));
    const response = inspect({ position, species: animal }, query);
    assert.equal(response?.id, blueprint.id, 'The native pen does not meet the live shelter contract');
  }
  return { animal: animal.id, entrance: entrance.at, aisle: aisleStance, pens, liveCoverage: Boolean(inspect),
    ...(linkedAisles.size && { aisles: Object.fromEntries(linkedAisles) }) };
}
