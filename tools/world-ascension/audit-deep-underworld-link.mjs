import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR as generator,
  WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR as priorGenerator } from '../../src/environment-ground.mjs';
import { compileGalleryConstructionFootprint } from '../../src/living-underworld/combined-stair-footprints.mjs';
import { DRIFTING_STAIR_SPECS, driftingStairBody } from '../../src/living-underworld/drifting-stair-shape.mjs';
import { actualGallerySectionCosts, GALLERY_CONSTRUCTION_LIMITS } from '../../src/living-underworld/entrance-mesh-costs.mjs';
import { planGeneratedMiddleStairs } from '../../src/living-underworld/generated-middle-stair.mjs';
import { measureMiddleStairStaging } from '../../src/living-underworld/middle-stair-staging.mjs';
import { isCandidateGeologyMaterial } from '../../src/living-underworld/protected-entrance-envelope.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { networkAirAt, planUnderworldRegion } from '../../src/living-underworld/worldwide-network.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { v6BiomeAt } from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { baseBlock, BLOCK } from '../../src/voxel.mjs';

const coordinates = key => key.split(',').map(Number);
const { cases } = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-04/underworld-mounted-middle-stair-native.json', import.meta.url), 'utf8'));
const { ownedCarves, faceGrowth, perChunkFaceGrowth } = GALLERY_CONSTRUCTION_LIMITS;

function sourceFor(base) {
  return {
    naturalAt: (x, y, z) => base.naturalAndLandmarkBlock(x, y, z),
    authoredAt: (x, y, z) => base.environmentCaves.get(x, y, z),
    protectedAt: (x, y, z) => base.naturalUnderworldCutAt(x, y, z) ||
      base._snowSource.raw(x, y, z) !== baseBlock(x, y, z, base.seed) || base.shatteredPeaksDiscoveryReserves(x, y, z),
  };
}

const results = [];
for (const { seed, region: [rx, rz], shape: middleShape, stations, low } of cases) {
  const prior = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, priorGenerator)));
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const initial = world.save(), priorSource = sourceFor(prior.base), source = sourceFor(world.base);
  const middle = planGeneratedMiddleStairs(prior, rx, rz, {
    source: priorSource, sourceId: priorGenerator,
    biomeAt: (x, z) => v6BiomeAt(x, z, seed)?.name ?? 'plains',
    getPack2State: (x, y, z) => prior.getPack2State(x, y, z),
  }).candidates.find(row => row.shape === middleShape);
  assert.deepEqual(middle.route[0], low);
  assert.equal(middle.route.length, stations);
  assert.ok(middle.cuts.size && [...middle.cuts].every(key => world.get(...coordinates(key)) === BLOCK.AIR));

  const { layers: [, middleLayer, deep] } = planUnderworldRegion(seed, rx, rz);
  const refusals = {}, bodyRefusals = {}, qualified = [], bodies = [];
  const targets = [{ index: -1, point: middleLayer.hub }, ...middle.route.slice(0, 4).map(({ x, feet: y, z }, index) =>
    ({ index, point: { x, y, z } }))];
  let tested = 0;
  for (const [shape, original] of DRIFTING_STAIR_SPECS.entries()) {
    for (const { index: joinIndex, point: join } of targets) {
      const bodyOnly = joinIndex < 0;
      const attempts = bodyOnly ? bodyRefusals : refusals;
      const refuse = reason => { attempts[reason] = (attempts[reason] ?? 0) + 1; };
      const { x, y, z } = join;
      tested++;
      const spec = [...original];
      if (!bodyOnly) spec[1] = 0;
      const body = driftingStairBody(deep.hub, join, spec);
      const end = body.at(-1);
      if (!bodyOnly && (end?.y !== y || Math.abs(end.x - x) + Math.abs(end.z - z) > 6)) {
        refuse('join-out-of-range');
        continue;
      }
      const route = bodyOnly ? body : body.map(point => ({ x: point.x + x - end.x, y: point.y, z: point.z + z - end.z }));
      const landing = route[0], room = deep.room;
      if (((landing.x - room.x) / room.rx) ** 2 + ((landing.y - room.y) / room.ry) ** 2 +
          ((landing.z - room.z) / room.rz) ** 2 > 1) {
        refuse('deep-landing-outside-network');
        continue;
      }
      const footprint = compileGalleryConstructionFootprint({ ok: true,
        segments: route.slice(1).map((point, index) => ({ a: route[index], b: point })) });
      if (!footprint.ok) {
        refuse(footprint.reason);
        continue;
      }
      const cuts = new Set();
      let clearanceRefusal;
      for (const key of footprint.clearance) {
        const point = coordinates(key), id = world.get(...point);
        if (id === BLOCK.AIR) continue;
        if (middle.supports.has(key)) clearanceRefusal = 'retained-middle-support';
        else if (!networkAirAt(seed, ...point)) clearanceRefusal = 'clearance-outside-network';
        else if (!isCandidateGeologyMaterial(id) || source.protectedAt(...point) || source.authoredAt(...point) !== undefined)
          clearanceRefusal = 'protected-stair-clearance';
        if (clearanceRefusal) break;
        cuts.add(key);
      }
      if (clearanceRefusal) {
        refuse(clearanceRefusal);
        continue;
      }
      const supported = [...footprint.support].every(key => isCandidateGeologyMaterial(world.get(...coordinates(key))));
      if (!supported) {
        refuse('missing-natural-support');
        continue;
      }
      const joined = route.map(({ x, y, z }) => ({ x, feet: y, z }));
      if (!bodyOnly) joined.push(...middle.route.slice(joinIndex + 1));
      const overlay = Object.create(world, {
        get: { value: (x, y, z) => cuts.has(`${x},${y},${z}`) ? BLOCK.AIR : world.get(x, y, z) },
      });
      const up = traverseRetainedDescent(overlay, joined), down = traverseRetainedDescent(overlay, joined.toReversed());
      if (!up.ok || !down.ok) {
        refuse('native-route-refused');
        continue;
      }
      const combined = new Set([...middle.cuts, ...cuts]);
      const rows = actualGallerySectionCosts(combined, priorSource.naturalAt);
      const budget = measureMiddleStairStaging(rows);
      const maximumOwnerFaces = Math.max(0, ...rows.map(row => row.faces));
      const fits = combined.size <= ownedCarves && maximumOwnerFaces <= perChunkFaceGrowth && budget.stagingFaces <= faceGrowth;
      (bodyOnly ? bodies : qualified).push({ shape, joinIndex, newCuts: cuts.size, combinedCuts: combined.size,
        deepLanding: landing, stations: joined.length, up, down, maximumOwnerFaces, ...budget, fits });
    }
  }
  assert.deepEqual(world.save(), initial);
  results.push({ seed, region: [rx, rz], middleShape, tested, refusals, qualified, bodyRefusals, bodies });
}
console.log(JSON.stringify({ generator, tested: results.reduce((sum, row) => sum + row.tested, 0), results }, null, 2));
