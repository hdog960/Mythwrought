import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {BLOCK, VoxelWorld, baseBlock, meshChunk, raycast, terrainHeight} from '../src/voxel.mjs';
import {GLEAMSTEP_RUSH_ID} from '../src/veilreach/flora.mjs';
import {createSkylands} from '../src/veilreach/generation.mjs';
import {voxelLandmarksForChunk} from '../src/voxel-landmarks.mjs';
import {PHYSICAL_LAYER_COUNT, PHYSICAL_MAX_Y, PHYSICAL_MIN_Y, runtimeSectionForY} from '../src/world-height.mjs';
import {ColumnIndex, TemporalTerrain, crossedColumns} from '../src/duplicative-rpg/columns.mjs';
import {createMotionDriver, planCanonicalSpawn} from '../src/duplicative-rpg/driver.mjs';
import {EchoInstances, INSTANCES_PER_BATCH} from '../src/duplicative-rpg/echo-instances.mjs';
import {TemporalMinimap} from '../src/duplicative-rpg/minimap.mjs';
import {integrity, LifetimeRecording, LifetimeWriter} from '../src/duplicative-rpg/recording.mjs';
import {projectBaseVoxel, projectReceipts} from '../src/duplicative-rpg/projection.mjs';
import {DuplicativeSession} from '../src/duplicative-rpg/session.mjs';
import {adaptVoxelWorld, CURRENT_GENERATOR, LEGACY_GENERATOR, openCanonicalOverworld} from '../src/duplicative-rpg/voxel-adapter.mjs';
import {openCheckpointStore} from '../src/duplicative-rpg/checkpoint-store.mjs';
import {mountStockColumnGate, openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR, WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR} from '../src/environment-ground.mjs';
import {WATER_CANDIDATE_ID} from '../src/block-packs/pack-2/water.mjs';
import {waterImmersion} from '../src/physics.mjs';
import {readFrontierLift} from '../src/veilreach-expansion/windcut-lift.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';

const p = (x, z, y = 3, yaw = 0) => ({x, y, z, yaw, pitch: 0});
const identity = {seed: 179, generator: 'qualification-source-v1', startTime: 42000000,
  dimension: 'overworld', spawn: p(.5, .5)};
const fixed = (record = []) => ({
  openSource(original, dimension) {
    assert.equal(original.seed, 179);
    const edits = new Map();
    const terrain = (_x, y) => y < 3 ? BLOCK.STONE : BLOCK.AIR;
    return {seed: original.seed, natural: terrain, edited: (...cell) => edits.get(cell.join(',')),
      set(x, y, z, id) { edits.set([x, y, z].join(','), id); return true; }};
  },
  openProjection({terrain}) {
    const observe = outcome => { record.push(outcome); return true; };
    const edit = projectBaseVoxel(terrain);
    return projectReceipts({voxel: e => edit(e) && observe(e),
      owners: Object.fromEntries(['storage', 'farm', 'craft', 'boss', 'combat', 'magic', 'explore',
        'civilization', 'quest', 'equip', 'survival'].map(domain => [domain, observe])),
      transition: observe, death: observe});
  }
});
const gather = (item = 'quartz') => ({domain: 'gather', operation: 'base-voxel',
  inventory: [['bag:0', {item, count: 1}]], outcome: {cell: [0, 2, 0], before: BLOCK.STONE, after: BLOCK.AIR}});

test('full canonical-height columns, exact stencil, progressive features and read isolation', () => {
  const sampled = new Set(), yValues = new Set();
  const source = (x, y, z) => {
    sampled.add(x + ',' + z);
    yValues.add(y);
    return x === 2 && z >= -1 && z <= 3 && y === PHYSICAL_MAX_Y ? BLOCK.WOOD : BLOCK.STONE;
  };
  const terrain = new TemporalTerrain(() => ({natural: source}));
  const view = terrain.view('overworld');
  assert.equal(view.get(2, PHYSICAL_MAX_Y, 0), 0);
  assert.equal(sampled.size, 0);
  assert.equal(terrain.occupy('overworld', 0, 0).length, 9);
  assert.equal(yValues.size, PHYSICAL_LAYER_COUNT);
  assert.equal(view.get(0, PHYSICAL_MIN_Y, 0), BLOCK.STONE);
  assert.equal(view.get(0, PHYSICAL_MAX_Y + 1, 0), 0);
  assert.equal(terrain.occupy('overworld', 0, 0).length, 0);
  assert.equal(terrain.occupy('overworld', 1, 0).length, 3);
  assert.equal(view.get(2, PHYSICAL_MAX_Y, -1), BLOCK.WOOD);
  assert.equal(view.get(2, PHYSICAL_MAX_Y, 2), 0);
  assert.equal(terrain.occupy('overworld', 2, 1).length, 5);
  assert.equal(view.get(2, PHYSICAL_MAX_Y, 2), BLOCK.WOOD);
  assert.equal(view.get(2, PHYSICAL_MAX_Y, 3), 0);
  assert.equal(terrain.materializedCount, 17);
  assert.equal(sampled.size, 17);
  assert.equal(view.get(0.5, PHYSICAL_MAX_Y, 0), 0);
});

test('failed generation publishes neither partial columns nor minimap cells, retries cleanly', () => {
  let failed = true;
  const terrain = new TemporalTerrain(() => ({natural(x) {
    if (x === 1 && failed) throw new Error('source unavailable');
    return 0;
  }}));
  assert.throws(() => terrain.occupy('world', 0, 0), /unavailable/);
  assert.equal(terrain.materializedCount, 0);
  assert.equal(terrain.discoveredCount, 0);
  failed = false;
  assert.equal(terrain.occupy('world', 0, 0).length, 9);
});

test('negative columns, exact corner crossings and independent dimension discovery', () => {
  assert.deepEqual([...crossedColumns(p(.5,.5), p(-1.5,-1.5))],
    [[-1,-1,.25],[-2,-2,.75]]);
  assert.deepEqual([...crossedColumns(p(.5,.5), p(-1,-1))],
    [[-1,-1,1/3]]);
  const index = new ColumnIndex();
  index.add('home', -1, -1);
  index.add('home', -16, -16);
  index.add('other', -1, -1);
  assert.equal(index.coverage('home', -16, -16, 16), 2);
  assert.equal(index.coverage('home', -2, -2, 2), 1);
  assert.equal(index.coverage('other', -16, -16, 16), 1);
  const rows = [...index.tiles()];
  assert.deepEqual([...ColumnIndex.restore(rows).tiles()], rows);
  assert.throws(() => ColumnIndex.restore([...rows, rows[0]]), /Duplicate/);
});

