import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createAetherwildsProvider } from '../src/aetherwilds/provider.mjs';
import { createComposedWorld } from '../src/aetherwilds/composed-world.mjs';
import { diagnoseUnderground25, undergroundOverlay25 } from '../src/aetherwilds/underground-admission-twentyfive.mjs';
import { diagnoseFamily28, familyUnderground28 } from '../src/aetherwilds/underground-family-twentyeight.mjs';
import { diagnoseFamily29, familyUnderground29 } from '../src/aetherwilds/underground-family-twentynine.mjs';
import { diagnoseFamily30, familyUnderground30 } from '../src/aetherwilds/underground-family-thirty.mjs';
import { stepPlayer } from '../src/physics.mjs';
import { collides } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';

const evidence = name => JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/aetherwilds-' + name + '.json', import.meta.url), 'utf8'));
const { seed, sites, pending } = evidence('underground-catalog-survey');
const { classifiedUnderground } = evidence('surface-catalog-reconciliation');
assert.deepEqual([...sites.map(site => site.id), ...pending].sort(), [...classifiedUnderground].sort());

const originalPlacers = new Map([
  ['crypt', [diagnoseUnderground25, undergroundOverlay25]],
  ['family10', [diagnoseFamily28, familyUnderground28]],
  ['family11', [diagnoseFamily28, familyUnderground28]],
  ['family12', [diagnoseFamily28, familyUnderground28]],
  ['family13a', [diagnoseFamily29, familyUnderground29]],
  ['family13b', [diagnoseFamily29, familyUnderground29]],
  ['family14', [diagnoseFamily30, familyUnderground30]],
  ['family15', [diagnoseFamily30, familyUnderground30]],
]);
const raw = createComposedWorld(createAetherwildsProvider({ worldSeed: seed, isolatedCandidate: true }),
  { expandedMorphology: true });
const terrain = createAetherwildsArrival(seed), { world } = terrain;
const sourceMaterial = (x, y, z) => terrain.material(terrain.getVisual(x, y, z))?.id ?? 'aw:air';

function traverse(site, from, to) {
  const player = { x: from.x + .5, feet: from.y + .001, z: from.z + .5, onGround: true,
    yaw: Math.atan2(to.x - from.x, to.z - from.z), pitch: 0, vX: 0, vY: 0, vZ: 0, coyote: .09, jumpBuffer: 0 };
  for (let tick = 0; tick < 700; tick++) {
    const distance = Math.hypot(to.x + .5 - player.x, to.z + .5 - player.z);
    if (distance < .14 && player.onGround) return tick;
    stepPlayer(world, player, { forward: Math.min(1, distance * 6), strafe: 0, jump: false }, 1 / 60);
    assert.equal(collides(world, player.x, player.feet, player.z), false, site.id);
  }
  assert.fail(JSON.stringify({ id: site.id, from, to, player }));
}

assert.equal(terrain.undergroundResidentCount(), 0);
const indexed = new Set(), results = [];
let peakResidentChambers = 0;
for (const site of sites) {
  const [diagnose, overlay] = originalPlacers.get(site.kind);
  const { plan } = diagnose(raw, ...site.anchor, { experimental: true, kind: site.kind, rotation: site.rotation });
  assert.equal(plan?.roomIds[0], site.id);
  const { changes } = overlay(raw, plan, { experimental: true });
  assert.equal(changes.length, site.changes);
  for (const { x, y, z, old, material } of changes) {
    const key = [x, y, z].join(',');
    assert.ok(!indexed.has(key), site.id + ' shares ' + key);
    indexed.add(key);
    assert.equal(raw.cell(x, y, z), old, key);
    assert.ok(old === 'aw:air' || old === raw.surface(x, z).stone, key);
    assert.equal(sourceMaterial(x, y, z), material, key);
  }
  assert.deepEqual(plan.route, site.route);
  const first = plan.route[0], last = plan.route.at(-1);
  const forwardTicks = traverse(site, first, last), reverseTicks = traverse(site, last, first);
  assert.equal(terrain.nearbyLandmark({ x: last.x + .5, feet: last.y + .001, z: last.z + .5, onGround: true }), site.name);
  peakResidentChambers = Math.max(peakResidentChambers, terrain.undergroundResidentCount());
  results.push({ id: site.id, name: site.name, changes: changes.length, carved: plan.carved, lined: plan.lined,
    stations: plan.route.length, forwardTicks, reverseTicks });
}
assert.equal(peakResidentChambers, 4);

const { x, y, z } = sites[0].route.at(-1);
const chunk = [Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y)];
const reopened = terrain.meshChunk(...chunk);
assert.deepEqual(reopened, createAetherwildsArrival(seed).meshChunk(...chunk));
console.log(JSON.stringify({ seed, results, pending, peakResidentChambers, reopenedMeshBytes: reopened.byteLength }, null, 2));
