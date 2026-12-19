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
assert.ok(output && fixturePath, 'Pass a fresh upper guard report path and the original dungeon fixture');
const fixture = JSON.parse(await readFile(fixturePath, 'utf8'));
const { seed, generator, dungeon: source } = fixture;
const landing = JSON.parse(await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-12/v898-native-lowest-to-dungeon-hub.json',import.meta.url), 'utf8'));
assert.deepEqual([seed, generator, source], [landing.seed, landing.generator, landing.dungeon]);

const live = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const pristine = JSON.stringify(live.save());
const entries = new Map();
const storage = { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) };
const world = mountClosedV41Entrance(live, storage);
assert.deepEqual(world.forgottenDepthsSource, source);
const { binding, roomAt } = world.forgottenDepthsLayout;
const course=[{from:'r0.0',to:'r0.1',edge:'native-connector',route:landing.route},...fixture.prelude];
const dungeon = { schema: 1, ...binding.identity, ...Object.fromEntries(STATE_FIELDS.map(field => [field, []])),
  discovered: [...new Set(course.flatMap(({ from, to }) => [from, to]))] };
const position = ([x, feet, z]) => ({ x, feet, z });
const [x, feet, z] = course[0].route[0];
let player = { x: x + .5, feet, z: z + .5, onGround: true };
let session;
let tick = 0;
const runtime = createForgottenDepthsLiveEncounter({ world, owner: { read: () => ({ dungeon }), isEncounterTerminal: () => false },
  readPlayer: () => player, readSession: () => session, resident: () => true, isCurrent: () => true });
const damage = [];
const defense = [];
const exposedRooms = new Set(['r0.10','r0.12']);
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
  if (tick % 6 || !player.onGround || session.status().health <= 0) return;
  const room = roomAt(player)?.id;
  if (!exposedRooms.has(room)) return;
  const eye = [player.x, player.feet + 1.55, player.z];
  const distance = actor => Math.hypot(actor.position[0] - player.x, actor.position[2] - player.z);
  const guards = session.engine.all().filter(actor => actor.id.includes('/encounter:') && actor.health > 0 &&
    actor.species.classification === 'hostile' && actor.grounded && Math.abs(actor.position[1] - player.feet) < 1);
  for (const guard of guards.toSorted((a, b) => distance(a) - distance(b))) {
    if (distance(guard) > 5.2) break;
    const [x, y, z] = guard.position;
    const delta = [x - eye[0], y + guard.species.body.height * .58 - eye[1], z - eye[2]];
    const reach = Math.hypot(...delta);
    const hit = session.attack(eye, delta.map(value => value / reach));
    if (!hit) continue;
    defense.push({ tick, room, position: [player.x, player.feet, player.z], aimedAt: guard.id,
      distance: distance(guard), rangedCenterDistance:reach, actorPosition:[...guard.position], healthBefore: guard.health, healthAfter: session.engine.get(guard.id)?.health,
      hit, playerHealth: session.status().health });
    break;
  }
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
try {
  for (const { from, to, edge, route } of course) {
    walk(route);
    for (let frame = 0; frame < 15; frame++) sample();
    const health=session.status().health;
    assert.ok(health>0,JSON.stringify({from,to,edge,health}));
    stages.push({from,to,edge,health,tick});
  }
} finally {
  session.dispose();
}
assert.equal(JSON.stringify(live.save()), pristine);
const defeated=defense.filter(row=>row.hit.downed);
assert.deepEqual(defeated.map(row=>row.aimedAt),[
  source.id+'/'+source.graph+'/encounter:r0.10:member:0',
  source.id+'/'+source.graph+'/encounter:r0.12:member:2',
]);
const report = { seed, generator, source, scope: 'Exact native original v921 upper dungeon defense from the lowest landing with staged room observations',
  framesPerSecond: 60, openedInOrder: dungeon.openDoors, stages, damage, terrainSaveExact: true, defense };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ seed, stages: stages.length, originalHits: damage.length, terminal: stages.at(-1) }));
