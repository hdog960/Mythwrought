import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BIOME130_REGISTERED_IDS } from '../../src/biome130-registry.mjs';
import { applyBlockAction, BLOCK_NAMES, BUILD_MATERIALS } from '../../src/blocks.mjs';
import { MANUAL_FIVE_PACK_NUMERIC_IDS } from '../../src/builder-assets/manual-five-pack.mjs';
import { readRegisteredSnapshot } from '../../src/creative-integration/registry-snapshot.mjs';
import { meshDepthSection } from '../../src/depth-mesh.mjs';
import { ENVIRONMENT_GROUND, WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR, WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR,
  WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as priorGenerator } from '../../src/environment-ground.mjs';
import { GALLERY_CONSTRUCTION_LIMITS } from '../../src/living-underworld/entrance-mesh-costs.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { planUnderworldRegion } from '../../src/living-underworld/worldwide-network.mjs';
import { MOUNTAIN_V8_MATERIAL_IDS } from '../../src/manual-biomes/mountain-v8-materials.mjs';
import { exportM2World, inspectM2WorldExport } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { PACK2_LIVE_IDS } from '../../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { VEILREACH_GRASS_ID } from '../../src/veilreach/flora.mjs';
import { BLOCK, collides, raycast, worldKey } from '../../src/voxel.mjs';
import { createAetherwildsGatewayMaterials } from '../../src/world-ascension/aetherwilds-gateway-materials.mjs';
import { auditGatewayConnectors } from '../../dev-recovery/aetherwilds-gateway-connectors.mjs';

const [root, mode, portable, ...extra] = process.argv.slice(2);
const relic = mode === '--relic-site';
const mounted = mode === '--mounted' || relic;
assert.ok(root && !extra.length && (mounted || mode === undefined && portable === undefined),
  'Pass the pinned Aetherwilds checkout, with optional --mounted or --relic-site and portable output');
const generator = relic ? WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR :
  mounted ? WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR : priorGenerator;
const sourceHead = '8540637a96455919916bc54a32531982a2790ffb';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const moduleAt = file => import(pathToFileURL(resolve(root, 'src/aetherwilds', file)));
const [{ gatewayBlueprint, planRelicEligibility }, { CANDIDATE_MATERIALS }] = await Promise.all([
  moduleAt('gateway.mjs'), moduleAt('material-port.mjs'),
]);
const creative = readRegisteredSnapshot();
const occupied = new Set([...Object.values(BLOCK), ...Object.keys(BLOCK_NAMES).map(Number), ...BUILD_MATERIALS,
  ...MANUAL_FIVE_PACK_NUMERIC_IDS, ...BIOME130_REGISTERED_IDS, ...PACK2_LIVE_IDS, ...Object.values(ENVIRONMENT_GROUND),
  ...MOUNTAIN_V8_MATERIAL_IDS, VEILREACH_GRASS_ID, ...creative.records.map(row => row.id), ...creative.excluded.map(row => row.id)]);
// Preserve the entire inherited low material bands and both cache sentinels.
const reserved = [...occupied, ...Array.from({ length: 600 }, (_, id) => id), 255, 65535];
const materials = createAetherwildsGatewayMaterials(CANDIDATE_MATERIALS, reserved);
assert.throws(() => createAetherwildsGatewayMaterials(CANDIDATE_MATERIALS, [...reserved, materials.entries[0].id]),
  /Invalid scoped Aetherwilds gateway material/);
assert.equal(materials.id('toString'), undefined);

const seed = relic ? 19 : 180;
const site = relic ? { x: 122, y: -27, z: 146 } : { x: 141, y: -31, z: 128 };
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, priorGenerator)));
const before = { base: world.save(), pack2: world.pack2Snapshot() };
const { hub } = planUnderworldRegion(seed, 0, 0).layers[0];
const blueprint = gatewayBlueprint();
const surface = relic ? { x: 61, feet: 7, z: 123 } : { x: 65, feet: 7, z: 151 };
const geometry = auditGatewayConnectors(world, site, blueprint, CANDIDATE_MATERIALS,
  { x: hub.x + 8, feet: hub.y, z: hub.z }, surface, relic ? [24, 160, 80, 180, -36, 12] : undefined);
