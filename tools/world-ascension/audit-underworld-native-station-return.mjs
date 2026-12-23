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

const [output, root, mode, ...options] = process.argv.slice(2);
assert.ok(output && root);
const dialFirst = options.includes('--dial-first');
const readDuringActions = options.includes('--read-stations-in-action-order');
if (readDuringActions) assert.ok(dialFirst);
const approach = JSON.parse(await readFile(root + '/v898-native-lowest-to-dungeon-hub.json', 'utf8'));
const plan = JSON.parse(await readFile(root + '/v921-business-underworld-secret-e24-native.json', 'utf8'));
const { seed, generator, dungeon: source } = plan;
assert.deepEqual(approach.dungeon, source);
const incoming = approach.route.slice(approach.route.findIndex(cell => cell.join(',') === source.socket.join(',')) - 1);
const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
const terrain = new Pack2LiveWorld(base);
const pristine = JSON.stringify(terrain.save());
const items = new Map();
const storage = { getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
const world = mountClosedV41Entrance(terrain, storage);
assert.deepEqual(world.forgottenDepthsSource, source);
const { binding, roomAt, projectOpenDoors } = world.forgottenDepthsLayout;
const state = { schema: 1, ...binding.identity, ...Object.fromEntries(STATE_FIELDS.map(field => [field, []])) };
const [x, feet, z] = incoming[0];
let player = { x: x + .5, feet, z: z + .5, onGround: true };
let session, frame = 0;
const damage = [], defense = [], stages = [];
const runtime = createForgottenDepthsLiveEncounter({ world, owner: { read: () => ({ dungeon: state }), isEncounterTerminal: () => false },
  readPlayer: () => player, readSession: () => session, resident: () => true, isCurrent: () => true });
session = createLiveMobSession({ world, seed, storage, resident: () => true, biomeAt: () => null, skyAt: () => null,
  caveAt: () => ({ underground: true }), playerAt: () => [player.x, player.feet, player.z], playerGrounded: () => player.onGround,
  encounterAuthority: runtime.authority, sourceRevision: runtime.readRevision, persistEncounterActors: false,
  physicalSections: true, onPlayerDamage: event => damage.push({ frame, room: roomAt(player)?.id,
    point: [player.x, player.feet, player.z], event }) });

function advance() {
  const room = roomAt(player)?.id;
  if (room && !state.discovered.includes(room)) state.discovered.push(room);
  if (++frame % 21 === 0) runtime.admit();
  session.advance(1 / 60);
  if (mode !== 'defend' || frame % 6 || !player.onGround || session.status().health === 0) return;
  const eye = [player.x, player.feet + 1.55, player.z];
  const distance = actor => Math.hypot(actor.position[0] - player.x, actor.position[2] - player.z);
  const guards = session.engine.all().filter(actor => actor.id.includes('/encounter:') && actor.health > 0 &&
    actor.grounded && Math.abs(actor.position[1] - player.feet) < 1 && distance(actor) < 3);
  for (const actor of guards.toSorted((a, b) => distance(a) - distance(b))) {
    const [x, y, z] = actor.position;
    const aim = [x - eye[0], y + actor.species.body.height * .58 - eye[1], z - eye[2]];
    const length = Math.hypot(...aim);
    if (!length) continue;
    const hit = session.attack(eye, aim.map(value => value / length));
    if (hit) {
      const positions = dialFirst ? { player: [player.x, player.feet, player.z], actorPoint: [...actor.position] } : {};
      defense.push({ frame, room, ...positions, actor: actor.id, hit, health: session.status().health });
      break;
    }
  }
}
const controller = { collides, stepPlayer(world, target, input, seconds) {
  if (session.status().health === 0) return;
  stepPlayer(world, target, input, seconds);
  player = target;
  advance();
} };
function walk(id, cells) {
  if (session.status().health === 0) return false;
  const walked = traverseRetainedDescent(world, cells.map(([x, feet, z]) => ({ x, feet, z })), controller);
  stages.push({ id, health: session.status().health, frame, walked });
  assert.ok(walked.ok || session.status().health === 0, JSON.stringify({ id, walked }));
  return walked.ok;
}
function pause(frames) {
  for (let i = 0; i < frames && session.status().health > 0; i++) advance();
}
function stationPath({ spec, course, visits, sequence, concealed }) {
  for (const { edge, route } of course) walk(edge, route);
  for (const [index, { station, route }] of visits.entries()) {
    if (readDuringActions && sequence.includes(index)) continue;
    walk(spec.id + ' read ' + station.id, route);
    pause(15);
    walk(spec.id + ' return from ' + station.id, route.toReversed());
  }
  if (concealed) {
    walk('approach the closed original e24', concealed.approach.route);
    pause(15);
    walk('return from the closed original e24', concealed.approach.route.toReversed());
  }
  let atStation;
  for (const index of sequence) {
    if (atStation !== index) {
      if (atStation !== undefined) walk(spec.id + ' leave ' + atStation, visits[atStation].route.toReversed());
      walk(spec.id + ' use ' + index, visits[index].route);
      atStation = index;
      if (readDuringActions) pause(15);
    }
    pause(30);
  }
  walk(spec.id + ' leave last station', visits[atStation].route.toReversed());
  if (concealed && session.status().health > 0) {
    walk('approach original e24 for its staged solved state', concealed.approach.route);
    state.openDoors = [concealed.id];
    projectOpenDoors(state.openDoors);
    const { route } = concealed.passage;
    const join = route.findIndex(cell => cell.join(',') === concealed.anchor.join(','));
    assert.ok(join > 0);
    walk('e24 to original secret', route.slice(join));
    walk('e24 back from original secret', route.toReversed());
  }
  for (const { edge, route } of course.toReversed()) walk('return ' + edge, route.toReversed());
}
try {
  walk('original connector', incoming);
  for (const station of dialFirst ? plan.stations.toReversed() : plan.stations) stationPath(station);
} finally {
  session.dispose();
  projectOpenDoors([]);
}
assert.equal(JSON.stringify(terrain.save()), pristine);
const report = { seed, generator, source, scope: 'Native original station and passage steering with staged observations and gate state',
  mode: mode ?? 'walk', ...(readDuringActions ? { readDuringActions: true } : {}),
  damage, defense, stages, observed: state.discovered, terrainSaveExact: true };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ mode: report.mode, terminal: stages.at(-1), hits: damage.length, downed: defense.filter(row => row.hit.downed).length }));
