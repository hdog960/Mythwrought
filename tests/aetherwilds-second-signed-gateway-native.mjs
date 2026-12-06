import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gatewayBlueprint } from '../src/aetherwilds/gateway.mjs';
import { meshDepthSection } from '../src/depth-mesh.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { createAetherwildsArrival } from '../src/world-ascension/aetherwilds-arrival.mjs';

const fixture = name => JSON.parse(readFileSync(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-04/aetherwilds-second-signed-gateway-' + name + '.json',
  import.meta.url), 'utf8'));
const witness = fixture('route'), { seed, site } = witness;
const { profile, world: original } = fixture('portable');
const base = new FourRegionWorld(seed, profile), world = new Pack2LiveWorld(base);
assert.deepEqual(base.save(), original);
assert.equal(base.aetherwildsGatewaySite.artifactEligible, true);
assert.deepEqual(base.aetherwildsGatewaySite.origin, site);
const blueprint = gatewayBlueprint();
for (const { x, y, z, material } of blueprint.cells) {
  const id = world.get(site.x + x, site.y + y, site.z + z);
  assert.equal(base.aetherwildsGatewayMaterial(id).symbol, 'aw:' + material);
}
const route = witness.route.map(([x, feet, z]) => ({ x, feet, z }));
const outbound = traverseRetainedDescent(world, route), inbound = traverseRetainedDescent(world, route.toReversed());
assert.ok(outbound.ok && inbound.ok, JSON.stringify({ outbound, inbound }));
assert.equal(outbound.reached, route.length);
assert.equal(inbound.reached, route.length);

const meshes = [];
for (const cx of [8, 9]) for (const cz of [7, 8]) {
  const vertices = meshDepthSection(world, cx, cz, -2, (x, y, z) => world.get(x, y, z), base.aetherwildsGatewayMaterial);
  assert.ok(vertices.byteLength > 0);
  meshes.push({ cx, cz, bytes: vertices.byteLength });
}
const terrain = createAetherwildsArrival(seed), { budget } = terrain.stageArrival();
assert.equal(budget.owners, 4);
assert.ok(budget.staged <= 2 * 1024 * 1024);
assert.deepEqual(base.save(), original);
console.log(JSON.stringify({ seed, site, originalCells: blueprint.cells.length, outbound, inbound, meshes,
  arrival: terrain.arrival, budget, mainWorldPreserved: true }, null, 2));
