import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { compileRewardSites } from '../../src/forgotten-depths/rewards.mjs';
import { compileLiveDungeonEncounters } from '../../src/forgotten-depths/encounters.mjs';

const seed = 27051;
const rejectWrite = () => { throw new Error('native survey must not change saves'); };
const storage = { getItem: () => null, setItem: rejectWrite, removeItem: rejectWrite };
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
for (const version of [47, 48, 55]) {
  const generator = `mythwrought-world-ascension-v${version}`;
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const live = new Pack2LiveWorld(base);
  const before = [digest(live.save()), digest(live.pack2Snapshot())];
  const world = mountClosedV41Entrance(live, storage);
  const layout = world.forgottenDepthsLayout;
  assert.ok(layout, `Missing original dungeon layout: ${generator}`);
  const { graph, geometry, furnishing, binding } = layout;
  const reward = compileRewardSites(graph, geometry, furnishing, binding).rows.find(site =>
    site.sourceRef === 'fd:miniboss:vault-keeper' && site.roomId === 'r0.7');
  assert.ok(reward);
  const encounters = compileLiveDungeonEncounters(layout).rows;
  const encounter = encounters.find(row => row.roomId === reward.roomId);
  const route = ['e0', 'e1', 'e4', 'e7'].map(id => {
    const edge = graph.edges.find(edge => edge.id === id);
    const projection = furnishing.gates.find(gate => gate.edgeId === id) ?? null;
    const passage = geometry.corridors.find(corridor => corridor.edgeId === id || corridor.id === id) ?? null;
    return { edge, passage, projection };
  });
  const rooms = ['r0.0', 'r0.1', 'r0.2', 'r0.4', 'r0.7'].map(id => ({
    id,
    room: geometry.rooms.find(room => room.id === id),
    actorCounts: encounters.filter(row => row.roomId === id).map(row => [row.id, row.kind, row.members.length]),
  }));
  const after = [digest(world.save()), digest(world.pack2Snapshot())];
  assert.deepEqual(after, before);
  console.log(JSON.stringify({ seed, version, generator, source: world.forgottenDepthsSource,
    identity: binding.identity, lowest: base.lowestUnderworldLanding, route, rooms, reward, encounter,
    untouchedTerrainAndPack2: before }));
}
