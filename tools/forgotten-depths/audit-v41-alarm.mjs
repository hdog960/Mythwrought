import assert from 'node:assert/strict';
import { createForgottenDepthsTraps } from '../../src/age-of-integration/forgotten-depths-traps.mjs';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { alarmCatalog } from '../../src/forgotten-depths/alarms.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';

const seed = 180, storage = { getItem: () => null };
const world = mountClosedV41Entrance(new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))), storage);
const { geometry, furnishing } = world.forgottenDepthsLayout;
const [site] = alarmCatalog(geometry, furnishing);
assert.equal(site.id, 'alarm:r2.15');
const [x, feet, z] = site.plates[1];
let player = { x: x + .5, feet, z: z + .5, onGround: true }, resident = true;
const session = createLiveMobSession({ world, seed, storage, resident: () => resident,
  biomeAt: () => 'cave', caveAt: () => ({ underground: true }),
  skyAt: () => ({ light: .25, dayPhase: 'night' }),
  playerAt: () => [player.x, player.feet, player.z],
});
try {
  // Seed a known resident through the real roster to isolate reaction from population generation.
  const spawn = [x + .5, feet, z - 2.5];
  const id = session.engine.spawn('goblin', spawn);
  assert.ok(id);
  const delivered = [], messages = [];
  const traps = createForgottenDepthsTraps({ world, readPlayer: () => player,
    isCurrent: () => true, resident: () => true, notify: value => messages.push(value),
    deliverAlarm(alert, position) {
      const accepted = session.hearDungeonAlarm(alert, position);
      delivered.push({ alert, position, accepted });
      return accepted;
    },
  });
  const dungeon = { discovered: [site.roomId], disarmedTraps: [] };
  traps.step(dungeon);
  assert.equal(traps.alarmStatus().phase, 'warning');
  assert.ok(traps.alarmPicture().vertices.length > 0);
  for (let tick = 0; tick < site.warning; tick++) traps.step(dungeon);
  assert.deepEqual(traps.alarmStatus(), { id: site.id, phase: 'cooldown', requests: 1, accepted: 1 });
  assert.equal(delivered.length, 1);
  const [{ alert, position }] = delivered;
  assert.equal(session.hearDungeonAlarm({ ...alert, sourceRevision: 'other-layout' }, position), false);
  resident = false;
  assert.equal(session.hearDungeonAlarm(alert, position), false);
  resident = true;
  // Remove sight of the player from this controlled hearing check.
  player = { x: x + 25.5, feet, z: z + 12.5 };
  assert.ok(Math.hypot(player.x - spawn[0], player.z - spawn[2]) > session.engine.get(id).species.perception.sight);
  const visual = () => session.drawEntities().find(actor => actor.id === id)?.visual;
  const before = visual();
  session.advance(1 / 20);
  assert.equal(visual(), 'investigate');
  for (let frame = 0; frame < 8; frame++) session.advance(1 / 20);
  const creature = session.engine.get(id);
  assert.ok(creature.position[2] > spawn[2] + .1);
  assert.deepEqual(session.engine.all().map(actor => actor.id), [id]);
  assert.equal(session.status().health, 100);
  console.log(JSON.stringify({ seed, generator, site, delivered, messages, controlledActor: id, before,
    after: visual(), spawn, position: creature.position, unchangedPopulation: true, unchangedHealth: true }, null, 2));
} finally { session.dispose(); }
