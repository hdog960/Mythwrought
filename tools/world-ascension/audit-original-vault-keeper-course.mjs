import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { compileRewardSites } from '../../src/forgotten-depths/rewards.mjs';
import { compileLiveDungeonEncounters } from '../../src/forgotten-depths/encounters.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { runtimeSectionForY as sectionAt } from '../../src/world-height.mjs';
import { collides } from '../../src/voxel.mjs';
import { verifyDungeonCourse } from './dungeon-course.mjs';

const [output] = process.argv.slice(2);
assert.ok(output);
const seed = 27051;
const generator = 'mythwrought-world-ascension-v47';
const rejectWrite = () => { throw new Error('native course must not change saves'); };
const storage = { getItem: () => null, setItem: rejectWrite, removeItem: rejectWrite };
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const live = new Pack2LiveWorld(base);
const before = { terrain: digest(live.save()), pack2: digest(live.pack2Snapshot()) };
const world = mountClosedV41Entrance(live, storage);
const layout = world.forgottenDepthsLayout;
assert.ok(layout);
const { graph, geometry, furnishing, binding, roomAt } = layout;
const original = world.forgottenDepthsSource;
assert.equal(original.graph, 'fd1:45e73d4cd889a3fc');
const reward = compileRewardSites(graph, geometry, furnishing, binding).rows.find(site =>
  site.sourceRef === 'fd:miniboss:vault-keeper' && site.roomId === 'r0.7');
assert.ok(reward);
const encounter = compileLiveDungeonEncounters(layout).rows.find(row => row.id === reward.defeat);
assert.equal(encounter.members.length, 1);
const keeper = encounter.members[0];
assert.equal(keeper.speciesId, 'fd-species:vault-keeper');
const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt });
const neighbors = [[1,0], [0,1], [-1,0], [0,-1]];
const fixedFeet = original.entrance[1];
const contains = (box, x, z) => x >= box.x0 && x <= box.x1 && z >= box.z0 && z <= box.z1;
const supported = (x, z) => !collides(world, x + .5, fixedFeet, z + .5) &&
  collides(world, x + .5, fixedFeet - .002, z + .5);
const observeRoom = ([x, feet, z]) => roomAt({ x:x+.5, feet, z:z+.5, onGround:true })?.id ?? null;
const center = room => [room.x, room.y + 1, room.z];
const boxesFor = (a, b, corridor) => [a.inner, b.inner, corridor.inner];
function connected(start, end, inBounds) {
  const queue = [{ point:start, prior:null }];
  const seen = new Set([start.join(',')]);
  for (const current of queue) {
    const [x, feet, z] = current.point;
    if (x === end[0] && z === end[2]) {
      const result = [];
      for (let row = current; row; row = row.prior) result.push(row.point);
      return result.reverse();
    }
    for (const [dx, dz] of neighbors) {
      const point = [x + dx, feet, z + dz];
      const [nextX,, nextZ] = point;
      const key = point.join(',');
      if (seen.has(key) || !inBounds(nextX, nextZ) || !supported(nextX, nextZ)) continue;
      seen.add(key);
      queue.push({ point, prior:current });
    }
  }
  assert.fail(`Original grounded route missing from ${start} to ${end}`);
}
const source = base.generatedDungeonSite.connection;
assert.ok(supported(source[0],source[2]));
const entrance = geometry.rooms.find(room => room.id === graph.entrance);
const inbound = connected(source, original.entrance, (x,z) =>
  contains(entrance.inner,x,z) || z === source[2] && x >= source[0] && x < original.entrance[0]);
const passes = ['e0','e1','e4','e7'].map(id => {
  const corridor = geometry.corridors.find(candidate => candidate.id === id);
  assert.equal(corridor.kind, 'passage');
  const from = geometry.rooms.find(room => room.id === corridor.a);
  const to = geometry.rooms.find(room => room.id === corridor.b);
  const boxes = boxesFor(from,to,corridor);
  const route = connected(center(from),center(to),(x,z) => boxes.some(box => contains(box,x,z)));
  assert.equal(observeRoom(route[0]),from.id);
  assert.equal(observeRoom(route.at(-1)),to.id);
  const entered = [...new Set(route.map(observeRoom).filter(Boolean))];
  assert.deepEqual(entered,[from.id,to.id]);
  return { id, from:from.id, to:to.id, ...verifyDungeonCourse(world,route) };
});
const lastRoom = geometry.rooms.find(room => room.id === reward.roomId);
const local = (x,z) => contains(lastRoom.inner,x,z);
const rewardRoute = connected(center(lastRoom),reward.cell,local);
const socketApproaches = keeper.sockets.map(socket => {
  const aim = socket.center.map((value, axis) => axis === 1 ? value + 2.6 * .58 : value);
  const candidates = [];
  for (let x = Math.floor(socket.center[0])-3; x <= Math.floor(socket.center[0])+3; x++) {
    for (let z = Math.floor(socket.center[2])-3; z <= Math.floor(socket.center[2])+3; z++) {
      if (!local(x,z) || !supported(x,z) || Math.hypot(x+.5-socket.center[0],z+.5-socket.center[2]) < 1.4) continue;
      const eye = [x+.5,fixedFeet+1.55,z+.5];
      const range = Math.hypot(...eye.map((value,axis) => value - aim[axis]));
      if (range <= 2.25 && query.lineOfSight(eye,aim)) candidates.push({ point:[x,fixedFeet,z],range });
    }
  }
  assert.ok(candidates.length, `Original socket has no supported stock Mine range: ${socket.center}`);
  const approach = candidates.toSorted((left,right) => left.range-right.range)[0];
  return { socket:socket.center, aim, candidates, ...verifyDungeonCourse(world,connected(center(lastRoom),approach.point,local)) };
});
const after = { terrain:digest(world.save()), pack2:digest(world.pack2Snapshot()) };
assert.deepEqual(after,before);
const report = { seed, generator, original, identity:binding.identity, preparedSource:source,
  inbound:verifyDungeonCourse(world,inbound), passes, encounter, socketApproaches,
  reward, rewardRoute:verifyDungeonCourse(world,rewardRoute), before, after };
await writeFile(output, JSON.stringify(report, null, 2)+'\n',{flag:'wx'});
console.log(JSON.stringify({ seed,generator,graph:original.graph,preparedSource:source,inbound:inbound.length,
  passes:passes.map(({id,forward,reverse})=>({id,forward,reverse})), reward:reward.id,
  cell:reward.cell,sockets:socketApproaches.map(({socket,candidates})=>({socket,candidates:candidates.length})) }));
