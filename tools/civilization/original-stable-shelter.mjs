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

// Long connected aisles cross several named rooms. Walk the original portals
// in order. Both directions of every leg must pass the stock cow navigator.
function checkCaravanRoute(blueprint, policy, pen, aisle, certified, grounded, traverse) {
  const walk = new Set(blueprint.walkable.map(p => p.join()));
  const entrance = blueprint.portals.find(p => p.from === 'outside');
  assert(entrance.passable && entrance.to === policy.linkedPenAisle);
  const chain = policy.penRoutes[policy.penNames.indexOf(pen)];
  const bay = policy.bays?.find(p=>p.name===pen);
  assert.equal(chain.at(-1),bay?.wing??pen);
  const points = [entrance.at];
  let from = entrance.to;
  function leg(target) {
    assert(walk.has(target.join()) && grounded(target), 'Ungrounded livestock threshold '+target);
    const start = points.at(-1);
    const otherPortals = new Set(blueprint.portals.map(p=>p.at.join()).filter(k=>k!==target.join()));
    const queue = [start], prior = new Map([[start.join(),null]]);
    for (const [x,y,z] of queue) {
      if (prior.has(target.join())) break;
      for (const p of [[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]]) {
        const key = p.join();
        if (prior.has(key) || !walk.has(key)) continue;
        if (otherPortals.has(key)) continue;
        prior.set(key,[x,y,z]);
        queue.push(p);
      }
    }
    assert(prior.has(target.join()),'Disconnected original livestock passage '+from+' to '+target);
    const path = [];
    for (let p=target; prior.get(p.join()); p=prior.get(p.join())) path.unshift(p);
    for (const point of path) {
      assert(grounded(point) && traverse(points.at(-1),point),'No reversible stock cow route to '+point);
      points.push(point);
    }
  }
  assert(grounded(entrance.at));
  leg(aisle);
  for (const to of chain) {
    const portal = blueprint.portals.find(p=>p.from===from && p.to===to && p.passable);
    assert(portal,'Missing original livestock portal '+from+' to '+to);
    leg(portal.at);
    from = to;
  }
  if (bay) {
    assert.equal(certified.length,3);
    leg(bay.gate);
  }
  const threshold = points.at(-1);
  const stance = certified.filter(c=>grounded(c.at)).sort((a,b)=>distanceTo(a.at,threshold)-distanceTo(b.at,threshold))[0];
  assert(stance,'No covered livestock stance in '+pen);
  leg(stance.at);
  return {room:pen, stance:stance.at, certified, via:chain.at(-2)??entrance.to, reversibleWaypoints:points,
    ...(bay && {gate:bay.gate,wing:bay.wing})};
}

/** Authored arrival may connect a stable with two, four or more pens. The
 * exact passable interior portal, not a room-count heuristic, chooses loading stances. */
