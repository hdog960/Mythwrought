import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gatewayBlueprint } from '../src/aetherwilds/gateway.mjs';
import { WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,
  WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR } from '../src/environment-ground.mjs';
import { isCandidateGeologyMaterial } from '../src/living-underworld/protected-entrance-envelope.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED } from '../src/world-ascension/aetherwilds-gateway.mjs';
import { observeAetherwildsPedestal } from '../src/world-ascension/aetherwilds-relic-claim.mjs';
import { auditGatewayConnectors } from './aetherwilds-gateway-connectors.mjs';

const seed = GENERATED_AETHERWILDS_GATEWAY_SEED;
const open = generator => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const prior = open(WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR);
const world = open(WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR);
const original = { terrain: prior.save(), pack2: prior.pack2Snapshot() };
const created = { terrain: world.save(), pack2: world.pack2Snapshot() };
const site = world.base.aetherwildsGatewaySite;
const shape = gatewayBlueprint();
assert.equal(prior.base.aetherwildsGatewaySite, undefined);
assert.equal(site.id, 'aw:gateway:v2:27193:139:-31:123');
assert.equal(site.artifactEligible, true);
assert.deepEqual(world.base.lowestUnderworldLanding, prior.base.lowestUnderworldLanding);
assert.deepEqual(world.base.generatedDungeonSite, prior.base.generatedDungeonSite);
const asWorld = ({ x, y, z }) => [site.origin.x + x, site.origin.y + y, site.origin.z + z];
const descriptors = new Map();
let occupied = 0;
for (const placement of shape.cells) {
  const point = asWorld(placement);
  const id = world.get(...point);
  const symbol = 'aw:' + placement.material;
  const descriptor = world.base.aetherwildsGatewayMaterial(id);
  assert.equal(descriptor.symbol, symbol);
  descriptors.set(symbol, { id: symbol, solid: true, boxes: [[0, 0, 0, 1, 1, 1]] });
  if (prior.get(...point) !== BLOCK.AIR) occupied++;
  if (placement.y === 0) {
    const [x, y, z] = point, support = prior.get(x, y - 1, z);
    assert.notEqual(support, BLOCK.AIR);
    assert.ok(isCandidateGeologyMaterial(support));
    assert.equal(world.get(x, y - 1, z), support);
  }
}
assert.equal(occupied, 279);
for (const { x, y, z } of shape.entrances) {
  const threshold = asWorld({ x, y: y - 1, z });
  assert.notEqual(prior.get(...threshold), BLOCK.AIR);
  assert.equal(world.get(...threshold), prior.get(...threshold));
}
const approach = [
  { x: 57, feet: 0, z: 119 }, { x: 58, feet: -1, z: 118 }, { x: 59, feet: -1, z: 118 },
  { x: 60, feet: -2, z: 118 }, { x: 61, feet: -2, z: 118 }, { x: 62, feet: -2, z: 118 },
  { x: 63, feet: -3, z: 118 },
];
const surface = approach[0];
for (let y = surface.feet + 2; y <= 46; y++) assert.equal(prior.get(surface.x, y, surface.z), BLOCK.AIR);
const anchor = { x: 130, feet: -30, z: 122 };
const connectors = auditGatewayConnectors(prior, site.origin, shape, [...descriptors.values()], anchor,
  approach.at(-1), [10, 245, 10, 245, -37, 16]);
assert.deepEqual(connectors.treadCells, []);
const routes = connectors.routes.map(({ route }) => {
  const course = [...approach, ...connectors.surfaceAccess.projected.route.slice(1), ...route.slice(1)];
  const outbound = traverseRetainedDescent(world, course), inbound = traverseRetainedDescent(world, course.toReversed());
  assert.equal(outbound.ok, true, JSON.stringify(outbound));
  assert.equal(inbound.ok, true, JSON.stringify(inbound));
  const { x, feet, z } = course.at(-1);
  const player = { x: x + .5, feet, z: z + .5, onGround: true };
  const eye = [player.x, player.feet + 1.55, player.z];
  const pedestal = site.pedestal;
  const target = [pedestal.x + .5, pedestal.y + .5, pedestal.z + .5];
  const offset = target.map((coord, axis) => coord - eye[axis]);
  const facing = offset.map(delta => delta / Math.hypot(...offset));
  assert.equal(observeAetherwildsPedestal(world, player, eye, facing, () => true, () => 0)?.site, site);
  return { course, outbound, inbound };
});
assert.deepEqual({ terrain: prior.save(), pack2: prior.pack2Snapshot() }, original);
assert.deepEqual({ terrain: world.save(), pack2: world.pack2Snapshot() }, created);
const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
console.log(JSON.stringify({ seed, site, previousGenerator: WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,
  generator: WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR, originalShape: shape.cells.length,
  occupied, ownerFaces: connectors.ownerFaces, positiveFaceGrowth: connectors.positiveFaceGrowth,
  treads: connectors.treadCells, routes, dungeon: world.base.generatedDungeonSite,
  originalSaveHash: sha256(original), successorSaveHash: sha256(created), savesUnchangedByReplay: true }, null, 2));
