import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_GENERATOR, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, WORLD_ASCENSION_PEAKS_GENERATOR } from '../src/environment-ground.mjs';
import { actualGallerySectionCosts, GALLERY_CONSTRUCTION_LIMITS } from '../src/living-underworld/entrance-mesh-costs.mjs';
import { isCandidateGeologyMaterial } from '../src/living-underworld/protected-entrance-envelope.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { networkAirAt, planUnderworldRegion } from '../src/living-underworld/worldwide-network.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { createMobSourceRevision } from '../src/mobs/source-edit-epoch.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, baseBlock, collides, worldKey } from '../src/voxel.mjs';
import { auditGatewayConnectors } from './aetherwilds-gateway-connectors.mjs';

const [root, mode, ...extra] = process.argv.slice(2);
assert.ok(root, 'Pass the clean detached Aetherwilds checkout');
assert.ok(extra.length === 0 && [undefined, '--connectors', '--surface-route', '--current-surface-route'].includes(mode));
const current = mode === '--current-surface-route';
const sourceHead = '8540637a96455919916bc54a32531982a2790ffb';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const { planBoundGateway } = await import(pathToFileURL(resolve(root, 'src/aetherwilds/gateway.mjs')).href);
const materialCatalog = mode
  ? (await import(pathToFileURL(resolve(root, 'src/aetherwilds/material-port.mjs')).href)).CANDIDATE_MATERIALS
  : null;
const seed = 180, site = { x: 141, y: -31, z: 128 };
const upper = planUnderworldRegion(seed, 0, 0).layers[0];
const asWorld = ({ x, y, z }) => [site.x + x, site.y + y, site.z + z];
const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function audit(generator) {
  const base = new FourRegionWorld(seed, fourRegionProfile(seed, generator));
  const world = new Pack2LiveWorld(base);
  const before = { terrain: world.save(), pack2: world.pack2Snapshot() };
  const revision = createMobSourceRevision(world);
  const expected = revision();
  let witness;
  const result = planBoundGateway({ seed, site, revision: expected, observe(origin, blueprint, siteId) {
    assert.deepEqual(origin, site);
    const materials = new Set(), cuts = new Set(), placement = new Set();
    const occupiedByMaterial = {};
    let floorContacts = 0, supportingFloorCells = 0;
    let protectedCuts = 0, outsideNetwork = 0, openEntranceCells = 0;
    for (const cell of blueprint.cells) {
      materials.add(cell.material);
      const [x, y, z] = asWorld(cell);
      const id = world.get(x, y, z), key = worldKey(x, y, z);
      placement.add(key);
      if (cell.y === 0) {
        floorContacts++;
        const support = world.get(x, y - 1, z);
        if (support !== BLOCK.AIR && isCandidateGeologyMaterial(support)) supportingFloorCells++;
      }
      if (id === BLOCK.AIR) continue;
      cuts.add(key);
      occupiedByMaterial[id] = (occupiedByMaterial[id] ?? 0) + 1;
      if (base.edits.has(key) || base.environmentCaves.get(x, y, z) !== undefined ||
          base.legacyBlockAt(x, y, z) !== baseBlock(x, y, z, seed) ||
          !isCandidateGeologyMaterial(id)) protectedCuts++;
      if (!networkAirAt(seed, x, y, z)) outsideNetwork++;
    }
    const routes = [];
    for (const entry of blueprint.entrances) {
      const [x, y, z] = asWorld(entry);
      const open = !collides(world, x + .5, y, z + .5);
      if (open) openEntranceCells++;
      const supported = open && collides(world, x + .5, y - .002, z + .5);
      const direction = Math.sign(z - upper.hub.z);
      const route = [{ x: upper.hub.x, feet: upper.hub.y, z: upper.hub.z },
        ...Array.from({ length: Math.abs(z - upper.hub.z) + 1 }, (_, index) =>
          ({ x, feet: upper.hub.y, z: upper.hub.z + index * direction }))];
      const outward = traverseRetainedDescent(world, route);
      const inward = traverseRetainedDescent(world, route.toReversed());
      const routeCellsInBlueprint = route.filter(point => placement.has(worldKey(point.x, point.feet, point.z))).length;
      routes.push({ threshold: [x, y, z], open, supported, chamberFloor: route.at(-1), routeCellsInBlueprint,
        outward, inward });
    }
    const sectionCosts = actualGallerySectionCosts(cuts, (x, y, z) => world.get(x, y, z));
    const faceGrowth = sectionCosts.reduce((sum, row) => sum + row.faces, 0);
    const withinCarveLimits = cuts.size <= GALLERY_CONSTRUCTION_LIMITS.ownedCarves &&
      faceGrowth <= GALLERY_CONSTRUCTION_LIMITS.faceGrowth &&
      sectionCosts.every(row => row.faces <= GALLERY_CONSTRUCTION_LIMITS.perChunkFaceGrowth);
    witness = { siteId, shapeSha256: sha256(blueprint), blueprintCells: blueprint.cells.length,
      materials: [...materials].sort(), floorContacts, supportingFloorCells, openEntranceCells,
      blockedCells: cuts.size, occupiedByMaterial, protectedCuts, outsideNetwork, sectionCosts, faceGrowth,
      withinCarveLimits, routes };
    if (materialCatalog) {
      const anchor = { x: upper.hub.x + 8, feet: upper.hub.y, z: upper.hub.z };
      const surfaceStart = current || mode === '--surface-route' ? { x: 65, feet: 7, z: 151 } : null;
      witness.connectors = auditGatewayConnectors(world, site, blueprint, materialCatalog, anchor, surfaceStart);
    }
    return { siteId, caveSourceId: 'living-underworld:initial-chamber', revision: expected,
      caveReachable: routes.every(route => route.outward.ok && route.inward.ok),
      clearVolume: cuts.size === 0, supported: supportingFloorCells === floorContacts,
      ownerApproved: false };
  } });
  assert.deepEqual(result, { ok: false, reason: 'owner-eligibility' });
  assert.ok(witness, 'Pinned site no longer passes the original rarity');
  assert.equal(revision(), expected);
  assert.deepEqual({ terrain: world.save(), pack2: world.pack2Snapshot() }, before);
  return witness;
}

const generators = current ? [WORLD_ASCENSION_LOWEST_STAIR_GENERATOR] : [WORLD_ASCENSION_GENERATOR, WORLD_ASCENSION_PEAKS_GENERATOR];
const first = audit(generators[0]);
for (const generator of generators.slice(1)) assert.deepEqual(audit(generator), first);
assert.equal(first.blockedCells, 49);
assert.equal(first.protectedCuts, 0);
assert.equal(first.outsideNetwork, 0);
assert.equal(first.supportingFloorCells, first.floorContacts);
assert.ok(first.withinCarveLimits);
assert.ok(first.routes.every(route => route.open && !route.supported && route.outward.ok && route.inward.ok));
assert.ok(first.routes.every(route => route.routeCellsInBlueprint === 9));
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), seed, site,
  generators, ...first, productionAdmitted: false, savesChanged: false }, null, 2));
