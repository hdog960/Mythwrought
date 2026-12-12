import assert from 'node:assert/strict';
import test from 'node:test';
import { createForgottenDepthsBridgeMimics } from '../src/age-of-integration/forgotten-depths-bridge-mimics.mjs';
import { MIMIC_BRIDGE_COLLAPSE_KIND, readCommittedWalkwayCollapses, WALKWAY_COLLAPSE_KIND,
  WALKWAY_COLLAPSE_SOURCE } from '../src/age-of-integration/forgotten-depths-walkway-receipts.mjs';
import { WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR } from '../src/environment-ground.mjs';
import { dungeonCreatureHazard, dungeonCreatureProfile, dungeonHazardHits } from '../src/forgotten-depths/dungeon-creature-combat.mjs';
import { FD_SPECIES } from '../src/forgotten-depths/encounters.mjs';
import { candidateForRegion } from '../src/forgotten-depths/foundation.mjs';
import { buildDungeonGeometry } from '../src/forgotten-depths/geometry.mjs';
import { buildGraph, graphStateBinding } from '../src/forgotten-depths/graph.mjs';
import { furnishDungeon } from '../src/forgotten-depths/interior.mjs';
import { mimicBridgeCatalog } from '../src/forgotten-depths/platforms-mimic-bridges.mjs';
import { spectralArcherProfile } from '../src/forgotten-depths/spectral-archer.mjs';
import { vaultKeeperProfile } from '../src/forgotten-depths/vault-keeper.mjs';

test('the original dungeon roster has native bodies and movement', () => {
  const specialized = new Map([spectralArcherProfile, vaultKeeperProfile].map(profile => [profile.id, profile]));
  for (const original of FD_SPECIES) {
    const profile = specialized.get(original.id) ?? dungeonCreatureProfile(original.id);
    assert.ok(profile, original.id);
    assert.equal(profile.body.radius, original.radius);
    assert.equal(profile.body.height, original.height);
    assert.equal(profile.render.model, original.id);
    assert.equal(profile.movement.capabilities.includes('fly'), original.medium === 'hover');
  }
});

test('dungeon creatures use their original occluded hazards', () => {
  const scenarios = [
    ['ironbound-construct', 'piston-strike', [3.5,-121,.5], [1,-121,0]],
    ['crystal-corruptor', 'crystal-fan', [4.5,-121,.5], [1,-120,0]],
    ['bone-construct', 'bone-slam', [1.5,-121,.5], [1,-121,0]],
    ['cursed-scholar', 'rune-bolt', [3.5,-121,.5], [1,-120,0]],
    ['hollow-sentinel', 'heavy-sweep', [2.5,-121,.5], [1,-121,0]],
    ['drowned-revenant', 'dragging-swipe', [2.5,-121,.5], [1,-121,0]],
    ['hollow-beast', 'straight-charge', [5.5,-121,.5], [1,-121,0]],
    ['dungeon-mimic', 'snap-lunge', [1.5,-121,.5], [1,-120,0]],
    ['forgotten-knight', 'guarded-lunge', [3.5,-121,.5], [1,-120,0]],
    ['crypt-stalker', 'low-pounce', [2.5,-121,.5], [1,-120,0]],
    ['soulbound-guardian', 'ward-pulse', [2.5,-121,.5], [1,-121,0]],
    ['abyssal-warden', 'chain-sweep', [3.5,-121,.5], [1,-120,0]],
    ['ancient-executioner', 'overhead-cleave', [2.5,-121,.5], [1,-119,0]],
    ['grave-crawler', 'skitter-bite', [1.5,-121,.5], [1,-120,0]],
    ['chainbound-horror', 'chain-ring', [2.5,-121,.5], [1,-121,0]],
    ['lantern-shade', 'lantern-flare', [3.5,-120,.5], [1,-120,0]],
    ['tomb-weaver', 'silk-field', [3.5,-121,.5], [1,-121,0]],
  ];
  for (const [id, ability, target, cover] of scenarios) {
    const species = dungeonCreatureProfile('fd-species:' + id);
    const actor = { id, species, encounter: true, position: [.5,-121,.5] };
    const input = { target, actor, tick: 8, readRevision: () => 'original-workshop', resident: () => true };
    const hazard = dungeonCreatureHazard({ ...input, world: { get: () => 0 } });
    assert.equal(hazard.ability, ability);
    assert.equal(dungeonHazardHits(hazard, target), true);
    const covered = dungeonCreatureHazard({ ...input,
      world: { get: (...cell) => cell.every((coordinate, axis) => coordinate === cover[axis]) ? 3 : 0 } });
    assert.equal(dungeonHazardHits(covered, target), false);
    assert.equal(dungeonCreatureHazard({ ...input, world: { get: () => 0 }, resident: point => point !== target }), null);
    assert.equal(dungeonCreatureHazard({ ...input, world: { get: () => 0 }, actor: { ...actor, encounter: false } }), null);
  }
});

