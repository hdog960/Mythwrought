import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createForgottenDepthsLiveEncounter } from '../../src/age-of-integration/forgotten-depths-live-encounter.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { STATE_FIELDS } from '../../src/forgotten-depths/state.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { collides } from '../../src/voxel.mjs';

const [output, fixturePath] = process.argv.slice(2);
assert.ok(output && fixturePath, 'Pass a fresh report path and the native --remaining-hatches or --lowest-arena-combat fixture');
const fixture = JSON.parse(await readFile(fixturePath, 'utf8'));
const { seed, generator, dungeon: source } = fixture;
const landing = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-12/v898-native-lowest-to-dungeon-hub.json', import.meta.url), 'utf8'));
assert.deepEqual([seed, generator, source], [landing.seed, landing.generator, landing.dungeon]);

const live = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const pristine = JSON.stringify(live.save());
const entries = new Map();
const storage = { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) };
const world = mountClosedV41Entrance(live, storage);
assert.deepEqual(world.forgottenDepthsSource, source);
const { binding, furnishing, roomAt, projectOpenDoors } = world.forgottenDepthsLayout;
const addHatch = ({ key, approach, stair, lower }) => [
  { from: key.upperRoom, to: key.upperRoom, edge: key.gateId + '-approach', route: approach.route, openAfter: key.gateId },
  { from: key.upperRoom, to: lower, edge: key.gateId, route: stair.route },
];
const checkedHatches = [fixture.secondHatch, fixture.thirdHatch, ...fixture.remainingHatches];
assert.equal(checkedHatches.length, 4);
const course = [
  { from: 'r0.0', to: 'r0.1', edge: 'native-connector', route: landing.route },
  ...fixture.prelude, ...addHatch(fixture), ...checkedHatches.flatMap(hatch => [...hatch.course, ...addHatch(hatch)]),
];
const arena = fixture.lowestArenaCombat && fixture.lowestArena;
const dungeon = { schema: 1, ...binding.identity, ...Object.fromEntries(STATE_FIELDS.map(field => [field, []])),
  discovered: [...new Set([...course.flatMap(({ from, to }) => [from, to]), ...(arena ? [arena.plan.roomId] : [])])] };
const position = ([x, feet, z]) => ({ x, feet, z });
const [x, feet, z] = course[0].route[0];
let player = { x: x + .5, feet, z: z + .5, onGround: true };
let session;
let tick = 0;
const runtime = createForgottenDepthsLiveEncounter({ world, owner: { read: () => ({ dungeon }), isEncounterTerminal: () => false },
  readPlayer: () => player, readSession: () => session, resident: () => true, isCurrent: () => true });
const damage = [];
session = createLiveMobSession({ world, seed, storage, resident: () => true,
  biomeAt: () => null, skyAt: () => null, caveAt: () => ({ underground: true }),
  playerAt: () => [player.x, player.feet, player.z], playerGrounded: () => player.onGround,
  encounterAuthority: runtime.authority, sourceRevision: runtime.readRevision, persistEncounterActors: false,
  physicalSections: true, onPlayerDamage: event => damage.push({ tick, room: roomAt(player)?.id,
    point: [player.x, player.feet, player.z], event }) });

function sample() {
  tick++;
  if (tick % 21 === 0) runtime.admit();
  session.advance(1 / 60);
}
const controller = { collides, stepPlayer(world, target, input, seconds) {
  stepPlayer(world, target, input, seconds);
  player = target;
  sample();
} };
const stages = [];
function walk(route) {
  const traversal = traverseRetainedDescent(world, route.map(position), controller);
  assert.ok(traversal.ok, JSON.stringify(traversal));
  return traversal;
}
function awaitWarning(ability) {
  for (let elapsed = 0; elapsed < 1800 && session.status().health > 0; elapsed++) {
    sample();
    const state = session.dungeonBossStatus();
    if (state?.ability === ability && state.mode === 'warning') {
      const vertices = (session.dungeonBossPicture()?.vertices.length ?? 0) / 9;
      assert.ok(Number.isInteger(vertices) && vertices > 0);
      return { tick, ability, vertices, health: session.status().health };
    }
  }
  assert.fail('Missing original boss warning for ' + ability);
}
let combat;
try {
  for (const { from, to, edge, route, openAfter } of course) {
    walk(route);
    const pauseFrames = to === fixture.thirdHatch.key.roomId ? 45 : 15;
    for (let index = 0; index < pauseFrames; index++) sample();
    if (openAfter) {
      const gate = furnishing.gates.find(row => row.id === openAfter);
      const closed = gate.cells.map(cell => world.get(...cell));
      dungeon.openDoors = [...dungeon.openDoors, openAfter];
      projectOpenDoors(dungeon.openDoors);
      assert.ok(gate.cells.every((cell, index) => world.get(...cell) !== closed[index]));
    }
    stages.push({ from, to, edge, health: session.status().health, tick });
    if (session.status().health === 0) break;
  }
  if (arena && session.status().health > 0) {
    const { plan, approach, passage } = arena;
    const { strikeCourse, rewardCourse } = fixture.lowestArenaCombat;
    const healthAtLastHatch = session.status().health;
    const entrance = walk(approach.route);
    const [first, second, third] = plan.type.moves;
    const warnings = [awaitWarning(first.name)];
    const strike = walk(strikeCourse.route);
    const hits = [];
    for (const health of [66, 58, 50, 42, 34, 26, 18, 10, 2, 0]) {
      const actor = session.engine.get(plan.actorId);
      assert.ok(actor && actor.health > 0 && session.status().health > 0);
      const [x, y, z] = actor.position;
      const eye = [player.x, player.feet + 1.55, player.z];
      const delta = [x - eye[0], y + actor.species.body.height * .58 - eye[1], z - eye[2]];
      const range = Math.hypot(...delta);
      const hit = session.attack(eye, delta.map(value => value / range));
      assert.equal(hit?.health, health);
      hits.push({ tick, actor: actor.id, health, playerHealth: session.status().health });
      for (let index = 0; index < 12; index++) sample();
      if (health === 42) warnings.push(awaitWarning(second.name));
      if (health === 18) warnings.push(awaitWarning(third.name));
    }
    assert.equal(session.engine.get(plan.actorId)?.state, 'downed');
    const rewardApproach = walk(rewardCourse.route);
    combat = { passage, entrance, healthAtLastHatch, strike, warnings, hits, rewardApproach,
      downed: plan.actorId, playerHealth: session.status().health };
  }
} finally {
  session.dispose();
  projectOpenDoors([]);
}
assert.equal(JSON.stringify(live.save()), pristine);
const report = { seed, generator, source, scope: 'Native original guard traversal from the lowest landing with staged room observations',
  framesPerSecond: 60, openedInOrder: dungeon.openDoors, stages, damage, terrainSaveExact: true,
  ...(combat ? { combat } : {}) };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ seed, stages: stages.length, originalHits: damage.length, terminal: stages.at(-1) }));