test('minimap reuses stationary terrain and draws overlapping historical actors once per pixel', () => {
  let lookups = 0;
  const markers = [], backgrounds = [];
  const context = {
    createImageData: (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
    putImageData: ({ data }) => backgrounds.push([...data]),
    fillRect: (...args) => markers.push(args),
  };
  const map = new TemporalMinimap({ width: 5, height: 5, getContext: () => context });
  const session = new DuplicativeSession(identity, fixed());
  session.die(10, 'health');
  session.die(10, 'health');
  const coverage = session.mapCoverage.bind(session);
  session.mapCoverage = (...args) => { lookups++; return coverage(...args); };
  map.paint(session);
  map.paint(session);
  assert.equal(lookups, 25);
  assert.deepEqual(backgrounds[0], backgrounds[1]);
  assert.deepEqual(markers, [[2, 2, 1, 1], [1, 1, 3, 3], [2, 2, 1, 1], [1, 1, 3, 3]]);

  session.move(1, p(1.5, .5));
  map.paint(session, { centerX: .5, centerZ: .5 });
  assert.equal(lookups, 50);
  assert.notDeepEqual(backgrounds[2], backgrounds[1]);
  session.die(2, 'health');
  map.paint(session);
  assert.equal(lookups, 75);
  assert.notDeepEqual(backgrounds[3], backgrounds[2]);
});

test('real canonical source span is identical before and after death, reads and meshes preserve void', () => {
  const original = {seed: 179, generator: LEGACY_GENERATOR, startTime: 5000, dimension: 'overworld'};
  original.spawn = planCanonicalSpawn(openCanonicalOverworld(original));
  const base = new VoxelWorld(original.seed);
  const session = new DuplicativeSession(original, {openSource: openCanonicalOverworld,
    openProjection: ({terrain}) => projectReceipts({voxel: projectBaseVoxel(terrain)})});
  const view = session.view();
  const x = Math.floor(original.spawn.x), z = Math.floor(original.spawn.z);
  const samples = () => Array.from({length: PHYSICAL_LAYER_COUNT}, (_, i) => session.view().get(x, i + PHYSICAL_MIN_Y, z));
  const initial = samples();
  assert.deepEqual(initial, Array.from({length: PHYSICAL_LAYER_COUNT}, (_, i) => base.get(x, i + PHYSICAL_MIN_Y, z)));
  assert.ok(meshChunk(view, Math.floor(x/16), Math.floor(z/16)).length > 0);
  assert.equal(view.get(x + 2, PHYSICAL_MIN_Y, z), 0);
  assert.equal(session.statistics().materializedColumns, 9);
  const hit = raycast(view, [x+.5, original.spawn.y+1.5, z+.5], [0,-1,0], 8);
  assert.ok(hit);
  session.action(5, {domain: 'gather', operation: 'base-voxel', outcome: {cell: hit.hit, before: view.get(...hit.hit), after: 0}});
  assert.equal(session.view().get(...hit.hit), 0);
  session.die(10,'test-reset');
  assert.deepEqual(samples(), initial);
  assert.equal(session.worldTime, original.startTime);
  assert.deepEqual(session.player.pose, original.spawn);
  session.advanceTo(5);
  assert.equal(session.view().get(...hit.hit), 0);
});

test('production profile samples a real upper source through physical Y=256 with column parity', () => {
  // Existing canonical Veilreach seed fixture. No candidate generator substituted.
  const original = {seed: 179, generator: CURRENT_GENERATOR, startTime: 0, dimension: 'overworld'};
  const source = openCanonicalOverworld(original);
  original.spawn = planCanonicalSpawn(source);
  const session = new DuplicativeSession(original, {openSource: openCanonicalOverworld,
    openProjection: () => ({apply: () => true})});
  const x = Math.floor(original.spawn.x), z = Math.floor(original.spawn.z), view = session.view();
  for (let y = PHYSICAL_MIN_Y; y <= PHYSICAL_MAX_Y; y++) assert.equal(view.get(x, y, z), source.natural(x, y, z));
  assert.equal(session.statistics().materializedColumns, 9);
  const upper = createSkylands(original.seed);
  const crown = upper.region(0,0)[0], top = upper.topAt(crown.x,crown.z);
  const flank = [crown.x+2,upper.topAt(crown.x+2,crown.z),crown.z];
  assert.ok(top>19 && flank[1]>19 && source.natural(...flank)>0);
  assert.equal(view.get(crown.x,top,crown.z),0);
  session.arrive(1,'overworld',p(crown.x+.5,crown.z+.5,top+1));
  assert.equal(view.get(crown.x,top,crown.z),source.natural(crown.x,top,crown.z));
  assert.equal(view.get(...flank),0);
  const mesh = meshChunk(view,Math.floor(crown.x/16),Math.floor(crown.z/16),runtimeSectionForY(top));
  assert.ok(mesh.length>0);
  assert.equal(session.statistics().materializedColumns,18);
  session.move(2,p(crown.x+1.5,crown.z+.5,top+1));
  assert.equal(view.get(...flank),source.natural(...flank));
  assert.equal(session.statistics().materializedColumns,21);
});

test('the stock temporal column gate keeps original Breakwater flow and voxel reads in agreement', () => {
  const seed = 27206;
  const generator = WORLD_ASCENSION_BREAKWATER_WASH_GENERATOR;
  const native = () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const ordinary = native(), stock = native();
  const {id, feed, drop} = stock.base.celestialFrontierSpillway;
  assert.equal(id, 'veilreach:watercourse:breakwater-wash');
  assert.deepEqual(feed, [614, 170, 505]);
  assert.deepEqual(drop.at(-1), [615, 155, 505]);

  const adapter = adaptVoxelWorld(stock), terrain = new TemporalTerrain(() => adapter);
  const dimension = 'overworld';
  const view = terrain.view(dimension);
  mountStockColumnGate(stock, view);
  assert.equal(ordinary.get(...feed), WATER_CANDIDATE_ID);
  assert.equal(stock.get(...feed), BLOCK.AIR);
  assert.equal(stock.getPack2State(...feed), undefined);
  assert.equal(stock.set(...drop[0], BLOCK.STONE), false);
  assert.equal(terrain.materializedCount, 0);

  assert.equal(terrain.occupy(dimension, feed[0], feed[2]).length, 9);
  const parity = () => {
    for (const cell of [feed, ...drop]) {
      assert.equal(stock.get(...cell), ordinary.get(...cell));
      assert.deepEqual(stock.getPack2State(...cell), ordinary.getPack2State(...cell));
    }
  };
  parity();
  assert.equal(terrain.natural(dimension, ...feed), BLOCK.AIR);
  const [x, feet, z] = drop.at(-1);
  assert.ok(waterImmersion(view, {x: x + .5, feet, z: z + .5}) > .95);

  const dam = drop[0];
  for (const value of [BLOCK.STONE, BLOCK.AIR]) {
    assert.ok(stock.set(...dam, value));
    assert.ok(ordinary.set(...dam, value));
    for (const _ of drop) {
      assert.deepEqual(stock.advanceNaturalWater(.075), ordinary.advanceNaturalWater(.075));
      parity();
    }
    assert.equal(stock.get(...drop.at(-1)), value === BLOCK.STONE ? BLOCK.AIR : WATER_CANDIDATE_ID);
    assert.deepEqual(stock.save(), ordinary.save());
    assert.deepEqual(stock.pack2Snapshot().cells, []);
    assert.equal(terrain.materializedCount, 9);
  }
});

test('same tick events are ordered by older lifetime then capture sequence, including contested acquisition', () => {
  const observed = [], s = new DuplicativeSession(identity, fixed(observed));
  s.action(20, gather());
  s.action(20, {domain:'storage', operation:'deposit', inventory:[['bag:0',null]], outcome:{container:'chest', qty:1}});
  s.action(21, {domain:'equip', operation:'equip', equipment:[['hand',{item:'pickaxe'}]], outcome:{hand:'pickaxe'}});
  s.die(40,'fall');
  s.action(1, gather('current-quartz'));
  observed.length = 0;
  s.advanceTo(20);
  assert.deepEqual(observed.map(e => [e.actor,e.receipt.domain]), [[1,'gather'],[1,'storage']]);
  assert.deepEqual(s.actorState(2).inventory.get('bag:0'), {item:'current-quartz',count:1});
  assert.equal(s.actorState(1).inventory.has('bag:0'), false);
  s.advanceTo(21);
  assert.equal(s.actorState(1).equipment.get('hand').item, 'pickaxe');
  s.die(50,'fall');
  assert.equal(s.statistics().activeHistoricalLives, 2);
  s.advanceTo(40);
  assert.equal(s.actorState(1), null);
  assert.equal(s.actorState(2).inventory.get('bag:0').item, 'current-quartz');
  s.advanceTo(50);
  assert.equal(s.statistics().activeHistoricalLives, 0);
});

test('recorded regrowth returns the original resource on time and preserves a current replacement', () => {
  const session = new DuplicativeSession(identity, fixed());
  const cell = [0, 2, 0];
  session.action(10, gather());
  session.action(30, { domain: 'farm', operation: 'base-voxel', outcome: { cell, before: BLOCK.AIR, after: BLOCK.STONE } });
  session.die(40, 'health');
  const pristine = DuplicativeSession.restore(session.checkpoint(), fixed());
  pristine.advanceTo(29);
  assert.equal(pristine.view().get(...cell), BLOCK.AIR);
  pristine.advanceTo(30);
  assert.equal(pristine.view().get(...cell), BLOCK.STONE);

  session.action(15, { domain: 'construct', operation: 'base-voxel', outcome: { cell, before: BLOCK.AIR, after: BLOCK.WOOD } });
  const restored = DuplicativeSession.restore(session.checkpoint(), fixed());
  restored.advanceTo(30);
  assert.equal(restored.view().get(...cell), BLOCK.WOOD);
  assert.equal(restored.actorState(1).inventory.get('bag:0').count, 1);
});

test('budget slicing preserves exact ordered receipts, storage, boss, magic and dimensional transitions', () => {
  const receipts = [], original = new DuplicativeSession(identity, fixed(receipts));
  original.move(10,p(1.25,.25,3.2));
  original.arrive(20,'underworld',p(50.25,50.25,-12));
  for (const domain of ['storage','farm','craft','civilization','combat','quest','magic','explore'])
    original.action(25,{domain,operation:'accepted-by-owner',outcome:{id:domain,count:2}});
  original.action(25,{domain:'boss',operation:'cleared',boss:'confirmed-boss',success:true});
  original.die(30,'health');
  const save = original.checkpoint();
  receipts.length = 0;
  original.advanceTo(30);
  const expected = structuredClone(receipts);
  receipts.length = 0;
  const restored = DuplicativeSession.restore(save, fixed(receipts));
  let slices = 0;
  while (!restored.advanceTo(30,{eventBudget:1}).reached) slices++;
  assert.ok(slices > 4);
  assert.deepEqual(receipts, expected);
  assert.deepEqual(restored.statistics(), original.statistics());
  assert.equal(restored.statistics().fastestSuccessful, 25);
  assert.equal(restored.mapCoverage('underworld',50,50).physical, 1);
  assert.equal(restored.mapCoverage('overworld',50,50).historical, 0);
});

test('reset retains discovery but no physical edits, active save restores movement and interleaving', () => {
  const s = new DuplicativeSession(identity, fixed());
  s.move(10,p(3.5,.5));
  s.die(20,'fall');
  assert.equal(s.statistics().materializedColumns, 9);
  assert.deepEqual(s.mapCoverage('overworld',4,0), {historical:1,physical:0});
  s.move(4,p(-1.5,-1.5));
  s.action(5,gather());
  s.advanceTo(12);
  const restored = DuplicativeSession.restore(structuredClone(s.checkpoint()), fixed());
  assert.deepEqual(restored.statistics(), s.statistics());
  assert.deepEqual(restored.actorState(1),s.actorState(1));
  assert.deepEqual(restored.actorState(2),s.actorState(2));
  assert.equal(restored.view().get(0,2,0),0);
  assert.deepEqual(restored.mapCoverage('overworld',4,0), {historical:1,physical:1});
  restored.die(15,'fall');
  assert.equal(restored.view().get(0,2,0),BLOCK.STONE);
});

test('resuming a verified active stream appends byte-identical poses, owner outcomes and death', () => {
  const live = new DuplicativeSession(identity, fixed());
  live.die(7, 'fall');
  live.arrive(8, 'underworld', p(-0, -.5));
  for (let frame = 1; frame <= 3000; frame++) {
    live.move(8 + frame, p(Math.sin(frame) / 4, -.5, 3, Math.cos(frame)));
  }
  const ledger = 'inventory:verified';
  const action = revision => ({domain: 'craft', operation: 'stock-craft',
    inventory: [['pack:0', {item: 'cordage', count: revision}]],
    provenance: {ledger, revision, actor: 'player', source: 'stock', sourceRevision: String(revision),
      attempt: 'craft-' + revision, claim: 'receipt-' + revision}});
  live.action(3008, action(1), {committed: true});
  const before = live.checkpoint(), observed = [];
  assert.ok(before.state.active.data.length > 16384);
  const restored = DuplicativeSession.restore(structuredClone(before), fixed(observed));
  assert.deepEqual(restored.checkpoint(), before);
  assert.deepEqual(observed.filter(row => row.origin === 'restore').map(row => row.eventId), ['2/0', '2/3001']);
  assert.equal(restored.canonicalRevision(ledger), 1);

  for (const session of [live, restored]) {
    session.move(3021, p(-0, -.25, 4, -Math.PI));
    session.action(3021, action(2), {committed: true});
  }
  assert.deepEqual(restored.checkpoint(), live.checkpoint());
  restored.die(3022, 'fall');
  live.die(3022, 'fall');
  assert.deepEqual(restored.checkpoint(), live.checkpoint());
});

test('stock restore can consume privately loaded archives while portable inputs stay intact', () => {
  const initial = new DuplicativeSession(identity, fixed());
  initial.action(5, gather());
  initial.die(15, 'fall');
  initial.advanceTo(6);
  const expected = initial.checkpoint();
  const portable = structuredClone(expected);
  const owned = structuredClone(expected);
  assert.deepEqual(DuplicativeSession.restore(portable, fixed()).checkpoint(), expected);
  assert.deepEqual(portable, expected);
  const recovered = DuplicativeSession.restore(owned, fixed(), {consumeArchive: true});
  assert.deepEqual(recovered.checkpoint(), expected);
  assert.deepEqual(recovered.actorState(1).inventory.get('bag:0'), {item: 'quartz', count: 1});
  assert.equal(owned.recordings[0].data.byteLength, 0);
  assert.deepEqual(owned.state.active, expected.state.active);

  // Views into a shared buffer retain the ordinary copy behavior.
  const borrowed = structuredClone(expected);
  const backing = new Uint8Array(borrowed.recordings[0].data.length + 2);
  backing.set(borrowed.recordings[0].data, 1);
  borrowed.recordings[0].data = backing.subarray(1, backing.length - 1);
  assert.deepEqual(DuplicativeSession.restore(borrowed, fixed(), {consumeArchive: true}).checkpoint(), expected);
  assert.equal(backing.byteLength, expected.recordings[0].data.length + 2);

  const clone = globalThis.structuredClone, unsupported = clone(expected);
  try {
    globalThis.structuredClone = (_value, {transfer} = {}) => {
      assert.ok(transfer?.length);
      throw new DOMException('Archive transfer unavailable', 'DataCloneError');
    };
    assert.deepEqual(DuplicativeSession.restore(unsupported, fixed(), {consumeArchive: true}).checkpoint(), expected);
    assert.deepEqual(unsupported, expected);
  } finally {
    globalThis.structuredClone = clone;
  }
});

test('recorded quest progress restores for the historical actor and keeps the new lifetime independent', () => {
  const questId = 'discovery:quest:frontier-survey-first-ascent';
  const ledger = 'gi2:adventure:windcut-first-ascent';
  const session = new DuplicativeSession(identity, fixed());
  const progress = {status: 'completed', stage: 1, completionClaim: questId + ':complete'};
  const provenance = {ledger, revision: 1, actor: 'player:veilreach', source: 'adventure:quest:complete',
    sourceRevision: '1', attempt: progress.completionClaim, claim: progress.completionClaim};
  const outcome = {domain: 'quest', operation: 'quest-progress', provenance, outcome: {questId, progress}};
  assert.throws(() => session.action(4, {...outcome, provenance: undefined}), /Invalid canonical quest progress/);
  session.action(5, outcome, {committed: true});
  assert.deepEqual(session.actorState(1).quests.get(questId), progress);
  session.die(10, 'health');
  session.advanceTo(5);
  const restored = DuplicativeSession.restore(session.checkpoint(), fixed());
  assert.deepEqual(restored.actorState(1).quests.get(questId), progress);
  assert.equal(restored.actorState(2).quests, undefined);
  assert.equal(restored.canonicalRevision(ledger), 0);
});

test('binary pose codec preserves float bits and verifies checksums, grammar and terminal death', () => {
  const writer = new LifetimeWriter(99);
  writer.append({kind:'move', at:1,pose:p(-0,-3.7499999999999996,1/3,-Math.PI)});
  writer.append({kind:'death',at:Number.MAX_SAFE_INTEGER,cause:'fall'});
  const snapshot = writer.snapshot(), record = new LifetimeRecording(snapshot,true);
  assert.throws(() => record.resumeWriter(), /immutable/);
  const cursor = record.cursor();
  assert.deepEqual(cursor.read().pose,p(-0,-3.7499999999999996,1/3,-Math.PI));
  assert.equal(cursor.nextTick(),Number.MAX_SAFE_INTEGER);
  assert.equal(cursor.read().cause,'fall');
  snapshot.data[0] = 0;
  assert.throws(() => new LifetimeRecording(snapshot,true), /Corrupted/);
  const damaged = record.bytes();
  damaged.data = damaged.data.slice(0,-1);
  damaged.hash = integrity(damaged.data);
  assert.throws(() => new LifetimeRecording(damaged,true), /Truncated/);
  const infiniteX = new Uint8Array([77, 87, 68, 1, 1, 0, 0xc0, 0xf0, 0x7f, 0, 0, 0, 0]);
  assert.throws(() => new LifetimeRecording({ id: 99, count: 1, last: 1, complete: false,
    data: infiniteX, hash: integrity(infiniteX) }, false), /Invalid recorded pose/);
  const partialPose = infiniteX.slice(0, 8);
  assert.throws(() => new LifetimeRecording({ id: 99, count: 1, last: 1, complete: false,
    data: partialPose, hash: integrity(partialPose) }, false), /Truncated lifetime recording/);
  const invalidDimension = new Uint8Array([77, 87, 68, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0]);
  assert.throws(() => new LifetimeRecording({ id: 99, count: 1, last: 1, complete: false,
    data: invalidDimension, hash: integrity(invalidDimension) }, false), /Invalid dimension/);
  assert.throws(() => writer.append({kind:'death',at:1,cause:'twice'}), /ended/);
  const reference = new LifetimeWriter(1);
  reference.append({at:7,kind:'move',pose:p(.5,-.5,12)});
  reference.append({at:12,kind:'death',cause:'fall'});
  const encoded = reference.snapshot();
  assert.equal(Buffer.from(encoded.data).toString('hex'),'4d5744010700c0e03fc02840c0e0bf000005030466616c6c');
  assert.equal(encoded.hash,3175447960);
});

test('accepted owner callbacks receive immutable results and cannot silently drop a replay', () => {
  const s = new DuplicativeSession(identity, fixed());
  const input = gather();
  s.transact(1, () => input);
  input.inventory[0][1].item = 'mutated';
  assert.equal(s.actorState(1).inventory.get('bag:0').item,'quartz');
  s.die(2,'fall');
  const ports = fixed();
  ports.openProjection = () => ({apply: () => false});
  const bad = DuplicativeSession.restore(s.checkpoint(), ports);
  assert.throws(() => bad.advanceTo(1), /did not acknowledge/);
  assert.throws(() => bad.checkpoint(), /halted/);
});

test('current player uses native physics and only accepted motion reveals columns', () => {
  const s = new DuplicativeSession(identity,fixed()), driver = createMotionDriver(s);
  let samples = 0, previous;
  const movement = { sampleMovement(before, after, result) {
    if (previous) assert.deepEqual(before, previous);
    assert.deepEqual([after.x, after.feet, after.z], [s.player.pose.x, s.player.pose.y, s.player.pose.z]);
    assert.equal(typeof result.landed, 'boolean');
    previous = { ...after };
    after.x = 99;
    samples++;
  } };
  for (let i = 0; i < 90; i++) assert.equal(driver.step({forward:1}, movement), true);
  assert.equal(samples, 90);
  assert.ok(s.player.pose.z > 3);
  assert.equal(s.player.pose.y,3);
  assert.equal(s.statistics().materializedColumns, (Math.floor(s.player.pose.z) + 3) * 3);
  const end = s.player.pose;
  s.die(910000,'test-reset');
  driver.step({});
  assert.deepEqual(s.player.pose,identity.spawn);
  s.advanceTo(900000);
  assert.deepEqual(s.actorState(1).pose,end);
});

function nativeStockFixture({seed = 179, generator = CURRENT_GENERATOR} = {}) {
  // Model the IndexedDB request boundary and cloning of checkpoint metadata.
  // This case keeps one active life and does not read the completed-life store.
  let head, abortFinal = false;
  const indexedDB = {
    open() {
      const request = {result: {
        close() {},
        transaction() {
          let write;
          const tx = {
            objectStore(name) {
              if (name === 'lives') return {};
              assert.equal(name, 'heads');
              return {
                get() {
                  const lookup = {result: structuredClone(head)};
                  queueMicrotask(() => lookup.onsuccess());
                  return lookup;
                },
                put(value) { write = structuredClone(value); },
              };
            },
          };
          setImmediate(() => {
            if (abortFinal && write?.previous?.runtime?.pending && write.current.runtime.pending === null) {
              abortFinal = false;
              tx.onabort();
              return;
            }
            if (write) head = write;
            tx.oncomplete();
          });
          return tx;
        },
      }};
      queueMicrotask(() => request.onsuccess());
      return request;
    },
  };
  const openNative = () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  return {indexedDB, seed, openNative, abortFinalCheckpoint() { abortFinal = true; }};
}

test('cold stock recovery refuses a missing checkpoint database without creating it', async () => {
  const created = [];
  let aborted = false;
  const indexedDB = {open(name, version) {
    assert.equal(name, 'mythwrought-duplicative-rpg-checkpoints-v1');
    assert.equal(version, 1);
    const request = {result: {
      createObjectStore: name => created.push(name),
      transaction: () => assert.fail('A missing checkpoint database has no readable rows'),
      close() {},
    }, transaction: {abort() { aborted = true; }}, error: new DOMException('Upgrade aborted', 'AbortError')};
    queueMicrotask(() => {
      request.onupgradeneeded();
      if (aborted) request.onerror();
      else request.onsuccess();
    });
    return request;
  }};
  await assert.rejects(openStockDuplicativeWorld({indexedDB, seed: 179,
    openNative: () => assert.fail('Recovery must not initialize the native source')}), error => {
    assert.deepEqual(created, []);
    assert.match(error.message, /checkpoint is unavailable/);
    return true;
  });
  assert.equal(aborted, true);
});

test('a rejected blocked checkpoint open cannot initialize the database later', async () => {
  const created = [];
  let aborted = false, closed = false;
  const request = {result: {
    createObjectStore: name => created.push(name),
    close() { closed = true; },
  }, transaction: {abort() { aborted = true; }}, error: new DOMException('Upgrade aborted', 'AbortError')};
  const opening = openCheckpointStore({open: () => request}, 'blocked-temporal-checkpoint');
  request.onblocked();
  await assert.rejects(opening, /database open blocked/);
  request.onupgradeneeded();
  if (aborted) request.onerror();
  else request.onsuccess();
  assert.deepEqual(created, []);
  assert.equal(aborted, true);
  assert.equal(closed, false);
});

test('stock lifetime saves resume native momentum and accept older checkpoints that omit it', async () => {
  const settings = nativeStockFixture();
  const {indexedDB, seed} = settings;
  const live = await openStockDuplicativeWorld({...settings, create: true});
  assert.ok(live.step({forward: 1, jump: true}));
  for (let frame = 0; frame < 8; frame++) assert.ok(live.step({forward: 1}));
  const savedPose = live.session.player.pose;
  const savedMovement = live.movementState();
  assert.equal(savedMovement.onGround, false);
  assert.ok(savedMovement.vY > 0 && Math.abs(savedMovement.vZ) > 0);
  const revision = await live.save();
  const checkpoint = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
  try {
    const resumed = await openStockDuplicativeWorld(settings);
    assert.equal(resumed.revision, revision);
    assert.deepEqual(resumed.session.player.pose, savedPose);
    assert.deepEqual(resumed.movementState(), savedMovement);
    for (let frame = 0; frame < 12; frame++) {
      const input = {forward: .5, strafe: -.25};
      assert.ok(live.step(input));
      assert.ok(resumed.step(input));
      assert.deepEqual(resumed.session.player.pose, live.session.player.pose);
      assert.deepEqual(resumed.movementState(), live.movementState());
      assert.deepEqual(resumed.session.statistics(), live.session.statistics());
    }
    resumed.close();

    // Keep the older runtime envelope, with health but no movement record.
    const priorRuntime = {health: 93, pending: null};
    const priorRevision = await checkpoint.commit(String(seed), live.session, revision, {runtime: priorRuntime});
    const legacy = await openStockDuplicativeWorld(settings);
    assert.equal(legacy.health, 93);
    assert.deepEqual(legacy.session.player.pose, live.session.player.pose);
    assert.equal(legacy.movementState().vY, 0);
    legacy.close();

    await checkpoint.commit(String(seed), live.session, priorRevision,
      {runtime: {...priorRuntime, movement: {...savedMovement, jumpBuffer: -1}}});
    await assert.rejects(openStockDuplicativeWorld(settings), /movement requires recovery/);
    const previous = await checkpoint.load(String(seed), {previous: true});
    assert.equal(previous.revision, priorRevision);
    assert.deepEqual(previous.runtime, priorRuntime);
  } finally {
    checkpoint.close();
    live.close();
  }
});

test('stock cold recovery continues both directions of an active original Windcut lift', async () => {
  const original = JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-14/' +
    'duplicative-rpg-original-windcut-upper-v1044-native.json', import.meta.url)));
  assert.deepEqual([original.seed, original.generator], [1775983142, WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR]);
  const settings = nativeStockFixture(original);
  const live = await openStockDuplicativeWorld({ ...settings, create: true });
  const movement = slot => ({ readWind: point => readFrontierLift(slot.world, point) });
  const lift = original.lift;
  const origin = { x: lift.x, feet: lift.lower, z: lift.z };
  assert.deepEqual(readFrontierLift(live.world, origin), lift);
  live.session.arrive(0, 'overworld', { x: lift.x, y: lift.lower, z: lift.z, pitch: 0, yaw: 0 });
  const advance = (slot, input) => assert.ok(slot.step(input, movement(slot)));
  let resumed;
  try {
    for (const [direction, sign] of [['ascending', 1], ['descending', -1]]) {
      advance(live, { jump: true });
      for (let frame = 0; frame < 16; frame++) advance(live, {});
      const prior = live.session.player.pose;
      assert.ok(prior.y > lift.lower && prior.y < lift.upper);
      assert.equal(live.movementState().vY, sign * 8);
      const revision = await live.save();
      resumed = await openStockDuplicativeWorld(settings);
      assert.equal(resumed.revision, revision);
      assert.deepEqual(resumed.session.player.pose, prior);
      assert.deepEqual(resumed.movementState(), live.movementState());
      for (let frame = 0; frame < 8; frame++) {
        advance(live, {});
        advance(resumed, {});
        assert.deepEqual(resumed.session.player.pose, live.session.player.pose, direction + ' must continue without another jump');
        assert.deepEqual(resumed.movementState(), live.movementState());
      }
      resumed.close();
      resumed = null;
    }
  } finally {
    resumed?.close();
    live.close();
  }
});