const placed = new Map();
const counts = new Map();
for (const { x, y, z, material } of blueprint.cells) {
  const id = materials.id('aw:' + material);
  assert.ok(materials.read(id));
  placed.set(worldKey(site.x + x, site.y + y, site.z + z), id);
  counts.set(id, (counts.get(id) ?? 0) + 1);
}
for (const tread of geometry.treadCells) placed.set(worldKey(...tread), BLOCK.STONE);
assert.equal(placed.size, blueprint.cells.length + geometry.treadCells.length);
const projected = mounted ? new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))) : Object.freeze({
  base: world.base,
  get: (x, y, z) => placed.get(worldKey(x, y, z)) ?? world.get(x, y, z),
  getPack2State: (x, y, z) => placed.has(worldKey(x, y, z)) ? null : world.getPack2State(x, y, z),
  rotationAt: (x, y, z) => placed.has(worldKey(x, y, z)) ? 0 : world.rotationAt(x, y, z),
});
if (mounted) {
  for (const [key, id] of placed) assert.equal(projected.get(...key.split(',').map(Number)), id, key);
  for (const { id } of materials.entries)
    assert.deepEqual(projected.base.aetherwildsGatewayMaterial(id), materials.read(id));
}
const paths = geometry.routes.map(({ route }, index) => {
  const points = [...geometry.surfaceAccess.projected.route, ...route.slice(1)];
  const forward = traverseRetainedDescent(projected, points), reverse = traverseRetainedDescent(projected, points.toReversed());
  assert.deepEqual(forward, geometry.surfaceAccess.complete[index].outbound);
  assert.deepEqual(reverse, geometry.surfaceAccess.complete[index].inbound);
  return { positions: points.length, forward, reverse };
});
const directions = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const targets = new Map();
for (const [key, id] of placed) {
  if (!materials.read(id) || targets.has(id)) continue;
  const cell = key.split(',').map(Number);
  const side = directions.find(vector => projected.get(...cell.map((value, index) => value + vector[index])) === BLOCK.AIR);
  if (!side) continue;
  const ray = raycast(projected, cell.map((value, index) => value + .5 + side[index]), side.map(value => -value), 1);
  assert.deepEqual(ray?.hit, cell);
  assert.equal(projected.get(...ray.hit), id);
  targets.set(id, cell);
}
assert.equal(targets.size, materials.entries.length);
const shaded = new Set();
const mesh = geometry.ownerFaces.map(({ owner }) => {
  const [cx, cz, section] = owner.split(',').map(Number);
  const old = meshDepthSection(world, cx, cz, section);
  const next = meshDepthSection(projected, cx, cz, section, undefined, id => {
    const material = mounted ? projected.base.aetherwildsGatewayMaterial(id) : materials.read(id);
    if (material) shaded.add(id);
    return material;
  });
  const growth = (next.length - old.length) / 54;
  assert.ok(growth <= GALLERY_CONSTRUCTION_LIMITS.perChunkFaceGrowth);
  return { owner, baseBytes: old.byteLength, projectedBytes: next.byteLength, faceGrowth: growth };
});
assert.equal(shaded.size, materials.entries.length);
assert.ok(mesh.reduce((total, row) => total + Math.max(0, row.faceGrowth), 0) <= GALLERY_CONSTRUCTION_LIMITS.faceGrowth);
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
let replay;
let relicWitness;
if (mounted) {
  const pristine = exportM2World(projected);
  const start = geometry.surfaceAccess.complete[0].end;
  const eye = [start.x + .5, start.feet + 1.55, start.z + .5];
  const cell = [site.x, site.y + 1, site.z];
  const direction = cell.map((value, i) => value + .5 - eye[i]);
  const original = materials.id('aw:aetherstone');
  const player = { x: eye[0], feet: start.feet, z: eye[2] };
  assert.equal(projected.get(...cell), original);
  const metadata = projected.base.aetherwildsGatewaySite;
  assert.deepEqual(metadata.origin, site);
  assert.equal(metadata.artifactEligible, relic);
  if (relic) {
    const { x, y, z } = metadata.pedestal;
    const sightline = [x + .5 - eye[0], y + .5 - eye[1], z + .5 - eye[2]];
    assert.equal(projected.get(x, y, z), BLOCK.AIR);
    assert.equal(projected.get(x, y - 1, z), materials.id('aw:veil-metal'));
    assert.equal(collides(projected, player.x, player.feet, player.z), false);
    assert.equal(collides(projected, player.x, player.feet - .002, player.z), true);
    assert.ok(Math.hypot(...sightline) < 5);
    assert.equal(raycast(projected, eye, sightline, Math.hypot(...sightline)), null);
    const observation = { siteId: metadata.id, loaded: true, pedestalReachable: true, claimed: false, revision: 0 };
    const eligibility = planRelicEligibility({ gateway: { ...metadata, ok: true }, observation });
    assert.ok(eligibility.ok);
    assert.equal(eligibility.command.itemProposal, 'aetherheart');
    assert.deepEqual(planRelicEligibility({ gateway: { ...metadata, ok: true }, observation: { ...observation, claimed: true } }),
      { ok: false, reason: 'not-eligible' });
    const historical = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_AETHERWILDS_GATEWAY_GENERATOR));
    assert.equal(historical.aetherwildsGatewaySite, undefined);
    relicWitness = { siteId: metadata.id, pedestal: metadata.pedestal, itemProposal: eligibility.command.itemProposal,
      sightlineMeters: Math.hypot(...sightline), priorClaimRefused: true, historicalV42Preserved: true };
  }
  const edited = applyBlockAction(projected, eye, direction, 'mine', BLOCK.STONE, player, () => {});
  assert.ok(edited.ok, edited.reason);
  assert.equal(projected.get(...cell), BLOCK.AIR);
  assert.deepEqual(projected.save().edits, [[...cell, BLOCK.AIR]]);
  const { world: reopened } = inspectM2WorldExport(exportM2World(projected));
  assert.deepEqual(reopened.save(), projected.save());
  assert.equal(reopened.get(...cell), BLOCK.AIR);
  assert.equal(reopened.base.aetherwildsGatewayMaterial(original).symbol, 'aw:aetherstone');
  for (const [key, id] of placed) {
    if (key !== worldKey(...cell)) assert.equal(reopened.get(...key.split(',').map(Number)), id, key);
  }
  assert.deepEqual(world.save().edits, []);
  if (portable) await writeFile(portable, pristine + '\n', { flag: 'wx' });
  replay = { player, eye, cell, original, exactReopen: true, historicalProfile: priorGenerator };
}
assert.ok(materials.entries.every(({ id }) => world.set(0, -31, 0, id) === false));
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);

const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
console.log(JSON.stringify({ sourceHead, generator, seed, site, sourceBlueprintSha256: sha256(blueprint),
  inheritedRegistrySize: occupied.size, creativeRevision: creative.revision, reservedLowBand: [0, 599],
  materials: materials.entries.map(material => ({ ...material, cells: counts.get(material.id), target: targets.get(material.id),
    sourceDescriptorSha256: sha256(CANDIDATE_MATERIALS.find(source => source.id === material.symbol)) })),
  paths, mesh, newOccupiedCells: geometry.newOccupiedCells, symbolicFaceGrowth: geometry.positiveFaceGrowth,
  protectedTerrainUnchanged: true, authoredMaterialsAcceptedByScopedMesh: true, ordinaryPlacementRefused: true,
  ...(replay ? { mounted: replay } : {}),
  ...(relicWitness ? { relic: relicWitness } : {}),
  productionAdmitted: false }, null, 2));