test('Rune Wraith preserves its elevated authored orbit and physical cover', () => {
  const species = dungeonCreatureProfile('fd-species:rune-wraith');
  assert.deepEqual(species.movement.capabilities, ['fly']);
  const input = { actor: { id: 'rune-wraith', species, encounter: true, position: [.5,-120,.5] },
    target: [2.5,-120.4,.5], tick: 10, readRevision: () => 'original-archive', resident: () => true };
  const hazard = dungeonCreatureHazard({ ...input, world: { get: () => 0 } });
  assert.equal(hazard.ability, 'arcane-orbit');
  assert.equal(dungeonHazardHits(hazard, input.target), true);
  assert.equal(dungeonHazardHits(hazard, [2.5,-121,.5]), false);
  const covered = dungeonCreatureHazard({ ...input,
    world: { get: (x,y,z) => x === 1 && y === -119 && z === 0 ? 3 : 0 } });
  assert.equal(dungeonHazardHits(covered, input.target), false);
});

test('the original bridge Mimic requires both scoped receipts and the collapsed physical deck', () => {
  const candidate = candidateForRegion(27148, 0, 0);
  const graph = buildGraph(candidate), geometry = buildDungeonGeometry(candidate, graph);
  const furnishing = furnishDungeon(geometry, { architectureVersion: 6 }), view = furnishing.view();
  const binding = graphStateBinding(graph, { profile: WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,
    sourceVersion: 'fd-v48-generated-site-r1' });
  const mimicBridges = mimicBridgeCatalog(geometry, furnishing, binding);
  const bridge = mimicBridges.find(spec => spec.roomId === 'r0.17'), walkway = bridge.walkway;
  const { id, deck } = walkway, cells = new Set(deck.map(String));
  let collapsed = false;
  const [x, feet, z] = bridge.socket.center;
  const player = { x, feet, z: z + 3 };
  const world = { get: (...cell) => collapsed && cells.has(String(cell)) ? 0 : view.materialAt(...cell),
    forgottenDepthsLayout: { mimicBridges, binding, roomAt: () => ({ id: bridge.roomId, cell: [Math.floor(x), feet, Math.floor(z)] }),
      readWalkwayCell: (_, ...cell) => cells.has(String(cell)) ? collapsed ? 'unmodified-air' : 'generated-deck' : null } };
  const owner = createForgottenDepthsBridgeMimics({ world, readPlayer: () => player,
    readEncounterEngine: () => ({ counts: () => ({ total: 0, awake: 0 }), all: () => [] }), resident: () => true, isCurrent: () => true });
  const dungeon = { discovered: [bridge.roomId] };
  const actorId = 'player:forgotten-depths', proposalId = `${graph.dungeonId}/${id}:1`;
  const evidence = JSON.stringify({ id, proposalId, revision: graph.digest, tick: 46, remove: deck });
  const collapse = { claim: `${graph.dungeonId}/${graph.digest}/${id}`, revision: 1,
    request: { actorId, source: WALKWAY_COLLAPSE_SOURCE, sourceRevision: graph.digest, attemptId: id, expectedRevision: 0, evidence },
    outcome: JSON.stringify({ kind: MIMIC_BRIDGE_COLLAPSE_KIND, walkwayId: id, proposalId, cells: deck, layoutDigest: graph.digest }) };
  const readCollapses = receipts => readCommittedWalkwayCollapses({ dungeonId: graph.dungeonId, layoutDigest: graph.digest,
    walkways: furnishing.walkways, collapsed: [id], receipts, actorId, isMimicBridge: owner.warns });
  assert.equal(readCollapses([]), null);
  assert.equal(readCollapses([collapse, collapse]), null);
  assert.equal(readCollapses([{ ...collapse, outcome: '{}' }]), null);
  const earlier = { ...collapse, outcome: JSON.stringify({ ...JSON.parse(collapse.outcome), kind: WALKWAY_COLLAPSE_KIND }) };
  assert.equal(readCollapses([earlier]).get(id).mimic, false);
  const proofs = readCollapses([collapse]);
  assert.equal(proofs.get(id).receiptId, 'gi2:1');
  let request;
  const submit = (source, attemptId, evidence) => {
    request = { actorId, source, sourceRevision: graph.digest, attemptId, expectedRevision: 1, evidence };
    return true;
  };
  assert.equal(owner.requestActor(bridge.id, dungeon, proofs, [], submit), false);
  collapsed = true;
  assert.equal(owner.requestActor(bridge.id, dungeon, new Map(), [], submit), false);
  assert.equal(owner.requestActor(bridge.id, dungeon, readCollapses([earlier]), [], submit), false);
  assert.equal(owner.requestActor(bridge.id, dungeon, proofs, [], submit), true);
  assert.equal(owner.readActor(bridge.id, dungeon, proofs, []), null);
  assert.equal(owner.settle({ ...request, evidence: '{}' }, dungeon, proofs, []), null);
  const { record, claim, outcome } = owner.settle(request, dungeon, proofs, []);
  const actorReceipt = { revision: 2, request, claim, outcome };
  assert.equal(owner.verifiedAdmissions([record], proofs, { receipts: [collapse, actorReceipt] }), true);
  assert.equal(owner.verifiedAdmissions([record], new Map(), { receipts: [collapse, actorReceipt] }), false);
  assert.equal(owner.requestActor(bridge.id, dungeon, proofs, [record], submit), false);
  assert.deepEqual(owner.readActor(bridge.id, dungeon, proofs, [record]).center, bridge.socket.center);
  assert.equal(record.receipt.speciesId, 'fd-species:dungeon-mimic');
});
