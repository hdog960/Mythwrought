import assert from 'node:assert/strict';
import { createForgottenDepthsKeyOwner } from '../../src/age-of-integration/forgotten-depths-key-owner.mjs';
import { createForgottenDepthsRetractions } from '../../src/age-of-integration/forgotten-depths-retractions.mjs';
import { gameplayTransition } from '../../src/age-of-integration/gameplay-transactions.mjs';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { compileDiscovery } from '../../src/forgotten-depths/discovery.mjs';
import { graphStateBinding } from '../../src/forgotten-depths/graph.mjs';
import { compileKeyProgression } from '../../src/forgotten-depths/key-progression.mjs';
import { STATE_FIELDS, validateDungeonState } from '../../src/forgotten-depths/state.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { stepPlayer } from '../../src/physics.mjs';

import { physicalRoute } from '../../src/forgotten-depths/traversal.mjs';

const seed=180, profile=fourRegionProfile(seed,generator);
const world=mountClosedV41Entrance(new Pack2LiveWorld(new FourRegionWorld(seed,profile)),{ getItem:()=>null });
const original=JSON.stringify(world.save());
const { graph, geometry, furnishing, roomAt, routeAt }=world.forgottenDepthsLayout;
const binding=graphStateBinding(graph,{ profile:generator,sourceVersion:'fd-v41-relocated-candidate-r2' });
const routes=compileDiscovery(graph,geometry,furnishing,binding);
const keys=compileKeyProgression(graph,geometry,furnishing,binding);
const player={x:389.5,feet:-121,z:123.5,yaw:0,vX:0,vY:0,vZ:0,onGround:true,coyote:0,jumpBuffer:0};
const read=(...cell)=>world.get(...cell), revision=()=>graph.digest;
const keyOwner=createForgottenDepthsKeyOwner({world,binding,readPlayer:()=>player,resident:()=>true});
let dungeon=validateDungeonState({schema:1,...binding.identity,
  ...Object.fromEntries(STATE_FIELDS.map(field=>[field,[]]))},binding.identity,binding.catalog);
let lastRoom = null, passage = null, frames = 0;
const steps = [];
const receipts=[], observed=[], rooms=new Map(geometry.rooms.map(room=>[room.id,room]));
const checkRetraction = process.argv.includes('--retraction');
let retraction = null;

function samplePath() {
  const presence=roomAt(player);
  if (presence&&dungeon.discovered.includes(presence.id)){
    lastRoom=presence.id; passage=null; return;
  }
  const crossed=routeAt(player,lastRoom);
  if(crossed)passage=crossed;
}

function walkTo(x,z,feet=null) {
  let tick=0;
  for(;tick<2400;tick++){
    const dx=x-player.x,dz=z-player.z,distance=Math.hypot(dx,dz);
    samplePath();
    if(distance<.095&&player.onGround&&(feet===null||Math.abs(player.feet-feet)<.04))break;
    player.yaw=Math.atan2(dx,dz);
    stepPlayer(world,player,{forward:Math.min(1,distance*2.8)},1/60);
  }
  assert.ok(tick<2400,`Blocked original route to ${[x,feet,z]} at ${[player.x,player.feet,player.z]}`);
  frames+=tick;
}

function enter(roomId) {
  const physical=roomAt(player);
  assert.equal(physical?.id,roomId);
  if(!dungeon.discovered.includes(roomId)){
    assert.equal(passage?.destination,roomId,'Original passage to '+roomId);
    const event={...binding.identity,kind:lastRoom===null?'cave-entry':'room-entry',roomId,
      fromRoom:lastRoom,edgeId:passage.id,revision:revision(),body:[player.x,player.feet,player.z]};
    const result=routes.transition(dungeon,event,read,revision,value=>value===event);
    assert.ok(result.discovered,result.reason+' in '+roomId);
    dungeon=result.state;
    observed.push({id:roomId,from:lastRoom,edgeId:passage.id});
  }
  lastRoom=roomId; passage=null;
}

function travel(to) {
  const derived=physicalRoute(graph,geometry,furnishing,lastRoom,to,dungeon.openDoors);
  assert.ok(derived,'No original route from '+lastRoom+' to '+to);
  for(const leg of derived.legs){
    const from=rooms.get(leg.from), into=rooms.get(leg.to);
    let x=from.x+.5,z=from.z+.5;
    for(const [index,[axis,coordinate]] of leg.points.entries()){
      if(axis==='x')x=coordinate;
      else z=coordinate;
      walkTo(x,z,index===leg.points.length-1?leg.feet:null);
      steps.push({edgeId:leg.id,x,z,feet:player.feet});
    }
    assert.ok(Math.hypot(player.x-into.x-.5,player.z-into.z-.5)<.15);
    enter(leg.to);
  }
}