function nativeStockGI2({initialState, validateState, plan}) {
  const scope = {worldId: 'stock', profileId: 'player', generation: 'lifetime-one'};
  const host = {scope, initialState, validateState, plan,
    readContext: () => ({...scope, actorId: 'player', mode: 'survival', active: true, writable: true}),
    canInitialize: () => true,
  };
  let bytes = gameplayTransition(undefined, {kind: 'initialize'}, host).next;
  return (kind, request) => {
    const change = gameplayTransition(bytes, {kind, request}, host);
    if (Object.hasOwn(change, 'next')) bytes = change.next;
    return change.result;
  };
}

test('stock retries earlier accepted GI2 outcomes without changing current inventory or poisoning recovery', async () => {
  const settings = nativeStockFixture();
  const live = await openStockDuplicativeWorld({...settings, create: true});
  const checkpoint = await openCheckpointStore(settings.indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
  const transition = nativeStockGI2({
    initialState: '{"cordage":0}',
    validateState: raw => Number.isSafeInteger(JSON.parse(raw).cordage),
    plan(request, raw) {
      const next = JSON.stringify({cordage: JSON.parse(raw).cordage + 1});
      return {claim: request.attemptId, state: next, outcome: next};
    },
  });
  let attestations = 0, projections = 0, wrongAttestation = false;
  const binding = {
    ledger: 'gi2:frontier-gathering',
    owner: {
      commit: request => transition('commit', request),
      recover: request => transition('recover', request),
      read() {
        attestations++;
        const state = transition('read');
        return wrongAttestation ? {...state, revision: state.revision + 1} : state;
      },
    },
    map({cordage}, _receipt, ownerState) {
      assert.equal(JSON.parse(ownerState).cordage, cordage);
      return {domain: 'craft', operation: 'frontier-handcraft', inventory: [['cordage', {count: cordage}]]};
    },
    project() { projections++; },
  };
  const request = revision => ({actorId: 'player', source: 'stock:cordage', sourceRevision: 'woven-fibre',
    attemptId: 'craft-' + revision, expectedRevision: revision, evidence: '{}'});
  let recovered;
  try {
    const first = request(0);
    assert.equal((await live.commitOwner(binding, first)).receipt.revision, 1);
    assert.equal((await live.commitOwner(binding, request(1))).receipt.revision, 2);
    const accepted = live.session.checkpoint();
    const replay = await live.commitOwner(binding, first);
    assert.equal(replay.replayed, true);
    assert.equal(replay.receipt.revision, 1);
    assert.deepEqual(live.session.checkpoint(), accepted);
    assert.equal(live.session.actorState(1).inventory.get('cordage').count, 2);
    assert.equal(live.paused, false);
    assert.equal(attestations, 2);
    assert.equal(projections, 2);

    await checkpoint.commit(String(settings.seed), live.session, live.revision, {runtime: {
      health: 100, pending: {ledger: binding.ledger, request: first, at: live.session.clock, lifetime: 1},
    }});
    live.close();
    recovered = await openStockDuplicativeWorld(settings);
    assert.equal(recovered.paused, true);
    assert.equal((await recovered.recoverOwner(binding)).replayed, true);
    assert.equal(recovered.paused, false);
    assert.deepEqual(recovered.session.checkpoint(), accepted);
    assert.equal(recovered.session.actorState(1).inventory.get('cordage').count, 2);
    assert.equal(attestations, 2);
    assert.equal(projections, 2);
    assert.equal(transition('read').revision, 2);

    wrongAttestation = true;
    await assert.rejects(recovered.commitOwner(binding, request(2)), /Owner receipt and current state differ/);
    assert.equal(recovered.session.canonicalRevision(binding.ledger), 2);
    assert.equal(projections, 2);
    recovered.close();

    wrongAttestation = false;
    recovered = await openStockDuplicativeWorld(settings);
    assert.equal((await recovered.recoverOwner(binding)).receipt.revision, 3);
    assert.equal(recovered.session.canonicalRevision(binding.ledger), 3);
    assert.equal(recovered.session.actorState(1).inventory.get('cordage').count, 3);
    assert.equal(projections, 3);
  } finally {
    recovered?.close();
    checkpoint.close();
    live.close();
  }
});

async function verifyStockRushRecovery(interruptCheckpoint) {
  const settings = nativeStockFixture({seed: 1775983142, generator: WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR});
  const live = await openStockDuplicativeWorld({...settings, create: true});
  const checkpoint = await openCheckpointStore(settings.indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
  // Use the original v1020 upper-course rush and its last native approach.
  const cell = [421, 167, 275];
  assert.equal(live.world.get(...cell), BLOCK.AIR);
  live.session.arrive(10000, 'overworld', p(420.5, 275.5, 167));
  const before = live.world.get(...cell);
  assert.equal(before, GLEAMSTEP_RUSH_ID);
  const outcome = {cell, before, after: BLOCK.AIR};
  const transition = nativeStockGI2({initialState: '{"fiber":0}',
    validateState: raw => [0, 1].includes(JSON.parse(raw).fiber),
    plan: request => ({claim: request.attemptId, state: '{"fiber":1}', outcome: JSON.stringify(outcome)}),
  });
  const request = {actorId: 'player', source: 'harvest:foraging:gleamstep-rush', sourceRevision: '0',
    attemptId: 'frontier-harvest-refused-projection', expectedRevision: 0, evidence: '{}'};
  let projections = 0, recovering = live, reopened;
  const binding = {ledger: 'gi2:frontier-gathering', owner: {
    commit: input => transition('commit', input), recover: input => transition('recover', input),
    read: () => transition('read'),
  }, map(result, _receipt, state) {
    return {domain: 'gather', operation: 'base-voxel', outcome: result, inventory: [['fiber', {count: JSON.parse(state).fiber}]]};
  }, project({outcome: {cell, after}}) {
    projections++;
    if (!interruptCheckpoint && projections === 1) throw Error('Original harvested cell refused projection');
    assert.ok(recovering.world.set(...cell, after));
  }};
  try {
    const initial = live.session.checkpoint();
    if (interruptCheckpoint) settings.abortFinalCheckpoint();
    await assert.rejects(live.commitOwner(binding, request), interruptCheckpoint ? /transaction aborted/ : /refused projection/);
    assert.equal(live.world.get(...cell), interruptCheckpoint ? BLOCK.AIR : before);
    assert.equal(live.paused, true);
    assert.equal(transition('read').revision, 1);
    const accepted = live.session.checkpoint();
    const staged = await checkpoint.load(String(settings.seed));
    assert.deepEqual(staged.runtime.pending.request, request);
    assert.deepEqual(staged.state, initial.state);

    if (interruptCheckpoint) {
      live.close();
      recovering = await openStockDuplicativeWorld(settings);
      assert.equal(recovering.revision, staged.revision);
      assert.equal(recovering.paused, true);
      assert.equal(recovering.world.get(...cell), before);
    }
    assert.equal((await recovering.recoverOwner(binding)).receipt.revision, 1);
    assert.equal(recovering.world.get(...cell), BLOCK.AIR);
    assert.equal(projections, 2);
    assert.equal(recovering.paused, false);
    assert.equal(recovering.revision, staged.revision + 1);
    assert.deepEqual(recovering.session.checkpoint(), accepted);
    assert.equal(recovering.session.actorState(1).inventory.get('fiber').count, 1);
    recovering.close();
    reopened = await openStockDuplicativeWorld(settings);
    assert.equal(reopened.world.get(...cell), BLOCK.AIR);
    assert.equal(reopened.paused, false);
    assert.deepEqual(reopened.session.checkpoint(), accepted);
    assert.equal((await checkpoint.load(String(settings.seed))).runtime.pending, null);
    assert.equal(transition('read').revision, 1);
  } finally {
    reopened?.close();
    if (recovering !== live) recovering.close();
    checkpoint.close();
    live.close();
  }
}

test('stock recovery completes a previously accepted Frontier voxel projection in the same lifetime',
  () => verifyStockRushRecovery(false));

test('stock cold recovery captures the original pending rush after the final checkpoint transaction aborts',
  () => verifyStockRushRecovery(true));

test('stock can recover the same GI2 attempt after both owner replies are unavailable', async () => {
  const settings = nativeStockFixture();
  const live = await openStockDuplicativeWorld({...settings, create: true});
  const checkpoint = await openCheckpointStore(settings.indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1');
  const transition = nativeStockGI2({initialState: '{"cordage":0}',
    validateState: raw => Number.isSafeInteger(JSON.parse(raw).cordage),
    plan(request, raw) {
      const state = JSON.stringify({cordage: JSON.parse(raw).cordage + 1});
      return {claim: request.attemptId, state, outcome: state};
    },
  });
  const request = {actorId: 'player', source: 'artifice:recipe:cordage', sourceRevision: '0',
    attemptId: 'stock-cordage-lost-owner-replies', expectedRevision: 0, evidence: '{}'};
  const recoveries = [];
  let unavailable = true, malformed = false, projections = 0, cold;
  const binding = {ledger: 'gi2:frontier-gathering', owner: {
    commit(input) {
      const result = transition('commit', input);
      if (unavailable) throw Error('Owner commit reply unavailable');
      return malformed ? {...result, receipt: {...result.receipt, request: {...input, evidence: 'different'}}} : result;
    },
    recover(input) {
      recoveries.push(input);
      if (unavailable) throw Error('Owner recovery reply unavailable');
      return transition('recover', input);
    },
    read: () => transition('read'),
  }, map({cordage}) {
    return {domain: 'craft', operation: 'frontier-handcraft', inventory: [['cordage', {count: cordage}]]};
  }, project() { projections++; }};
  try {
    const initial = live.session.checkpoint();
    await assert.rejects(live.commitOwner(binding, request), /Owner recovery reply unavailable/);
    assert.equal(live.paused, true);
    assert.equal(live.step({forward: 1}), false);
    assert.equal(transition('read').revision, 1);
    assert.equal(projections, 0);
    const staged = await checkpoint.load(String(settings.seed));
    assert.deepEqual(staged.state, initial.state);
    assert.deepEqual(staged.runtime.pending.request, request);

    unavailable = false;
    assert.equal((await live.recoverOwner(binding)).receipt.revision, 1);
    assert.equal(live.paused, false);
    assert.deepEqual(recoveries, [request, request]);
    assert.equal(projections, 1);
    assert.equal(live.session.actorState(1).inventory.get('cordage').count, 1);
    const accepted = live.session.checkpoint();
    live.close();
    cold = await openStockDuplicativeWorld(settings);
    assert.deepEqual(cold.session.checkpoint(), accepted);
    assert.equal(cold.session.actorState(1).inventory.get('cordage').count, 1);
    assert.equal((await checkpoint.load(String(settings.seed))).runtime.pending, null);

    malformed = true;
    await assert.rejects(cold.commitOwner(binding, {...request, attemptId: 'different-cordage', expectedRevision: 1}),
      /Recovered canonical attempt does not match/);
    assert.ok(cold.session.fault);
    assert.equal(projections, 1);
  } finally {
    cold?.close();
    checkpoint.close();
    live.close();
  }
});

test('a save during historical backlog preserves the partially reached movement target', () => {
  const observed = [], live = new DuplicativeSession(identity, fixed(observed));
  const craft = operation => ({domain: 'craft', operation});
  live.action(5000, craft('first'));
  live.action(5000, craft('second'));
  live.action(12000, craft('later'));
  live.die(20000, 'fall');

  observed.length = 0;
  const driver = createMotionDriver(live);
  assert.equal(driver.step({forward: 1}, {eventBudget: 1}), false);
  assert.equal(live.clock, 5000);
  assert.equal(driver.stepTarget, 10000);
  assert.equal(live.advanceTo(live.clock).reached, true);
  assert.deepEqual(observed.map(row => row.receipt.operation), ['first', 'second']);
  const replayed = [], resumed = DuplicativeSession.restore(live.checkpoint(), fixed(replayed));
  const recovered = createMotionDriver(resumed, driver.movementState(), driver.stepTarget);
  assert.equal(recovered.backlog, true);
  assert.throws(() => createMotionDriver(resumed, undefined, 4999), /movement target requires recovery/);
  assert.throws(() => createMotionDriver(resumed, undefined, 15001), /movement target requires recovery/);

  assert.ok(driver.step({forward: 1}));
  assert.ok(recovered.step({forward: 1}));
  assert.equal(resumed.clock, 10000);
  assert.equal(recovered.stepTarget, null);
  assert.deepEqual(replayed.map(row => row.receipt.operation), ['first', 'second']);
  assert.deepEqual(recovered.movementState(), driver.movementState());
  assert.deepEqual(resumed.checkpoint(), live.checkpoint());
});

test('instance batching processes all visible actors, spatial culling leaves simulation intact', () => {
  const lives = INSTANCES_PER_BATCH + 8;
  const s = new DuplicativeSession(identity, fixed());
  for (let i = 1; i <= lives; i++) s.die(100, 'fall');
  const batch = new EchoInstances(), groups = [];
  const size = batch.collect(s, {dimension:'overworld', x:.5,y:3,z:.5},
    (lod, buffer, count) => groups.push([lod, count, buffer[0]]));
  assert.equal(size,lives);
  assert.deepEqual(groups,[['near',INSTANCES_PER_BATCH,0],['near',8,0]]);
  assert.equal(batch.collect(s, {dimension:'overworld',x:150,y:3,z:150}, () => {}),0);
  assert.equal(s.statistics().activeHistoricalLives,lives);
  s.advanceTo(100);
  assert.equal(s.statistics().activeHistoricalLives,0);
});

test('a genuine seeded legacy landmark is exposed column by column through the same world reader', () => {
  const seed = 179;
  const options = {heightAt: terrainHeight, baseAt: baseBlock};
  let landmark;
  for (let cx = -5; cx < 30 && !landmark; cx++)
    for (let cz = -5; cz < 30 && !landmark; cz++) {
      const plan = voxelLandmarksForChunk(cx,cz,seed,options);
      if (plan.sites.some(site => site.kind === 'watchtower' || site.kind === 'arch')) landmark = plan;
    }
  assert.ok(landmark?.blocks.size);
  const cells = [...landmark.blocks].map(([key,id]) => [...key.split(',').map(Number),id]);
  const [x,,z] = cells[0];
  const s = new DuplicativeSession({...identity,generator:LEGACY_GENERATOR,spawn:p(x+.5,z+.5,20)},
    {openSource:openCanonicalOverworld,openProjection:()=>({apply:()=>true})});
  const view = s.view();
  const outside = cells.filter(([a,,c]) => Math.abs(a-x)>1 || Math.abs(c-z)>1);
  assert.ok(outside.length);
  assert.ok(cells.some(([a,b,c,id]) => view.get(a,b,c)===id));
  for (const [a,b,c] of outside) assert.equal(view.get(a,b,c),0);
  const [tx,ty,tz,id] = outside.at(-1);
  s.move(100,p(tx+.5,tz+.5,20));
  assert.equal(view.get(tx,ty,tz),id);
});

test('construction and destruction have a deterministic shared projection while each life keeps its own outcomes', () => {
  const s = new DuplicativeSession(identity, fixed());
  const occupied = [0,3,0];
  const construct = (before,after,item) => ({domain:'construct',operation:'base-voxel',
    outcome:{cell:occupied,before,after},inventory:[['bag:0',{item}]]});
  s.action(10,construct(BLOCK.AIR,BLOCK.WOOD,'first builder'));
  s.action(15,{domain:'destroy',operation:'base-voxel',
    outcome:{cell:occupied,before:BLOCK.WOOD,after:BLOCK.AIR}});
  s.die(20,'fall');
  s.action(5,construct(BLOCK.AIR,BLOCK.STONE,'second builder'));
  s.advanceTo(10);
  assert.equal(s.view().get(...occupied),BLOCK.WOOD);
  assert.equal(s.actorState(1).inventory.get('bag:0').item,'first builder');
  assert.equal(s.actorState(2).inventory.get('bag:0').item,'second builder');
  s.advanceTo(15);
  assert.equal(s.view().get(...occupied),BLOCK.AIR);
});

test('asynchronous canonical commits are fenced and their accepted receipts survive reload', async () => {
  const {canonicalOutcome} = await import('../src/duplicative-rpg/canonical-receipts.mjs');
  const s = new DuplicativeSession(identity,fixed());
  let finish;
  const pending = s.transactOwner(4,() => new Promise(resolve => {finish=resolve;}));
  assert.throws(() => s.advanceTo(5), /Reentrant/);
  assert.throws(() => s.checkpoint(), /Reentrant/);
  const row = {revision:1,claim:'validated-claim',request:{actorId:'player',source:'owner:craft',
    sourceRevision:'recipe-v1',attemptId:'a1',expectedRevision:0},outcome:'{"count":4}'};
  const convert = outcome => ({domain:'craft',operation:'canonical-craft',outcome,inventory:[['pouch',{count:4}]]});
  finish(canonicalOutcome(row,convert,{ledger:'GI2'}));
  assert.equal(await pending,true);
  assert.equal(s.canonicalRevision('GI2'),1);
  const restored = DuplicativeSession.restore(s.checkpoint(),fixed());
  assert.equal(restored.canonicalRevision('GI2'),1);
  assert.deepEqual(restored.actorState(1).inventory.get('pouch'),{count:4});
  await assert.rejects(restored.transactOwner(5,async()=>canonicalOutcome(row,convert,{ledger:'GI2'})), /gap or duplicate/);
});

test('one creation selector exposes three official modes and recognizes existing Creative and RPG labels', async () => {
  const {GAME_MODES,resolveGameMode} = await import('../src/duplicative-rpg/game-mode.mjs');
  assert.deepEqual(GAME_MODES.map(m=>m.label),['Freeplay','RPG','Duplicative RPG']);
  assert.equal(resolveGameMode('creative',{historical:true}),'freeplay');
  assert.equal(resolveGameMode('survival',{historical:true}),'rpg');
  assert.equal(resolveGameMode(undefined,{historical:true}),'rpg');
  assert.equal(resolveGameMode('duplicative-rpg'),'duplicative-rpg');
  assert.throws(()=>resolveGameMode(undefined),/Unknown/);
});

test('only an absent world mode record falls back to historical RPG', async () => {
  const {GAME_MODES, readWorldGameMode, persistWorldGameMode} = await import('../src/duplicative-rpg/game-mode.mjs');
  const data = new Map();
  const storage = {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value)};
  const key = seed => worldSlotKey(seed) + '-mode-v1';
  assert.equal(readWorldGameMode(storage, 100), 'rpg');
  assert.equal(data.size, 0);

  for (const [index, {id}] of GAME_MODES.entries()) {
    const seed = 101 + index;
    persistWorldGameMode(storage, seed, id);
    assert.equal(readWorldGameMode(storage, seed), id);
  }
  const historical = JSON.stringify({version: 1, seed: 104, mode: 'creative'});
  storage.setItem(key(104), historical);
  assert.equal(readWorldGameMode(storage, 104), 'freeplay');
  assert.equal(storage.getItem(key(104)), historical);

  // Keep the field count but substitute a damaged key. The embedded value
  // must never select ordinary RPG or permit the mode record to be rewritten.
  const damaged = JSON.stringify({version: 1, seed: 105, gameMode: 'duplicative-rpg'});
  storage.setItem(key(105), damaged);
  assert.throws(() => readWorldGameMode(storage, 105), /mode is damaged/);
  assert.throws(() => persistWorldGameMode(storage, 105, 'rpg'), /mode is damaged/);
  assert.equal(storage.getItem(key(105)), damaged);
});

test('same-tick heap keeps per-life causal order across budget boundaries', () => {
  const observed = [], session = new DuplicativeSession(identity,fixed(observed));
  const action = name => ({domain:'craft',operation:name});
  session.action(7,action('one-a'));
  session.action(7,action('one-b'));
  session.die(8,'fall');
  session.action(7,action('two-a'));
  session.action(7,action('two-b'));
  session.die(8,'fall');
  observed.length = 0;
  assert.equal(session.advanceTo(7,{eventBudget:1}).reached,false);
  assert.throws(()=>session.checkpoint(),/Complete the current replay tick/);
  while (!session.advanceTo(7,{eventBudget:1}).reached) {}
  assert.deepEqual(observed.map(e=>e.receipt.operation),['one-a','one-b','two-a','two-b']);
  session.advanceTo(8);
  assert.equal(session.statistics().activeHistoricalLives,0);
});
