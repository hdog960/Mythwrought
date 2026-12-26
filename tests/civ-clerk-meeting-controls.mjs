// Explicit offline control, not a qualification. Run from root with Node 24.
import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { clerkTravelWatch } from './helpers/civ-clerk-meeting.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { inspectLedgerClerk, ledgerService } from '../src/civilization/ordinary-ledger-clerk.mjs';
import { createCitizenWorkday, routePosition } from '../src/civilization/workplace-citizen.mjs';
import { ELDERWOOD_WORKERS } from '../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { MobEngine, FIXED_STEP } from '../src/mobs/engine.mjs';
import { createWorldQuery } from '../src/mobs/world-query.mjs';
import { createM7MobCollisionReader } from '../src/mobs/ecosystem-world-geometry.mjs';
import { physicalRegionAt, runtimeMeshKey, runtimeSectionForY } from '../src/world-height.mjs';
import { planHeightStream } from '../src/world-height-stream.mjs';
import { sectionWindow, sectionChunkRadius } from '../src/depth.mjs';
import { chunkWindow } from '../src/voxel.mjs';

const intents = ledgerService('guildhall').intents;
const stop = [1152.8282527121507, 17, 18674.530636343457];
// Simulated observer samples only. The route and actor in the native checks below come from stock code.
function observer(route, workerId, keys, travel = intents.travel) {
  let frame = 0, ms = 0, elapsed = 0;
  const api = {
    ordinarySettlementStatus: () => ({ saveLease: true }), mobStatus: () => ({ elapsed }),
    frontierFormationResidency: cells => cells.map(cell => {
      const { key } = physicalRegionAt(...cell);
      return { cell, key, resident: keys.has(key) };
    }),
  };
  const watch = runInNewContext('(' + clerkTravelWatch.toString() + ')', {
    window: { __mythwroughtTest: api }, performance: { now: () => ms },
    document: { hidden: false, querySelector: () => ({ dataset: { renderedFrames: frame } }) },
  })({ workerId, route, travel });
  return (actor, intent, seconds = FIXED_STEP, gap = 250) => {
    frame++; ms += gap; elapsed += seconds;
    return watch({ id: workerId, actor, intent, placementRevision: 1, registrationRevision: 1 }, {});
  };
}

test('long rest, tiny progress, changed identity, intent and sample gaps never supply a stall', () => {
  const { travel, rest } = ledgerService('bank').intents, poll = observer([stop], 'bank', new Set(), travel);
  const actor = { id: 'a', grounded: true, state: 'idle', position: [...stop] };
  for (let i = 0; i < 500; i++) assert.equal(poll(actor, rest[0], .15, 900), false);
  for (let i = 0; i < 500; i++) {
    actor.position[0] += .000001;
    assert.equal(poll(actor, travel[1], .15, 900), false);
  }
  for (let i = 0; i < 240; i++) {
    if (i === 60) actor.id = 'b';
    assert.equal(poll(actor, travel[Number(i < 120)], FIXED_STEP, i === 180 ? 3000 : 250), false);
  }
});

test('slow simulation is distinct from a completely stopped mob clock with advancing frames', () => {
  const actor = { id: 'a', grounded: true, state: 'active', position: stop };
  const slow = observer([stop], 'c', new Set()), frozen = observer([stop], 'c', new Set());
  for (let i = 0; i < 160; i++) {
    assert.equal(slow(actor, intents.travel[1], .001), false);
    assert.equal(frozen(actor, intents.travel[1], 0), false);
  }
  assert.equal(frozen(actor, intents.travel[1], 0).refusal.reason, 'mob-clock-stopped');
});

