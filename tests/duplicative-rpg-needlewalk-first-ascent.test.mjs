import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {GAMEPLAY_DB, GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {openNeedlewalkRegister} from '../src/age-of-integration/needlewalk-register.mjs';
import {mountNeedlewalkVaultTrap} from '../src/age-of-integration/needlewalk-vault-traps.mjs';
import {firstAscentQuest, missingReturnMarkQuest, openFirstAscent, openMissingReturnMark, openReadingNeedle,
  openNeedleSettles, openReturnRoute, openSealedRegister, openUnderCrown, readingNeedleQuest, readWindcutSurveyorLore,
  returnRouteQuest, sealedRegisterQuest, settlesNeedleQuest, underCrownQuest} from '../src/age-of-integration/windcut-survey-adventure.mjs';
import {forwardVector} from '../src/camera.mjs';
import {openStockDuplicativeWorld} from '../src/duplicative-rpg/stock-world.mjs';
import {duplicativeLifePorts} from '../src/duplicative-rpg/stock-world-slots.mjs';
import {FourRegionWorld, fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {worldSlotKey} from '../src/seeds.mjs';
import {crewCordageQuest, openCrewCordageQuest} from '../src/veilreach-expansion/gleamstep-crew-cordage-quest.mjs';
import {observeFrontierHarvest, openGleamstepHarvest} from '../src/veilreach-expansion/gleamstep-harvest.mjs';
import {gleamstepVent, readFrontierLift, windcutVent} from '../src/veilreach-expansion/windcut-lift.mjs';
import {raycast} from '../src/voxel.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';
import {mountNativeWindcutKites, observeOriginalKiteReturns} from './helpers/duplicative-rpg-native-windcut-kites.mjs';

const digest = route => createHash('sha256').update(JSON.stringify(route)).digest('hex');
const readBytes = file => readFile(new URL('../docs/developer-checkpoints/evidence/' + file, import.meta.url));
const read = async file => JSON.parse(await readBytes(file));
const readOriginal = async ({file, sha256}) => {
  const bytes = await readBytes('2026-12-12/' + file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256);
  return JSON.parse(bytes);
};
const exactLeg = ({route, routeSha256, forward, reverse}) => digest(route) === routeSha256 && forward.ok && reverse.ok;

test('v93 stock temporal input earns and recovers all eight original chapters in one life from spawn', async t => {
  const priorKeyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange');
  Object.defineProperty(globalThis, 'IDBKeyRange', {configurable: true, value: {bound: (lower, upper) => ({lower, upper})}});
  t.after(() => {
    if (priorKeyRange) Object.defineProperty(globalThis, 'IDBKeyRange', priorKeyRange);
    else delete globalThis.IDBKeyRange;
  });
  const [ground, branch, stockUpper, original, gleamstepApproach, rushRoute, relayRoute, markRoute, readerRoute, kites, registerSource,
    sparSource, originalRushes] = await Promise.all([
    '2026-12-14/duplicative-rpg-bound-wedge-v1082-native-ground.json',
    '2026-12-14/duplicative-rpg-v93-original-lower-windcut-branch.json',
    '2026-12-14/duplicative-rpg-original-windcut-upper-v1044-native.json',
    '2026-12-12/v737-needlewatch-full-installed.json',
    '2026-12-14/duplicative-rpg-return-windcut-to-gleamstep-v1052-native.json',
    '2026-12-14/duplicative-rpg-v93-original-crew-route.json',
    '2026-12-14/duplicative-rpg-v93-original-bearing-relay-route.json',
    '2026-12-14/duplicative-rpg-v93-original-marker-route.json',
    '2026-12-14/duplicative-rpg-v93-original-reader-route.json',
    '2026-12-12/v688-native-windcut-kite.json',
    '2026-12-12/v734-native-needlewatch-ending.json',
    '2026-12-12/v716-native-needlewalk-spar.json',
  ].map(read).concat(readBytes('2026-12-12/v676-botanical-crew-rush-witnesses.json')));
  const {seed, generator, vent} = branch;
  assert.deepEqual([original.seed, original.generator], [seed, generator]);
  assert.equal(ground.seed, seed);
  assert.ok(gleamstepApproach.seed === seed && gleamstepApproach.forward.ok && gleamstepApproach.reverse.ok &&
    gleamstepApproach.terrainAndPack2Exact);
  assert.equal(digest(gleamstepApproach.route), gleamstepApproach.routeSha256);
  assert.deepEqual([rushRoute.seed, rushRoute.generator, rushRoute.terrainAndPack2Exact], [seed, generator, true]);
  assert.equal(createHash('sha256').update(originalRushes).digest('hex'), rushRoute.sourceFileSha256);
  assert.deepEqual(rushRoute.legs.map(({cell, aim}) => ({cell, aim})), JSON.parse(originalRushes).plants.map(({cell, aim}) => ({cell, aim})));
  assert.ok(rushRoute.legs.every(leg => digest(leg.route) === leg.routeSha256 && leg.forward.ok && leg.reverse.ok));
  assert.ok(original.pass && original.offline && branch.forward.ok && branch.reverse.ok && branch.terrainAndPack2Exact);
  assert.equal(digest(branch.route), branch.sha);
  assert.equal(digest(stockUpper.route), stockUpper.routeSha256);
  assert.deepEqual([relayRoute.seed, relayRoute.generator], [seed, generator]);
  assert.equal(digest(relayRoute.route), 'f72a80cc579eb8455cafac323c463f714d5a426fe1cabb91be1c13a3c3d830df');
  assert.deepEqual([markRoute.seed, markRoute.generator, markRoute.terrainAndPack2Exact], [seed, generator, true]);
  const [starterSource, flintSource, wedgeSource] = await Promise.all(markRoute.sources.map(readOriginal));
  const {twig, flintAndFiber, slate, upperExit} = markRoute.groups;
  const markMaterials = [...twig, ...flintAndFiber, ...slate];
  assert.ok([...markMaterials, upperExit].every(exactLeg));
  assert.deepEqual(markMaterials.map(({cell, aim}) => ({cell, aim})),
    [starterSource.twig, ...starterSource.shards, flintSource.knapping, wedgeSource.wedgeFiber, starterSource.fiber,
      ...flintSource.markSlates].map(({cell, aim}) => ({cell, aim})));
  assert.deepEqual([readerRoute.seed, readerRoute.generator, readerRoute.terrainAndPack2Exact], [seed, generator, true]);
  const [twigs, glass, extraFlint] = await Promise.all(readerRoute.sources.map(readOriginal));
  const {twigShelf, twigOutlier, glass: readerGlass, lichen, upperExit: glassExit} = readerRoute.groups;
  const readerMaterials = [...lichen, ...twigShelf, ...twigOutlier, ...readerGlass];
  assert.deepEqual(readerRoute.priorHarvestCells, [...rushRoute.legs, ...markMaterials].map(({cell}) => cell));
  assert.ok([...readerMaterials, glassExit].every(exactLeg));
  assert.deepEqual(readerMaterials.map(({cell, aim}) => ({cell, aim})),
    [...glass.lichen, ...twigs.twigs.slice(1), extraFlint.found, ...glass.quartz].map(({cell, aim}) => ({cell, aim})));
  assert.equal(kites.seed, seed);
  assert.deepEqual([registerSource.seed, registerSource.generator, registerSource.exactCold], [seed, generator, true]);
  assert.deepEqual([sparSource.seed, sparSource.generator], [seed, generator]);
  assert.deepEqual(JSON.parse(original.needleSettles.bearingSource.request.evidence).pose, relayRoute.originalCraftStance);
  assert.ok(ground.legs.every(leg => digest(leg.route) === leg.routeSha256 && leg.forward.ok && leg.reverse.ok));
  const approach = ground.legs[1].route.findIndex(point => point.join(',') === branch.start.join(','));
  assert.ok(approach > 0);
  const route = [...ground.legs[0].route, ...ground.legs[1].route.slice(1, approach + 1), ...branch.route.slice(1)];
  const {indexedDB, databases} = nativeJournalDatabases();
  const profile = fourRegionProfile(seed, generator);
  const stock = {indexedDB, seed, openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, profile))};
  let slot = await openStockDuplicativeWorld({...stock, create: true});
  const world = slot.world.base;
  const legacy = worldSlotKey(179), oldSave = JSON.stringify({schema: 1, seed: 179, edits: [[42, 64, -42, 3]]});
  const rawStorage = {
    length: 1,
    key: index => index === 0 ? legacy : null,
    getItem: key => key === legacy ? oldSave : null,
    setItem() { assert.fail('Unexpected local-storage write'); },
    removeItem() { assert.fail('Unexpected local-storage removal'); },
  };
  const lifeDb = duplicativeLifePorts(rawStorage, indexedDB, seed, slot.session.player.id).indexedDB;
  const readPlayer = () => {
    const {x, y: feet, z} = slot.session.player.pose;
    return {x, feet, z, onGround: slot.movementState().onGround};
  };
  const readSight = () => {
    const {x, y, z, yaw, pitch} = slot.session.player.pose;
    return {eye: [x, y + 1.55, z], direction: forwardVector(yaw, pitch)};
  };
  const ports = {indexedDB: lifeDb, world: slot.world, temporalCapture: slot, isCurrent: () => true,
    readPlayer, readSight, resident: (x, _y, z) => slot.session.view().hasColumn(x, z)};
  let owner = await openFirstAscent(ports);
  const name = 'mythwrought-duplicative-rpg-life-v1:' + seed + ':1:' + GAMEPLAY_DB;
  const ledgerBytes = scope => databases.get(name).get(GAMEPLAY_STORE).get(JSON.stringify(JSON.stringify(['world:' + seed, generator, scope])));
  const receiptRows = scope => JSON.parse(ledgerBytes(scope)).receipts;
  const receipts = scope => receiptRows(scope).map(({claim, outcome}) => [claim, JSON.parse(outcome)]);
  let hollow, crossing, gathering, crew, mark, fauna, reading, register, trap, sealed, ending;
  const priorFrame = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
  Object.defineProperty(globalThis, 'requestAnimationFrame', {configurable: true, value: callback => setImmediate(callback)});
  function closeOwners() {
    for (const current of [ending, sealed, register, reading, fauna, crew, mark, gathering, crossing, hollow, owner]) current?.dispose();
    ending = sealed = register = reading = fauna = crew = mark = gathering = crossing = hollow = owner = trap = null;
  }
  const completed = owner => () => owner?.status() === 'completed';
  try {
    const gate = world.celestialFrontierGate;
    assert.deepEqual({...windcutVent(gate),lower:gate.launch}, vent);
    assert.deepEqual([slot.session.player.pose.x, slot.session.player.pose.y, slot.session.player.pose.z],
      route[0].map((coordinate, index) => coordinate + (index === 1 ? 0 : .5)));
    assert.equal(await owner.accept(), true);
    assert.equal(await owner.advance(), false);
    const movement = {readWind: player => readFrontierLift(slot.world, player),
      sampleMovement: (before, after, state) => crossing?.sampleMovement(before, after, state)};
    let trapObserved = false;
    let ticks = 0;
    function step(input = {}) {
      assert.ok(slot.step(input, movement));
      if (++ticks % 3 === 0) fauna?.advance(.03);
      if (trap && Math.floor(ticks * 3 / 5) > Math.floor((ticks - 1) * 3 / 5)) {
        trap.step();
        trapObserved ||= trap.status()?.id === 'trap:counterweight-crossing';
        assert.equal(trap.consumeDamage(() => assert.fail(JSON.stringify({trap: trap.status(), player: readPlayer()}))), false);
      }
    }
    function toward(x, feet, z, tolerance = .14) {
      const start = readPlayer();
      const limit = Math.max(600, Math.ceil(Math.hypot(x - start.x, z - start.z) * 35));
      for (let frame = 0; frame < limit; frame++) {
        const current = readPlayer(), dx = x - current.x, dz = z - current.z;
        const distance = Math.hypot(dx, dz);
        if (current.onGround && Math.abs(current.feet - feet) < .035 && distance < tolerance) return;
        step({forward: distance > .085 ? 1 : 0, yaw: Math.atan2(dx, dz)});
      }
      assert.fail(JSON.stringify({target: [x, feet, z], current: readPlayer()}));
    }
    function ride(lift, y, grounded, yaw) {
      step({jump: true, yaw});
      for (let frame = 0; frame < 2400; frame++) {
        const current = readPlayer();
        if (Math.abs(current.feet - y) < .01 && (!grounded || current.onGround)) return;
        step({yaw});
      }
      assert.fail(JSON.stringify({lift, target: y, current: readPlayer()}));
    }
    function approachVent(lift, yaw) {
      for (let frame = 0; frame < 1500; frame++) {
        const current = readPlayer();
        const dx = lift.x - current.x, dz = lift.z - current.z;
        if (Math.hypot(dx, dz) < .13) return;
        step({forward: 1, yaw: yaw ?? Math.atan2(dx, dz)});
      }
      assert.fail(JSON.stringify({lift, current: readPlayer()}));
    }
    function walk(points) {
      for (const [x, feet, z] of points) toward(x + .5, feet, z + .5);
    }
    function descend(lift) {
      approachVent(lift);
      if (readPlayer().feet < lift.upper - .4) ride(lift, lift.upper, false, Math.PI);
      ride(lift, lift.lower, true, Math.PI);
    }
    for (const [x, feet, z] of route.slice(1)) toward(x + .5, feet, z + .5);
    toward(vent.x, vent.lower, vent.z);
    assert.equal(await owner.advance(), true);
    const groundTicks = ticks;
    ride(vent, vent.upper, false, 0);
    for (const [x, feet, z] of stockUpper.route) toward(x + .5, feet, z + .5);
    assert.equal(await owner.advance(), true);
    assert.equal(await owner.complete(), true);
    assert.deepEqual(receipts('adventure:windcut-first-ascent'), original.firstAscent.receipts);
    assert.equal(slot.session.actorState(1).quests.get(firstAscentQuest.id).status, 'completed');
    const ascentTicks = ticks;

    hollow = await openUnderCrown(ports, completed(owner));
    assert.ok(hollow);
    assert.equal(await openReturnRoute(ports, completed(hollow)), null);
    assert.equal(await hollow.accept(), true);
    assert.equal(hollow.canInspect(), false);
    const {x: gateX, z: gateZ, floor} = gate;
    const sill = floor + 1;
    for (const [x, z] of [[gateX + .5, gateZ - 6.65], [gateX + 15.35, gateZ - 6.65], [gateX + 15.35, gateZ + .35]])
      toward(x, sill, z);
    assert.equal(await hollow.advance(), true);
    assert.equal(hollow.canInspect(), false);
    for (const [x, z] of [[gateX + 17.5, gateZ + .35], [gateX + 17.5, gateZ + 3.5]]) toward(x, sill, z);
    const {cell, plant} = world.celestialFrontierLanterncaps.find(({cell}) => cell.join() === original.underCrown.cell.join());
    const {eye} = readSight();
    const [x, y, z] = cell.map((axis, index) => axis + (plant.boxes[1][index] + plant.boxes[1][index + 3]) / 2 - eye[index]);
    step({yaw: Math.atan2(x, z), pitch: Math.atan2(y, Math.hypot(x, z))});
    const sight = readSight();
    assert.deepEqual(raycast(slot.world, sight.eye, sight.direction, 4)?.hit, cell);
    assert.equal(hollow.canInspect(), true);
    assert.equal(await hollow.inspect(), true);
    assert.equal(await hollow.complete(), true);
    assert.deepEqual(receipts('adventure:windcut-under-crown'), original.underCrown.receipts);
    assert.equal(slot.session.actorState(1).quests.get(underCrownQuest.id).status, 'completed');
    assert.deepEqual(readWindcutSurveyorLore(owner, hollow, null).entries.map(({name, text}) => ({name, text})),
      original.surveyorLore.entries.slice(0, 2));
    crossing = await openReturnRoute(ports, completed(hollow));
    assert.equal(crossing?.status(), 'available');
    assert.equal(await crossing.accept(), true);
    assert.equal(await crossing.advance(), false);
    const hollowTicks = ticks;
    for (const [x, z] of [[gateX + 17.5, gateZ + .35], [gateX + 15.35, gateZ + .35], [gateX + 15.35, gateZ - 6.65],
      [gateX + .5, gateZ - 6.65], [gateX + .5, gateZ - 10]]) toward(x, sill, z);
    approachVent(vent, Math.PI);
    if (readPlayer().feet < vent.upper - .4) ride(vent, vent.upper, false, Math.PI);
    ride(vent, vent.lower, true, Math.PI);
    for (const [x, feet, z] of gleamstepApproach.route.slice(1)) toward(x + .5, feet, z + .5);
    const ravine = world.celestialFrontierRavine;
    const vents = [-1, 1].map((side, index) => ({...gleamstepVent(ravine, side), lower: ravine.launches[index]}));
    const [north] = vents;
    assert.deepEqual([north.x, north.lower, north.z], [282.5, 9, 486.3]);
    assert.deepEqual([Math.floor(north.x), north.lower, Math.floor(north.z)], gleamstepApproach.route.at(-1));
    toward(north.x, north.lower, north.z);
    const approachTicks = ticks;
    for (const [index, from] of vents.entries()) {
      const to = vents[1 - index], yaw = index === 0 ? 0 : Math.PI;
      ride(from, from.upper, false, yaw);
      approachVent(to, yaw);
      assert.ok(Math.abs(readPlayer().feet - to.upper) < .4);
      ride(to, to.lower, true, yaw);
      assert.equal(await crossing.advance(), true, 'Record the actual original grounded crossing ' + index);
    }
    assert.equal(await crossing.complete(), true);
    assert.deepEqual(receipts('adventure:gleamstep-return-route'), original.returnRoute.receipts);
    assert.equal(slot.session.actorState(1).quests.get(returnRouteQuest.id).status, 'completed');
    assert.deepEqual(readWindcutSurveyorLore(owner, hollow, crossing).entries.map(({name, text}) => ({name, text})),
      original.surveyorLore.entries);
    assert.equal(slot.world.base.edits.size, 0);
    const crossingTicks = ticks;

    const revision = createMobSourceRevision(slot.world);
    const readEquipped = () => slot.session.actorState(1).equipment.get('frontier-tool')?.itemId ?? null;
    const readTarget = () => observeFrontierHarvest({world: slot.world, player: readPlayer(), ...readSight(),
      residentAt: ports.resident, creative: false, revision: revision(), tool: readEquipped()});
    gathering = await openGleamstepHarvest({...ports, readTarget, readEquipped, readRevision: revision,
      readTime: slot.readWorldTimeMs, readNearbyMolts: request => readPlayer().onGround ? fauna?.nearbyFaunaMolt(request) ?? [] : [],
      projectHarvest: changes => changes.every(([x, y, z, id]) => slot.world.get(x, y, z) === id || slot.world.set(x, y, z, id)),
      readCraftPose() {
        const {x, feet, z, onGround} = readPlayer();
        return onGround ? [x, feet, z] : null;
      }});
    async function gather({cell, aim, route}) {
      walk(route);
      const {eye} = readSight(), [x, y, z] = aim.map((point, index) => point - eye[index]);
      const sight = {yaw: Math.atan2(x, z), pitch: Math.atan2(y, Math.hypot(x, z))};
      step(sight);
      assert.deepEqual(readTarget()?.cell, cell);
      const start = Math.floor(slot.session.clock / 1000);
      assert.ok(gathering.start(start));
      let gathered;
      for (let offset = 1; offset <= 150 && !gathered; offset++) {
        step(sight);
        if (offset % 10 === 0) gathered = await gathering.advance(Math.floor(slot.session.clock / 1000));
      }
      assert.ok(gathered?.ok, JSON.stringify({cell, gathered}));
      assert.equal(slot.world.get(...cell), 0);
    }
    const readHarvest = gathering.adventureEvidence;
    crew = await openCrewCordageQuest({...ports, isCurrent: completed(crossing), readHarvest});
    assert.ok(crew);
    assert.equal(await openMissingReturnMark(ports, completed(crew), readHarvest), null);
    assert.equal(await crew.accept(), true);
    assert.equal(await crew.advance(), false);
    ride(north, north.upper, false, 0);
    for (const leg of rushRoute.legs) {
      await gather(leg);
      assert.equal(await crew.advance(), true);
    }
    assert.equal(await crew.complete(), false);
    const cordage = 'artifice:recipe:cordage';
    assert.equal(await gathering.craft(cordage), true);
    assert.equal(await crew.advance(), true);
    assert.equal(await crew.complete(), true);
    const artifice = receiptRows('frontier-survival-v1');
    assert.deepEqual(artifice.slice(0, 3).map(({outcome}) => JSON.parse(outcome).cell), rushRoute.legs.map(({cell}) => cell));
    const crafted = artifice.at(-1);
    assert.equal(crafted.request.source, cordage);
    assert.deepEqual(JSON.parse(crafted.outcome).outputs, [{itemId: 'artifice:material:cordage', quantity: 1}]);
    assert.deepEqual(slot.session.actorState(1).inventory.get('artifice:material:cordage'), {count: 1});
    const crewRows = receiptRows('adventure:gleamstep-crew-cordage').map(({request, claim, outcome}) =>
      ({source: request.source, claim, outcome: JSON.parse(outcome)}));
    const expectedCrew = structuredClone(original.crewCordage.receipts);
    expectedCrew[4].outcome.claim = expectedCrew[4].claim = crafted.claim;
    assert.deepEqual(crewRows, expectedCrew);
    assert.equal(slot.session.actorState(1).quests.get(crewCordageQuest.id).status, 'completed');
    assert.deepEqual(slot.world.base.save().edits.toSorted(), rushRoute.legs.map(({cell}) => [...cell, 0]).toSorted());
    mark = await openMissingReturnMark(ports, completed(crew), readHarvest);
    assert.equal(mark?.status(), 'available');
    assert.equal(await mark.accept(), true);
    assert.equal(await mark.advance(), false);
    const crewTicks = ticks;
    for (const {route} of rushRoute.legs.toReversed()) walk(route.toReversed().slice(1));
    descend(north);
    walk(gleamstepApproach.route.toReversed().slice(1));
    toward(vent.x, vent.lower, vent.z);
    ride(vent, vent.upper, false, 0);
    for (const [x, feet, z] of stockUpper.route) toward(x + .5, feet, z + .5);
    const spur = world.celestialFrontierNeedlewalk;
    const relay = world.celestialFrontierNeedlewatchRelay;
    assert.deepEqual(relay.sightingLine, relayRoute.originalRelaySighting);
    toward(spur.x + .5, sill, gateZ + .5);
    const junction = relayRoute.route.findIndex(point => point.join() === [relay.entrance[0], sill, gateZ].join());
    assert.ok(junction > 0);
    walk(relayRoute.route.slice(junction));
    assert.equal(await mark.advance(), true);
    assert.equal(await mark.advance(), false);
    assert.equal(await mark.complete(), false);
    assert.deepEqual(receiptRows('adventure:needlewatch-return-mark'), original.returnMark.receipts.slice(0, 2));
    const sightingTicks = ticks;

    walk(relayRoute.route.slice(junction).toReversed().slice(1));
    toward(gateX + .5, sill, gateZ + .5);
    walk(stockUpper.route.toReversed().slice(1));
    descend(vent);
    walk(branch.route.toReversed().slice(1));
    walk(ground.legs[1].route.slice(0, approach).toReversed());
    await gather(twig[0]);
    walk(ground.legs[1].route.slice(1));
    toward(north.x, north.lower, north.z);
    ride(north, north.upper, false, 0);
    for (const leg of flintAndFiber) await gather(leg);
    assert.equal(await gathering.craft('artifice:recipe:bound-wedge'), true);
    const wedge = 'artifice:tool:bound-wedge';
    await slot.recordFrontierTool(wedge);
    assert.equal(readEquipped(), wedge);
    assert.equal(await gathering.craft('artifice:recipe:flint-flake'), true);
    walk(upperExit.route.slice(1));
    descend(north);
    walk(gleamstepApproach.route.toReversed().slice(1));
    toward(vent.x, vent.lower, vent.z);
    ride(vent, vent.upper, false, 0);
    walk(stockUpper.route);
    for (const leg of slate) await gather(leg);
    const originalCraft = original.returnMark.sourceReceipt;
    assert.equal(await gathering.craft(originalCraft.request.source), true);
    assert.equal(await mark.advance(), true);
    assert.equal(await mark.complete(), true);
    const markArtifice = receiptRows('frontier-survival-v1');
    assert.deepEqual(markArtifice.slice(artifice.length).flatMap(({outcome}) => {
      const cell = JSON.parse(outcome).cell;
      return cell ? [cell] : [];
    }), markMaterials.map(({cell}) => cell));
    const plates = markArtifice.at(-1);
    assert.equal(plates.revision, originalCraft.revision);
    assert.equal(JSON.parse(plates.request.evidence).elapsedTicks, JSON.parse(originalCraft.request.evidence).elapsedTicks);
    assert.equal(plates.outcome, originalCraft.outcome);
    assert.deepEqual(slot.session.actorState(1).inventory.get('artifice:material:frontier-survey-marker-plates'), {count: 1});
    const expectedMark = structuredClone(original.returnMark.receipts);
    const realCraft = JSON.stringify({id: plates.request.source, claim: plates.claim, revision: plates.revision});
    expectedMark[2].request.evidence = expectedMark[2].outcome = realCraft;
    assert.deepEqual(receiptRows('adventure:needlewatch-return-mark'), expectedMark);
    assert.equal(slot.session.actorState(1).quests.get(missingReturnMarkQuest.id).status, 'completed');
    assert.deepEqual(slot.world.base.save().edits.toSorted(), [...rushRoute.legs, ...markMaterials].map(({cell}) => [...cell, 0]).toSorted());
    const markTicks = ticks;

    for (const {route} of slate.toReversed()) walk(route.toReversed().slice(1));
    const [kiteX, kiteFeet, kiteZ] = kites.approach;
    toward(kiteX, kiteFeet, kiteZ);
    for (const [dx, dz] of [[0, -10], [-3, -10], [-3, 0], [0, 0], [3, 0], [3, -10], [0, -10], [0, 0]])
      toward(kiteX + dx, kiteFeet, kiteZ + dz);
    const faunaStorage = new Map();
    fauna = mountNativeWindcutKites(slot, {getItem: key => faunaStorage.get(key) ?? null,
      setItem: (key, value) => faunaStorage.set(key, value)}, slot.readWorldTimeMs, {
      allowWrites: () => !slot.inputBlocked,
      allowGatheringSettlementRead: request => slot.authorizesOwnerRead('gi2:frontier-gathering', request),
    });
    assert.equal(gathering.moltAvailable(), false);
    const perchArrival = slot.readWorldTimeMs();
    observeOriginalKiteReturns(fauna, step, kites, 32000);
    for (const [x, feet, z] of kites.origins) {
      toward(x, feet, z + .85);
      fauna.advance(.03);
      assert.ok(fauna.nearbyFaunaMolt().some(({origin}) => origin.join() === [x, feet, z].join()));
      assert.equal((await gathering.collectMolt()).ok, true);
      assert.equal((await gathering.collectMolt()).ok, false);
    }
    fauna.dispose(); fauna = null;
    const moltRows = receiptRows('frontier-survival-v1').slice(markArtifice.length);
    assert.deepEqual(moltRows.map(({request}) => request.source), kites.origins.map(() => 'harvest:foraging:windcut-kite-molt'));
    assert.deepEqual(moltRows.map(({outcome}) => JSON.parse(outcome).origin), kites.origins);
    const moltTimes = moltRows.map(({request}) => {
      const {landedAt, takenAt} = JSON.parse(request.evidence);
      assert.ok(landedAt >= perchArrival && takenAt >= landedAt);
      return [landedAt, takenAt];
    });
    console.log(JSON.stringify({seed, generator, originalMoltOrigins: kites.origins, moltTimes, ticks}));
    toward(kiteX, kiteFeet, kiteZ + .5);
    for (const leg of lichen) await gather(leg);
    for (const {route} of lichen.toReversed()) walk(route.toReversed().slice(1));
    toward(kiteX, kiteFeet, stockUpper.route[0][2] + .5);
    descend(vent);
    walk(branch.route.toReversed().slice(1));
    walk(ground.legs[1].route.slice(0, approach).toReversed());
    for (const leg of twigShelf) await gather(leg);
    for (const {route} of twigShelf.toReversed()) walk(route.toReversed().slice(1));
    walk(ground.legs[0].route.toReversed().slice(1));
    await gather(twigOutlier[0]);
    walk(twigOutlier[0].route.toReversed().slice(1));
    walk(ground.legs[0].route.slice(1));
    walk(ground.legs[1].route.slice(1));
    toward(north.x, north.lower, north.z);
    ride(north, north.upper, false, 0);
    for (const leg of readerGlass) await gather(leg);
    const originalReader = original.readingNeedle.originalReader;
    for (const recipe of ['wooden-peg', 'frontier-kite-vane', 'stone-grit', 'frontier-cut-wind-window',
      'frontier-lichen-dye', 'splitwood-slat', 'frontier-wind-reader']) {
      assert.equal(await gathering.craft('artifice:recipe:' + recipe), true, recipe);
    }
    const readerArtifice = receiptRows('frontier-survival-v1');
    const reader = readerArtifice.at(-1);
    assert.deepEqual(readerArtifice.slice(markArtifice.length).flatMap(({outcome}) => {
      const cell = JSON.parse(outcome).cell;
      return cell ? [cell] : [];
    }), readerMaterials.map(({cell}) => cell));
    assert.equal(reader.request.source, originalReader.request.source);
    assert.equal(reader.revision, originalReader.revision);
    assert.equal(reader.outcome, originalReader.outcome);
    assert.equal(JSON.parse(reader.request.evidence).elapsedTicks, JSON.parse(originalReader.request.evidence).elapsedTicks);
    assert.deepEqual(slot.session.actorState(1).inventory.get('artifice:tool:frontier-wind-reader'), {count: 1});

    reading = await openReadingNeedle(ports, completed(mark), readHarvest);
    assert.ok(reading);
    assert.equal(await reading.accept(), true);
    assert.equal(await reading.advance(), true);
    assert.equal(await reading.advance(), false);
    assert.equal(await reading.complete(), false);
    const readerTicks = ticks;
    walk(glassExit.route.slice(1));
    descend(north);
    walk(gleamstepApproach.route.toReversed().slice(1));
    toward(vent.x, vent.lower, vent.z);
    ride(vent, vent.upper, false, 0);
    walk(stockUpper.route);
    toward(spur.x + .5, sill, gateZ + .5);
    const vault = world.celestialFrontierNeedlewalkVault;
    const [vaultX, vaultFeet, vaultZ] = vault.landmark.point;
    toward(vaultX + .5, vaultFeet, vaultZ + .6);
    assert.equal(await reading.advance(), true);
    assert.equal(await reading.complete(), true);
    const expectedReading = structuredClone(original.readingNeedle.receipts);
    const liveReader = JSON.stringify({id: reader.request.source, claim: reader.claim, revision: reader.revision});
    expectedReading[1].request.evidence = expectedReading[1].outcome = liveReader;
    assert.deepEqual(receiptRows('adventure:needlewatch-reading'), expectedReading);
    assert.equal(slot.session.actorState(1).quests.get(readingNeedleQuest.id).status, 'completed');
    const readingTicks = ticks;

    const vaultPorts = {...ports, resident: ([x, y, z]) => ports.resident(x, y, z)};
    const notifications = [];
    trap = mountNeedlewalkVaultTrap({...vaultPorts, notify: text => notifications.push(text)});
    register = await openNeedlewalkRegister(vaultPorts);
    sealed = await openSealedRegister(ports, completed(reading), register.adventureEvidence, register.observeConcealed);
    assert.ok(trap && register && sealed);
    assert.equal(await openNeedleSettles(ports, completed(sealed), register.adventureEvidence, readHarvest), null);
    assert.equal(await sealed.accept(), true);
    assert.equal(await sealed.advance(), false);
    const originalRegister = registerSource.registerReceipts;
    assert.equal(originalRegister.length, 8);
    assert.ok(vault.hiddenPanel.every(cell => slot.world.base.naturalAndLandmarkBlock(...cell) !== 0));
    const [firstX, firstY, firstZ] = JSON.parse(originalRegister[0].request.evidence).body;
    toward(vaultX + .5, firstY, firstZ);
    toward(firstX, firstY, firstZ);
    for (const row of originalRegister.slice(0, 7)) {
      const [x, y, z] = JSON.parse(row.request.evidence).body;
      toward(x, y, z);
      assert.equal(register.interaction()?.source, row.request.source);
      assert.deepEqual(await register.use(), JSON.parse(row.outcome));
    }
    assert.equal(await sealed.advance(), true);
    assert.equal(await sealed.advance(), false);
    assert.equal(await sealed.complete(), false);
    const [doorX, doorY, doorZ] = vault.hiddenDoor;
    toward(vaultX + .5, doorY, readPlayer().z);
    toward(vaultX + .5, doorY, vaultZ + .5);
    toward(doorX + 2.5, doorY, vaultZ + .5);
    toward(doorX + 2.5, doorY, doorZ - .5);
    assert.equal(trap.status()?.phase, 'ready');
    toward(doorX + 1.83, doorY, doorZ - .5);
    assert.equal(trap.status()?.phase, 'warning');
    toward(doorX + 2.5, doorY, doorZ - .5);
    for (let tick = 0; tick < 200 && trap.status()?.phase !== 'cooldown'; tick++) step();
    assert.equal(trap.status()?.phase, 'cooldown');
    assert.equal(trap.status()?.cycle, 1);
    toward(doorX + .5, doorY, doorZ - .5);
    assert.ok(vault.hiddenPanel.every(cell => slot.world.get(...cell) === slot.world.base.naturalAndLandmarkBlock(...cell)));
    const doorOpening = originalRegister.at(-1);
    assert.equal(register.interaction()?.source, doorOpening.request.source);
    assert.deepEqual(await register.use(), JSON.parse(doorOpening.outcome));
    assert.equal(await sealed.advance(), false);
    const [chamberX, chamberY, chamberZ] = register.adventureEvidence().concealedPoint;
    toward(chamberX + .5, chamberY, chamberZ + .5);
    assert.equal(await sealed.advance(), true);
    assert.equal(await sealed.complete(), true);
    assert.deepEqual(receiptRows('adventure:needlewatch-register'), original.sealedRegister.receipts);
    assert.equal(slot.session.actorState(1).quests.get(sealedRegisterQuest.id).status, 'completed');
    assert.ok(vault.hiddenPanel.every(cell => slot.world.get(...cell) === 0));
    assert.ok(trapObserved);
    assert.equal(notifications.length, 2);
    assert.match(notifications[0], /^Trap warning/);
    assert.match(notifications[1], /active$/);
    assert.equal(slot.health, 100);

    ending = await openNeedleSettles(ports, completed(sealed), register.adventureEvidence, readHarvest);
    assert.ok(ending);
    assert.equal(await ending.accept(), true);
    assert.equal(await ending.advance(), false);
    const relicId = 'veilreach:artifact:surveyors-spirit-level';
    assert.deepEqual(await register.use(), {kind: 'dungeon-reward-taken', room: vault.reward.source,
      awards: [{itemId: relicId, quantity: 1}]});
    assert.equal(await ending.advance(), false);
    assert.deepEqual(await register.use({inspectLevel: true}), JSON.parse(original.needleSettles.levelSource.outcome));
    assert.equal(await ending.advance(), true);
    assert.equal(await ending.advance(), false);
    assert.equal(await ending.complete(), false);
    assert.deepEqual(receiptRows('adventure:needlewatch-level'), original.needleSettles.receipts.slice(0, 2));
    assert.deepEqual(slot.session.actorState(1).inventory.get(relicId), {count: 1});
    assert.equal(slot.session.actorState(1).quests.get(settlesNeedleQuest.id).status, 'active');
    const registerRows = receiptRows(vault.sourceVersion);
    assert.deepEqual(registerRows.slice(0, -2).map(({request, claim, outcome}) => [request.source, claim, outcome]),
      originalRegister.map(({request, claim, outcome}) => [request.source, claim, outcome]));
    assert.equal(registerRows.at(-1).claim, original.needleSettles.levelSource.claim);
    const registerTicks = ticks;

    toward(doorX + .5, doorY, doorZ + .5);
    for (let tick = 0; tick < 220; tick++) step();
    toward(doorX + .5, doorY, doorZ - .15);
    assert.equal(trap.status()?.phase, 'warning');
    assert.equal(trap.status()?.cycle, 2);
    toward(doorX + .5, doorY, doorZ + .5);
    for (let tick = 0; tick < 100; tick++) step();
    toward(doorX + .5, doorY, doorZ - .5);
    assert.equal(trap.status()?.phase, 'cooldown');
    toward(doorX + 2.5, doorY, doorZ - .5);
    toward(doorX + 2.5, doorY, vaultZ + .5);
    toward(vaultX + .5, doorY, vaultZ + .5);
    toward(vaultX + .5, sill, gateZ + .5);
    walk(relayRoute.route.slice(0, junction + 1).toReversed());
    const originalBearing = original.needleSettles.bearingSource;
    const [craftX, craftY, craftZ] = relayRoute.originalCraftStance;
    assert.equal(readEquipped(), wedge);
    assert.deepEqual(slot.session.actorState(1).inventory.get('artifice:material:stone-grit'), {count: 1});
    const {cell: spar, aim: sparAim} = sparSource.found;
    await gather({cell: spar, aim: sparAim, route: [[Math.floor(craftX), Math.floor(craftY), Math.floor(craftZ)]]});
    assert.equal(await gathering.craft(originalBearing.request.source), true);
    const lastCraft = receiptRows('frontier-survival-v1').at(-1);
    assert.equal(lastCraft.revision, originalBearing.revision);
    assert.equal(lastCraft.outcome, originalBearing.outcome);
    assert.equal(JSON.parse(lastCraft.request.evidence).elapsedTicks, JSON.parse(originalBearing.request.evidence).elapsedTicks);
    assert.deepEqual(slot.session.actorState(1).inventory.get('artifice:material:frontier-spirit-level-bearing'), {count: 1});
    assert.equal(await ending.advance(), true);
    assert.equal(await ending.advance(), false);
    assert.equal(await ending.complete(), false);
    walk(relayRoute.route.slice(1));
    assert.equal(await ending.advance(), true);
    assert.equal(await ending.complete(), true);
    const expectedEnding = structuredClone(original.needleSettles.receipts);
    const actualBearing = JSON.stringify({id: lastCraft.request.source, claim: lastCraft.claim, revision: lastCraft.revision});
    expectedEnding[2].request.evidence = expectedEnding[2].outcome = actualBearing;
    assert.deepEqual(receiptRows('adventure:needlewatch-level'), expectedEnding);
    assert.equal(slot.session.actorState(1).quests.get(settlesNeedleQuest.id).status, 'completed');
    const expectedEdits = [...rushRoute.legs, ...markMaterials, ...readerMaterials].map(({cell}) => cell).concat(vault.hiddenPanel, [spar]);
    assert.deepEqual(slot.world.base.save().edits.toSorted(), expectedEdits.map(cell => [...cell, 0]).toSorted());
    assert.equal(slot.health, 100);
    assert.deepEqual(slot.world.pack2Snapshot().cells, []);

    const scopes = ['adventure:windcut-first-ascent', 'adventure:windcut-under-crown', 'adventure:gleamstep-return-route',
      'adventure:gleamstep-crew-cordage', 'adventure:needlewatch-return-mark', 'adventure:needlewatch-reading',
      'adventure:needlewatch-register', 'adventure:needlewatch-level', 'frontier-survival-v1', vault.sourceVersion];
    const ledgers = scopes.map(ledgerBytes);
    const savedState = slot.session.checkpoint().state;
    const savedTime = slot.readWorldTimeMs();
    const savedPose = slot.session.player.pose;
    const actorState = id => {
      const actor = slot.session.actorState(id);
      return {quests: [...(actor.quests ?? [])], inventory: [...actor.inventory], equipment: [...actor.equipment]};
    };
    const previousLife = actorState(1);
    await slot.save();
    const finalRevision = slot.revision;
    closeOwners(); slot.close();
    const coldStart = performance.now();
    slot = await openStockDuplicativeWorld(stock);
    const activeOpenMs = performance.now() - coldStart;
    assert.equal(slot.revision, finalRevision);
    assert.equal(slot.readWorldTimeMs(), savedTime);
    assert.deepEqual(slot.session.checkpoint().state, savedState);
    assert.deepEqual(slot.session.player.pose, savedPose);
    assert.deepEqual(actorState(1), previousLife);

    const cold = {...ports, world: slot.world, temporalCapture: slot};
    gathering = await openGleamstepHarvest({...cold, readTarget: () => null, readCraftPose: () => null,
      readTime: slot.readWorldTimeMs, readRevision: createMobSourceRevision(slot.world),
      projectHarvest: () => assert.fail('Cold Gathering must recover its original temporal projection')});
    owner = await openFirstAscent(cold);
    hollow = await openUnderCrown(cold, completed(owner));
    crossing = await openReturnRoute(cold, completed(hollow));
    crew = await openCrewCordageQuest({...cold, isCurrent: completed(crossing), readHarvest: gathering.adventureEvidence});
    mark = await openMissingReturnMark(cold, completed(crew), gathering.adventureEvidence);
    reading = await openReadingNeedle(cold, completed(mark), gathering.adventureEvidence);
    register = await openNeedlewalkRegister({...cold, resident: ([x, y, z]) => cold.resident(x, y, z)});
    sealed = await openSealedRegister(cold, completed(reading), register.adventureEvidence, register.observeConcealed);
    ending = await openNeedleSettles(cold, completed(sealed), register.adventureEvidence, gathering.adventureEvidence);
    assert.equal(gathering.adventureEvidence().revision, 35);
    assert.deepEqual(register.read().openDoors, ['concealed-stone']);
    for (const [current, quest] of [[owner, firstAscentQuest], [hollow, underCrownQuest], [crossing, returnRouteQuest],
      [crew, crewCordageQuest], [mark, missingReturnMarkQuest], [reading, readingNeedleQuest], [sealed, sealedRegisterQuest],
      [ending, settlesNeedleQuest]]) {
      assert.equal(current?.status(), 'completed');
      assert.deepEqual(current.readJournal('completed').rows.map(({title, status}) => [title, status]), [[quest.name, 'completed']]);
      assert.equal(await current.complete(), false);
    }
    assert.deepEqual(scopes.map(ledgerBytes), ledgers);
    assert.deepEqual(slot.world.base.save().edits.toSorted(), expectedEdits.map(cell => [...cell, 0]).toSorted());
    assert.deepEqual(slot.world.pack2Snapshot().cells, []);
    assert.equal(slot.health, 100);
    assert.equal(rawStorage.getItem(legacy), oldSave);
    console.log(JSON.stringify({activeCold: true, activeOpenMs, finalRevision, ledgerLengths: ledgers.map(bytes => bytes.length),
      activeRecordingBytes: savedState.active.data.length, activeRecordingEvents: savedState.active.count}));

    closeOwners();
    assert.ok(slot.step({}));
    await slot.endLife('fall');
    const ended = slot.session.checkpoint().recordings[0];
    const blank = {quests: [], inventory: [], equipment: []};
    assert.equal(slot.session.player.id, 2);
    assert.deepEqual(actorState(2), blank);
    assert.deepEqual(actorState(1), {...blank, quests: [[firstAscentQuest.id, {status: 'active', stage: 0}]]});
    while (!slot.session.advanceTo(savedState.clock, {eventBudget: 4096}).reached) {}
    assert.equal(slot.readWorldTimeMs(), savedTime);
    assert.deepEqual(actorState(1), previousLife);
    assert.deepEqual(actorState(2), blank);
    await slot.save();
    slot.close();
    const historyStart = performance.now();
    slot = await openStockDuplicativeWorld(stock);
    const historyOpenMs = performance.now() - historyStart;
    assert.equal(slot.session.player.id, 2);
    assert.equal(slot.readWorldTimeMs(), savedTime);
    assert.deepEqual(actorState(1), previousLife);
    assert.deepEqual(actorState(2), blank);
    assert.deepEqual(slot.session.checkpoint().recordings[0], ended);
    assert.deepEqual(scopes.map(ledgerBytes), ledgers);
    assert.equal(rawStorage.getItem(legacy), oldSave);
    console.log(JSON.stringify({seed, generator, groundPoints: route.length, groundSha256: digest(route),
      crownPoints: stockUpper.route.length, groundTicks, ascentTicks, hollowTicks, approachTicks, crossingTicks, crewTicks, sightingTicks,
      markTicks, moltTimes, readerTicks, readingTicks, registerTicks, ticks,
      stockMotion: true, originalFirstAscent: true, originalUnderCrown: true, lanterncap: cell,
      originalReturnRoute: true, gleamstepApproachPoints: gleamstepApproach.route.length,
      originalCrewCordage: true, crewRoutePoints: rushRoute.legs.map(({route}) => route.length),
      originalRelaySighting: relay.sightingLine, originalMarkerCells: markMaterials.map(({cell}) => cell), originalReturnMark: true,
      originalReaderCells: readerMaterials.map(({cell}) => cell), originalReadingNeedle: true, originalVestibule: vault.landmark.point,
      originalRegister: true, originalChamber: [chamberX, chamberY, chamberZ], exactPanelCells: vault.hiddenPanel,
      spiritLevelInspected: true, trapObserved, health: slot.health,
      originalBearing: true, originalBearingSpar: spar, endingRelay: relay.sightingLine,
      historicalCold: true, historyOpenMs, archivedRecordingBytes: ended.data.length}));
  } finally {
    closeOwners();
    slot?.close();
    if (priorFrame) Object.defineProperty(globalThis, 'requestAnimationFrame', priorFrame);
    else delete globalThis.requestAnimationFrame;
  }
});