async function verifyRetraction() {
  travel('r2.8');
  const spec = world.forgottenDepthsLayout.retracts.find(site => site.roomId === 'r2.8');
  assert.ok(spec, 'Missing original r2.8 retracting steps');
  const [x,y,z] = spec.top;
  walkTo(x - 1.5, z + .5, rooms.get(spec.roomId).y + 1);
  walkTo(x + .5, z + .5, y + 1);
  const standing = [player.x, player.feet, player.z];
  const notices = [];
  const owner = createForgottenDepthsRetractions({ world, readPlayer: () => player, resident: () => true,
    isCurrent: () => true, notify: notice => notices.push(notice) });
  const scope = { worldId: 'world:' + seed, profileId: generator, generation: binding.identity.sourceVersion };
  const actorId = 'player:forgotten-depths';
  const host = { scope, readContext: () => ({ ...scope, actorId, active: true, writable: true, mode: 'survival' }),
    initialState: '[]', canInitialize: () => true,
    validateState: raw => owner.validate(dungeon, JSON.parse(raw)),
    commitGuard: (_, next) => {
      const record = JSON.parse(next);
      return owner.verifiedSnapshot(JSON.parse(record.state), record);
    },
    plan(request, raw) {
      const records = JSON.parse(raw), record = owner.settle(request, dungeon, records);
      return record && { claim: record.id, state: JSON.stringify([...records, record]),
        outcome: JSON.stringify({ kind: 'dungeon-stairs-retracted', record }) };
    },
  };
  let aggregate = gameplayTransition(undefined, { kind: 'initialize' }, host).next;
  let settlement = null;
  const submit = (source, attemptId, evidence) => {
    const request = { actorId, source, attemptId, evidence, sourceRevision: revision(), expectedRevision: 0 };
    const committed = gameplayTransition(aggregate, { kind: 'commit', request }, host);
    assert.ok(committed.result.ok, committed.result.reason);
    aggregate = committed.next;
    settlement = committed.result.receipt;
    const [settled] = JSON.parse(JSON.parse(aggregate).state);
    assert.deepEqual(world.forgottenDepthsLayout.projectRetractions([settled.id]), spec.cells);
    return Promise.resolve(true);
  };
  for (let frame = 0; frame <= spec.warning; frame++) owner.step(dungeon, [], submit);
  await Promise.resolve();
  assert.deepEqual(notices, ['The stone steps are retracting', 'The stone steps retracted']);
  assert.ok(settlement);
  for (const cell of spec.cells) assert.equal(read(...cell), 0);
  for (let frame = 0; frame < 85; frame++) stepPlayer(world, player, {}, 1 / 60);
  const landed = [player.x, player.feet, player.z];
  assert.ok(player.onGround && landed[1] < standing[1] - 1.9);
  const restored = gameplayTransition(aggregate, { kind: 'snapshot' }, host).result;
  const records = JSON.parse(JSON.parse(restored.raw).state);
  const reopenedWorld = mountClosedV41Entrance(new Pack2LiveWorld(new FourRegionWorld(seed,profile)),{ getItem:()=>null });
  reopenedWorld.forgottenDepthsLayout.projectOpenDoors(dungeon.openDoors);
  const reopenedOwner = createForgottenDepthsRetractions({ world: reopenedWorld, readPlayer: () => player,
    resident: () => true, isCurrent: () => true, notify: () => {} });
  assert.ok(reopenedOwner.validate(dungeon, records));
  assert.ok(reopenedOwner.verifiedSnapshot(records, JSON.parse(restored.raw)));
  assert.deepEqual(reopenedWorld.forgottenDepthsLayout.projectRetractions(records.map(record => record.id)), spec.cells);
  assert.ok(spec.cells.every(cell => reopenedWorld.get(...cell) === 0));
  retraction = { id: spec.id, standing, landed, record: records[0], notices, exactNativeRecovery: true };
  const room = rooms.get(spec.roomId);
  walkTo(room.x + .5, room.z + .5, room.y + 1);
}

walkTo(389.5,124.5,-121);
walkTo(390.5,124.5,-121);
const entry=rooms.get(graph.entrance);
walkTo(entry.x+.5,entry.z+.5,entry.y+1);
enter(graph.entrance);
for(const row of keys.rows){
  travel(row.roomId);
  const picked=keyOwner.settle({source:'dungeon:key:claim',attemptId:row.keyId,expectedRevision:observed.length+receipts.length},dungeon,receipts);
  assert.ok(picked,'Original key '+row.keyId);
  receipts.push(picked.receipt);
  travel(row.upperRoom);
  const [x,y,z]=row.hatchCell;
  walkTo(x+.5,z+.5,y);
  const unlocked=keyOwner.settle({source:'dungeon:stair-hatch:open',attemptId:row.gateId,expectedRevision:observed.length+receipts.length},dungeon,receipts);
  assert.ok(unlocked,'Original hatch '+row.gateId);
  receipts.push(unlocked.receipt);
  const lower=geometry.stairs.find(stair=>stair.id===row.gateId).lower;
  walkTo(rooms.get(row.upperRoom).x+.5,rooms.get(row.upperRoom).z+.5,y);
  dungeon=unlocked.dungeon;
  world.forgottenDepthsLayout.projectOpenDoors(dungeon.openDoors);
  travel(lower);
  if (checkRetraction && row.keyId === 'k1') await verifyRetraction();
}
travel(graph.boss);
const arrival={room:graph.boss,position:[player.x,player.feet,player.z],frames};
travel(graph.entrance);
walkTo(390.5,124.5,-121);
walkTo(389.5,124.5,-121);
walkTo(389.5,123.5,-121);
assert.equal(JSON.stringify(world.save()),original);
assert.equal(dungeon.openDoors.length,keys.rows.length);
assert.deepEqual(keys.restore(dungeon, operation => receipts.find(receipt => receipt.operationId === operation),
  read, revision, receipt => receipts.includes(receipt)), dungeon);
console.log(JSON.stringify({ seed, generator, arrival, frames, modeledReceipts: receipts, dungeon, observed, steps, originalSavedWorld: true, ...(retraction ? { retraction } : {}) }, null, 2));