export function stableLoadingApproach({blueprint,loading,aisleRoom,linkedPolicy,rooms}){
 const portal=(linkedPolicy||rooms.length>4)&&blueprint.portals.find(({from,to,passable})=>passable&&(from===loading.id&&to===aisleRoom.id||to===loading.id&&from===aisleRoom.id));
 if(linkedPolicy)assert.ok(portal,'No authored livestock passage from loading room to aisle');
 const points=portal?blueprint.walkable.filter(point=>point.every((n,i)=>n>=loading.min[i]&&n<loading.max[i])).sort((a,b)=>distanceTo(a,portal.at)-distanceTo(b,portal.at)):blueprint.walkable;
 return{portal:portal||null,points};
}
// The producer names this physical portal "west service court", but its
// generic room box is on the opposite side. Use only the actual west
// tether outline with its original ridge. Keep all portal cells clear.
function tetherWingStances(blueprint,room,policy) {
  assert.equal(blueprint.id,'r1:stable:desert:medium:005');
  const {outline,ridge,threshold}=policy.tetherWing;
  const {program,outlineRectangles}=blueprint.architecturalIdentity;
  assert(program.includes('shaded western tether wing'));
  const [left,front,right,back]=outlineRectangles[outline];
  assert.deepEqual([left,front,right,back],[7,11,20,44]);
  const entry=blueprint.portals.find(p=>p.from===policy.linkedPenAisle && p.to===room.id);
  assert(entry?.passable && entry.opening==='two-high-physical-opening');
  assert.deepEqual(entry.at,threshold);
  const under=new Set(blueprint.placements.filter(c=>c.role==='roof'&&
    c.roofProfile===ridge&&c.asset==='pack3:023').map(({at:[x,,z]})=>[x,z].join()));
  const inside=([x,y,z])=>y===1 && x>left && x<right && z>front && z<back && under.has([x,z].join());
  assert(inside(entry.at));
  const openings=new Set(blueprint.portals.map(p=>p.at.join()));
  const stances=blueprint.walkable.filter(p=>inside(p)&&!openings.has(p.join()));
  assert.equal(stances.length,policy.columns.length);
  return stances;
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
  // Read the eight named bays from the producer's solid rear rails.
  // Their gates are literal openings inside a room, never extra door leaves.
  const rooms = linkedPolicy?.bays?.map(({name,wing,gate:[x,y,z]})=>{
    const parent = blueprint.rooms.find(room => room.id===wing);
    const rails = blueprint.placements.filter(c=>c.originalEmptyStallRail===name);
    assert(parent && rails.every(c=>c.asset==='live:wood' && c.role==='partition' &&
      c.occupancy.kind==='full-cell' && world.get(...housePositions(overlay,plan).at(c.at))===BLOCK.WOOD));
    assert.deepEqual(rails.map(c=>c.at),[-1,0,1].map(dx=>[x+dx,y,z-2]));
    const min=[x-1,y,z-1], max=[x+2,y+1,z];
    assert(min.every((v,i)=>v>=parent.min[i] && max[i]<=parent.max[i]));
    return {id:name,min,max};
  }) ?? blueprint.rooms.filter(room => authoredPens ? authoredPens.has(room.id) :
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
  let dryWing;
  if (registeredPolicy?.uniqueRoofWings) {
    assert.equal(blueprint.id,'r1:stable:snow:small:005');
    const portals = new Set(blueprint.portals.map(p=>p.at.join()));
    const tagged = new Map(blueprint.placements.filter(p=>p.role==='roof')
      .map(p=>[[p.at[0],p.at[2]].join(),p]));
    dryWing = (room,[x,y,z]) => {
      const roof=tagged.get([x,z].join());
      return !portals.has([x,y,z].join()) && roof?.rimeboundActualUniqueRoofWing===room.id &&
        placements.get(roof.at.join())?.asset===roof.asset;
    };
  }
  const pens = [];
  const reachedRooms = new Map([[aisleRoom.id, aisle]]);
  for (const room of rooms) {
    const stances = linkedPolicy?.tetherWing ?
      tetherWingStances(blueprint,room,linkedPolicy) :
      blueprint.walkable.filter(point => inRoom(point, room) && (!dryWing || dryWing(room,point)));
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
    if (dryWing) {
      const expected=registeredPolicy.columnsByPen[registeredPolicy.penNames.indexOf(room.id)];
      assert.equal(stances.length,expected.length);
      assert.deepEqual(certified.map(({at:[x,,z],roof,roofAsset,roofYaw})=>[x,z,roof[1],roofAsset,roofYaw].join()).sort(),
        expected.map(column=>column.join()).sort());
    }
    if (registeredPolicy?.penRoutes) {
      const target = p => playerAt(center(p));
      pens.push(checkCaravanRoute(blueprint,registeredPolicy,room.id,aisleStance,certified,
        p=>query.grounded(target(p),animal.body), (a,b)=>traversable(target(a),target(b))));
      continue;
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