const docs = 'docs/developer-checkpoints/evidence/';
const zip = docs + '2026-12-26/prestige-exact-self-and-fresh-lots-rev992/native-proof-handoff.zip';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = (name, pin) => {
  const path = 'fresh-lots/proofs/mountain-medium-02/' + name;
  const bytes = process.platform === 'win32' ? execFileSync('tar.exe', ['-xOf', zip, path])
    : execFileSync('unzip', ['-p', zip, path]);
  assert.equal(sha(bytes), pin);
  return JSON.parse(bytes);
};
const model = ELDERWOOD_WORKERS.find(m => m.id === 'aw:root-archivist').species;
const species = { ...model, movement: { ...model.movement, stepHeight: 0 } };
for (const [key, nativePin, pairPin] of [
  ['27379_1,24', '59e2dad39bb7aaabc12005936852bfae5dc2b5aaf330e15caa447d40bad02077',
    'f6dfa45a1df8318638c0883d28d926669fc4d0f8252a30e873c40f012fbf69ed'],
  ['27194_24,31', '1dc19d623602415ad8d7b3223bd9efc46bda7dbfe97c1d630c5c4ff79aada090',
    '94346f52dfb593a4ca078477eba9fd3d197e7b729f6a5e6110bcad02e9574ae1'],
]) test(key + ' mounted native route and physical clerk', async () => {
  const source = readFileSync(docs + '2026-12-25/business-pool-03-finance/mountain-medium-02/original.json');
  assert.equal(sha(source), 'f26f962c79449bdc9f7fbc7b29a147af0bbf1579d40decfc8733cdf12594c939');
  const original = JSON.parse(source), base = key + '/native-report.json';
  const report = read(base, nativePin), result = report.results[0], a = result.accepted;
  const { placement, paving } = read(base + '.r4-guildhall-mountain-medium-02.institution.json', pairPin);
  const scope = villagePlacementStageScope(paving), workerId = scope.site + ':guildhall:clerk';
  assert(consecutiveVillageRoadStages(placement, paving, scope));
  const { stage } = openVillagePlacementStage(paving, scope), [plot] = stage.plots;
  assert.deepEqual([result.state, result.canonicalId, result.sourceVersion, a.stageSha256, a.pavedStageSha256,
    scope.site, plot.origin, plot.turns], ['native-placement', original.id, sha(source), sha(placement), sha(paving),
    report.site.id, a.origin, a.turns]);
  await inspectSavedVillageStage(paving, world => {
    const { route, records, council, fixtures } = inspectLedgerClerk(world, original, plot, scope, stage.road.map(r => r.at.join(',')));
    const native = a.interiors.clerk;
    assert.deepEqual([route, records, council, fixtures], [native.route, native.records, native.council, native.fixtures]);
    assert.equal(route.length, 34);
    const home = route[0], shifts = [route.slice(1), route.slice(0, -1).reverse()];
    const owners = [...new Set(route.map(p => physicalRegionAt(...p).key))];
    for (const [x, feet, z] of [home, route.at(-1)]) {
      const sections = sectionWindow(feet, false);
      const window = sections.flatMap(section => chunkWindow(x, z, sectionChunkRadius(section, sections[0]))
        .map(c => ({ ...c, section })));
      const keys = new Set(planHeightStream(world, { x, feet, z, onGround: true }, window, [])
        .map(c => runtimeMeshKey(c.cx, c.cz, c.section)));
      assert(owners.every(k => keys.has(k)));
      const query = createWorldQuery(createM7MobCollisionReader(world), { sectionAt: runtimeSectionForY,
        resident: (cx, cz, s) => keys.has(runtimeMeshKey(cx, cz, s)) });
      const start = (p, paths) => {
        const engine = new MobEngine(query, scope.seed, { resolveSpecies: () => species });
        const id = engine.spawn(species.id, p), day = createCitizenWorkday(paths, p, intents, null, null);
        return { day, step() {
          assert(engine.advanceSelectedFixedStep((mob, dt) => day.command(mob, dt, query.residentAt), [id]));
          return engine.get(id);
        } };
      };
      const subject = start(home, shifts), poll = observer(route, workerId, keys), events = [];
      let after;
      for (let tick = 1; tick <= 1237; tick++) {
        const actor = subject.step(), { intent } = subject.day;
        if (events.at(-1)?.[0] !== intent) events.push([intent, tick]);
        assert.equal(poll(actor, intent), false);
        if (scope.seed === 27379 && tick === 1165) {
          assert.deepEqual(actor.position, stop);
          assert.deepEqual(subject.day.goal, route[4]);
          assert.equal(query.volume(stop, species.body), 'clear');
          assert(query.grounded(stop, species.body));
          assert.deepEqual(shifts[1].flatMap((_, waypoint) => routePosition({ position: stop,
            wait: 0, shift: 1, waypoint }, home, shifts) ? [waypoint] : []), [28]);
        }
        if (tick === 1166) after = actor.position;
      }
      assert.deepEqual(events, [[intents.travel[0], 1], [intents.rest[0], 545],
        [intents.travel[1], 695], [intents.rest[1], 1237]]);
      console.log(JSON.stringify({ key, origin: plot.origin, owners, station: [x, feet, z], events, after }));
      if (scope.seed !== 27379 || x !== home[0]) continue;
      // Negative controls only. Do not modify the source, route, world or banks.
      const wall = [1152.5, 17, 18683.5], from = route[14];
      assert.equal(query.volume(wall, species.body), 'solid');
      const blocked = start(from, [[wall], [from]]), check = observer([from, wall], workerId, keys);
      const away = start(home, shifts), missing = observer(route, workerId, keys);
      for (let i = 0; i < 1165; i++) away.step();
      assert(keys.delete(physicalRegionAt(...stop).key));
      for (const [walk, observe, expected] of [[away, missing, 'dormant'], [blocked, check, 'active']]) {
        if (walk === blocked) keys.add(physicalRegionAt(...stop).key);
        let failure;
        for (let i = 0; i < 150 && !failure; i++) failure = observe(walk.step(), walk.day.intent).refusal;
        assert.equal(failure?.reason, 'stationary-travel-' + expected);
        assert.equal(failure.body.resident, walk === blocked);
        if (walk === away) assert.deepEqual(failure.clerk.actor.position, stop);
        console.log(JSON.stringify({ control: failure.reason, position: failure.clerk.actor.position,
          resident: failure.body.resident, first: failure.first, last: failure.last }));
      }
    }
  }, { allowCompactPack1: true });
});
