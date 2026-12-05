import assert from 'node:assert/strict';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { bossArena } from '../../src/forgotten-depths/bosses.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { createDungeonDrawProjection } from '../../src/forgotten-depths/draw-projection.mjs';
import { createDungeonEncounterAuthority } from '../../src/forgotten-depths/encounter-authority.mjs';
import { compileEncounters, FD_SPECIES } from '../../src/forgotten-depths/encounters.mjs';
import { spectralArcherProfile, spectralArcherVolley } from '../../src/forgotten-depths/spectral-archer.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createLiveMobSession, mobSaveKey } from '../../src/mobs/live-game.mjs';
import { getSpecies } from '../../src/mobs/species.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';

const qualifyVolley = process.argv.includes('--spectral-volley');
const seed = 180, bytes = new Map();
const storage = { getItem: key => bytes.get(key) ?? null, setItem: (key, value) => bytes.set(key, value), removeItem: key => bytes.delete(key) };
const world = mountClosedV41Entrance(new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))), storage);
const { graph, geometry, furnishing, binding } = world.forgottenDepthsLayout;
const { x, y, z, id: roomId } = geometry.rooms.find(room => room.id === 'r0.2');
const player = [x + .5, y + 1, z + .5], revision = binding.identity.layoutDigest;
assert.equal(world.forgottenDepthsLayout.roomAt({ x: player[0], feet: player[1], z: player[2], onGround: true })?.id, roomId);
const encounters = compileEncounters(graph, geometry, furnishing, binding), arena = bossArena(graph, geometry, furnishing, binding);
const scope = { ...binding.identity, generation: binding.identity.sourceVersion };
const dungeon = { schema: 1, ...binding.identity,
  ...Object.fromEntries(Object.keys(binding.catalog).map(key => [key, []])), discovered: [graph.entrance, roomId] };
const readCell = (...cell) => world.get(...cell);
const observation = { ...scope, revision, roomId, player, live: 0, awake: 0, existingIds: [], occupied: [] };
const [request] = encounters.propose(dungeon, observation, readCell, () => revision).requests;
assert.ok(request);
const authored = FD_SPECIES.find(spec => spec.id === request.speciesId);
// Match authored physical dimensions while using a controlled existing combat profile.
const base = getSpecies('goblin');
const profile = qualifyVolley ? spectralArcherProfile : { ...base, id: authored.id, displayName: authored.name,
  body: { ...base.body, radius: authored.radius, height: authored.height },
  render: { ...base.render, model: authored.id }, interactions: [],
  lifecycle: { replenishes: false, persistence: 'transient' } };
const proposal = { id: request.id, modelId: request.speciesId, center: request.center, revision };
let session, savedEncounter, admittedProfile = false, terminal = false;
const playerDamage = [];
const authority = createDungeonEncounterAuthority({ scope, encounters, arena,
  readLease: () => ({ ...scope, revision, player, roomId, residentAt: () => true, active: true, authorized: true }),
  readState: () => dungeon, readCell, readRevision: () => revision, readEngine: () => session.engine,
  readApprovedProfile: (id, modelId) => admittedProfile && id === proposal.id && modelId === proposal.modelId ? profile : null,
  readTerminal: () => terminal,
  verifyRestore: row => JSON.stringify(row) === JSON.stringify(savedEncounter),
});
function openSession() {
  return createLiveMobSession({ world, seed, storage, resident: () => true,
    biomeAt: () => 'cave', caveAt: () => ({ underground: true }),
    skyAt: () => ({ light: .25, dayPhase: 'night' }),
    playerAt: () => player, sourceRevision: () => revision, encounterAuthority: authority,
    onPlayerDamage: event => playerDamage.push(event) });
}

function auditVolley(actor) {
  player[0] = actor.position[0];
  player[2] = actor.position[2] + 3;
  const start = world.save(), readRevision = () => revision;
  const fire = resident => spectralArcherVolley({ world, actor, target: player, tick: 1, readRevision, resident });
  const clear = fire(() => true);
  assert.equal(clear?.ability, 'aimed-volley');
  assert.equal(clear.hit, true);
  assert.equal(fire(point => point[2] < 94), null);
  const cover = [Math.floor(actor.position[0]), Math.floor(actor.position[1]) + 1, Math.floor(actor.position[2]) + 2];
  assert.equal(world.set(...cover, BLOCK.STONE), true);
  const covered = fire(() => true);
  assert.equal(covered?.hit, false);
  assert.equal(world.set(...cover, BLOCK.AIR), true);
  assert.deepEqual(world.save(), start);
  let frames = 0, warning = false;
  while (frames < 120 && playerDamage.length === 0) {
    session.advance(1 / 30);
    warning ||= session.drawEntities().some(view => view.id === actor.id && view.visual === 'prepare-attack');
    frames++;
  }
  assert.equal(warning, true);
  assert.deepEqual(playerDamage, [{ health: 95, amount: profile.combat.damage, down: false }]);
  assert.equal(session.status().health, 95);
  assert.deepEqual(world.save(), start);
  console.log(JSON.stringify({ seed, generator, roomId, proposal, balanceSource: 'skeleton', combat: profile.combat,
    cover, clear, covered, frames, warning, playerDamage, unchangedWorld: true }, null, 2));
}

function auditAdmission() {
  assert.equal(session.admitDungeonEncounter(proposal), null);
  admittedProfile = true;
  assert.equal(session.engine.spawn(authored.id, proposal.center), null);
  assert.equal(session.admitDungeonEncounter(proposal), proposal.id);
  assert.equal(session.admitDungeonEncounter(proposal), null);
  const actor = session.engine.get(proposal.id);
  assert.equal(actor.encounter, true);
  assert.deepEqual(actor.position, proposal.center);
  if (qualifyVolley) { auditVolley(actor); return; }
  const draw = createDungeonDrawProjection({ scope, encounters, bossPlan: arena.plan,
    readOwnerFrame: authority.readOwnerFrame, readRevision: () => revision });
  assert.equal(draw()[0]?.id, proposal.id);
  assert.equal(session.save(), true);
  const snapshot = JSON.parse(JSON.parse(bytes.get(mobSaveKey(seed))).payload);
  [savedEncounter] = snapshot.engine.entities;
  session.dispose();
  session = openSession();
  assert.equal(session.engine.get(proposal.id).health, profile.combat.health);
  assert.equal(session.engine.damage(proposal.id, profile.combat.health), true);
  assert.equal(session.engine.get(proposal.id).state, 'downed');
  assert.equal(session.engine.recover(proposal.id), false);
  assert.equal(session.engine.transition(proposal.id, 'removed'), false);
  terminal = true;
  assert.equal(authority.reconcile(), 1);
  assert.equal(session.engine.get(proposal.id), undefined);
  assert.equal(session.admitDungeonEncounter(proposal), null);
  console.log(JSON.stringify({ seed, generator, roomId, proposal, authoredBody: [authored.radius, authored.height],
    ordinarySpawnDenied: true, absentProfileDenied: true, controlledProfileOnly: true, nativeCheckpointRestored: true,
    terminalRemovalRequiresOwner: true, duplicateDenied: true }, null, 2));
}

session = openSession();
try { auditAdmission(); } finally { session.dispose(); }
