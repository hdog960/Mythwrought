import {authoredBareRecessFacing} from '../../src/civilization/authored-bare-recess.mjs';
import {orientFoundationContact} from '../../src/civilization/settlement-foundation-centers.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { Manual14ChunkBudgetExceeded, manual14ChunkKey, meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { prepareManual14Expansion, openManual14ExpandedStore } from '../../src/builder-assets/manual14-expanded-store.mjs';
import { openManual14ConstructionWorldStorage } from '../../src/civilization/manual14-construction-world-storage.mjs';
import { createPack3LiveBridge } from '../../src/builder-assets/pack3-live.mjs';
import { PACK3_ROOF_INSTANCE_FIELDS, PACK3_ROOF_STRIP_SELECTORS } from '../../src/builder-assets/pack3-roof-instancing.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { housePositions, placeHouse, validateHearthManual14Budget } from '../../src/civilization/hearth-materializer.mjs';
import { originalFiberBarns } from '../../src/civilization/original-fiber-barns.mjs';
import { originalForestBathhouses } from '../../src/civilization/original-forest-bathhouses.mjs';
import { originalRegionalInns } from '../../src/civilization/original-regional-inns.mjs';
import { villagePublicanForPlot, hasPublicanTable } from '../../src/civilization/original-village-publicans.mjs';
import { originalScreeledgeBath } from '../../src/civilization/original-screeledge-bath.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { inspectVillageGuestRooms } from '../../src/civilization/village-lodging.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { activateFourRegionProfile } from '../../src/manual-biomes/profile-storage.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { loadPack2LiveWorld, Pack2LiveWorld, savePack2LiveWorld } from '../../src/pack2-world.mjs';
import { worldSlotKey } from '../../src/seeds.mjs';
import { combineTerrainVertices, composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { BLOCK, CHUNK_SIZE, meshChunk } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES, UPPER_STAGE_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { readPinnedHearthDoors } from './pinned-builder-sources.mjs';
import { approvedStableDividerLayout,buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { nativeHearthOverlay } from './native-hearth-overlay.mjs';
import { chooseNorthRoofOrigin } from './north-roof-budget.mjs';
import { readOriginalGeometryTransfer } from './original-geometry-transfer.mjs';
import { traceOriginalHearthRoutes } from './original-hearth-routes.mjs';
import { verifyAuthoredHearthWorkday, verifyAuthoredInnReception } from './original-service-workday.mjs';
import { verifyOriginalStableShelter } from './original-stable-shelter.mjs';
import { originalInventoryInspections, inventoryInspectionFor } from '../../src/civilization/original-inventory-inspection.mjs';
import { seedSortingFor, originalSeedSorting } from '../../src/civilization/original-seed-sorting.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { walkHouse } from './mounted-hearth-access.mjs';
import { authenticatePinnedBlueprint } from './pinned-builder-sources.mjs';

const sha = value => createHash('sha256').update(value).digest('hex');
const facingSteps = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const species = ELDERWOOD_WORKERS.find(row => row.id === 'aw:seed-trader').species;
const resident = { ...species, movement: { ...species.movement, stepHeight: 0 } };
const sectionCoordinate = coordinate => (coordinate % 16 + 16) % 16;
const derivedWorkdayIntents = {
  'barn-worker': { travel: ['walk-to-grain-reception', 'return-to-grain-store'],
    rest: ['attend-grain-reception', 'work-in-grain-store'] },
  'hay and feed handling': { travel: ['walk-to-feed-reception', 'return-to-feed-store'],
    rest: ['attend-feed-reception', 'work-in-feed-store'] },
  'bath-attendant': { travel: ['walk-to-bathing-court', 'return-to-changing-room'],
    rest: ['attend-bathing-court', 'attend-changing-room'] },
};

function readInstancedHearthComposition(world, layers, sections, stockAdvisory = false) {
  const digest = view => sha(Buffer.from(view.buffer, view.byteOffset, view.byteLength));
  return sections.map(owner => {
    const [x, z, section] = owner.split(',').map(Number), key = runtimeMeshKey(x, z, section);
    const manual = meshManual14Chunk(layers.manual14.layer, x, z, section);
    const original = meshChunk(world, x, z, section);
    const upper = section > 0 ? layers.pack5.layer.upperMesh(key) : null;
    const { vertices, indices, roofInstances, indexedRoofSelectors, styledOpaque } = composeTerrainMesh(original, layers.pack3.runtime, manual.opaque, upper,
      x, z, section, manual.packedOpaque, manual.indexedOpaque, { reuseSurfaceSource: stockAdvisory });
    assert.ok(roofInstances?.length, 'Original receiving scope did not produce the expected Pack 3 strip');
    const naturalWater = pack2WaterSectionVertices(world, x, z, section);
    const water = manual.packedOpaque || manual.indexedOpaque ? naturalWater : combineTerrainVertices(naturalWater, manual.transparent);
    const bytes = validateUpperSectionGeometry(vertices, water, indices, manual.packedOpaque, roofInstances, indexedRoofSelectors, styledOpaque);
    const instances = roofInstances.length / PACK3_ROOF_INSTANCE_FIELDS;
    return { key, bytes, trianglePrefixIndices: indices.length, instances,
      stripInputs: instances * PACK3_ROOF_STRIP_SELECTORS.length, sourceTerrain: digest(original),
      vertices: digest(vertices), indices: digest(indices), roofInstances: digest(roofInstances), water: digest(water),
      ...(stockAdvisory && { indexedRoofSelectors: Boolean(indexedRoofSelectors), ...(styledOpaque && { styled: {
        positions: digest(styledOpaque.positions), styles: digest(styledOpaque.styleIds), texels: digest(styledOpaque.texels),
      } }) }) };
  });
}

function viaUnobstructedAperture(opening) {
  return opening===undefined || ['two-high-authored-opening','two-wide three-high entry','passage'].includes(opening);
}

function openPortalPlacement(blueprint, sourceVersion, turns, createPlacementContract, bridgefrost = false) {
  const { width, height, depth } = blueprint.footprint;
  const occupied = new Set(blueprint.placements.map(({ at }) => at.join(',')));
  const walk = new Set(blueprint.walkable.map(at => at.join(',')));
  const inside = (x, z) => x >= 0 && x < width && z >= 0 && z < depth;
  const foundations = blueprint.placements.filter(cell => cell.role === 'foundation').map(({ at: [x, , z] }) => [x, z]);
  const entrances = blueprint.portals.filter(({ from }) => from === 'outside').map(({ at, to, opening, passable }) => {
    const [x, y, z] = at;
    const room = blueprint.rooms.find(({ id }) => id === to);
    assert.ok(room, 'The original exterior portal must name an interior room');
    const walkway = opening === 'walkway';
    const authoredLighthouseOpening=blueprint.category==='lighthouse' && viaUnobstructedAperture(opening);
    // Two cells side by side and three high. The name alone is not enough: `whole` checks both cells below.
    const paired = opening === 'three-high paired aperture';
    const tripleSled = blueprint.category==='farm-barn'&&opening==='triple-separated-sled-doors'&&blueprint.portals.filter(p=>p.from==='outside'&&p.passable&&p.opening===opening).length===3;
    const winterhouse = bridgefrost && opening === 'two-high-authored-opening';
    assert.ok(passable && (opening === 'two-high-physical-opening' || walkway || paired || authoredLighthouseOpening || tripleSled || winterhouse), 'Expected a passable original open exterior portal');
    if (authoredLighthouseOpening) assert(!occupied.has(at.join(',')) && !occupied.has([x,y+1,z].join(',')), 'Authored open lighthouse aperture is blocked');
    const grounded = (px, pz) => blueprint.placements.some(cell => cell.at[0] === px && cell.at[1] === y - 1 && cell.at[2] === pz &&
      ['floor', 'foundation'].includes(cell.role) && cell.occupancy?.kind === 'full-cell');
    // Both original winterhouse thresholds retain the ordinary inward room
    // and outward clearance tests below. Check the lintel clearance and floor here.
    if (winterhouse) {
      for (const pz of [z, z + 1]) {
        assert(grounded(x, pz) && walk.has([x, y, pz].join(',')) &&
          !occupied.has([x, y, pz].join(',')) && !occupied.has([x, y + 1, pz].join(',')),
          'Bridgefrost needs two clear cells over each supported tread');
      }
    }
    const clearance = ([dx, dz], cx = x, cz = z) => {
      let px = cx + dx, pz = cz + dz;
      const inward = [cx - dx, y, cz - dz];
      if (!inward.every((value, axis) => value >= room.min[axis] && value < room.max[axis]) ||
          !walk.has(inward.join(',')) || !walkway && walk.has([px, y, pz].join(','))) return false;
      while (inside(px, pz)) {
        const approach = [px, y, pz].join(',');
        if (occupied.has(approach) || occupied.has([px, y + 1, pz].join(',')) || walkway && !walk.has(approach)) return false;
        px += dx;
        pz += dz;
      }
      return true;
    };
    // The same opening can stand behind its own authored porch. This is read only where no bare opening faces out, so no
    // other original changes. The porch is grounded, open and outside every room. Beyond it nothing is authored.
    const porch = ([dx, dz]) => {
      const holds = ({ min, max }, at) => at.every((value, axis) => value >= min[axis] && value < max[axis]);
      const inward = [x - dx, y, z - dz];
      if (!holds(room, inward) || !walk.has(inward.join(','))) return false;
      const open = (px, pz) => !occupied.has([px, y, pz].join(',')) && !occupied.has([px, y + 1, pz].join(','));
      let px = x + dx, pz = z + dz, cells = 0;
      for (; inside(px, pz) && walk.has([px, y, pz].join(',')); px += dx, pz += dz, cells++)
        if (!open(px, pz) || !grounded(px, pz) || blueprint.rooms.some(other => holds(other, [px, y, pz]))) return false;
      for (; inside(px, pz); px += dx, pz += dz)
        if (!open(px, pz) || occupied.has([px, y - 1, pz].join(',')) || walk.has([px, y, pz].join(','))) return false;
      return cells > 0;
    };
    const whole = ([dx, dz]) => [[x, z], [x + Math.abs(dz), z + Math.abs(dx)]].every(([cx, cz]) => grounded(cx, cz) &&
      walk.has([cx, y, cz].join(',')) && [0, 1, 2].every(up => !occupied.has([cx, y + up, cz].join(','))) && clearance([dx, dz], cx, cz));
    let facings = Object.entries(facingSteps).filter(([, step]) => paired ? whole(step) : clearance(step));
    if (!facings.length && (opening === 'two-high-physical-opening'||tripleSled))
      facings = Object.entries(facingSteps).filter(([, step]) => porch(step));
    assert.equal(facings.length, 1, 'Cannot uniquely face the original exterior portal at ' + at.join(','));
    return { at, facing: facings[0][0], road: true };
  });
  return createPlacementContract({ canonicalId: blueprint.id, sourceVersion, dimensions: [width, height, depth],
    foundations, entrances, orientations: [turns], surfaceKinds: [blueprint.biome === 'enchanted-forest' ? 'enchanted' : blueprint.biome],
    setbacks: 1, maxFoundationDepth: 4, maxFoundationCells: foundations.length * 4, maxSurfaceRise: 4 });
}

export function intrinsicHearthContract(blueprint,sourceVersion,turns,createHearthFixtureContract,createPlacementContract) {
  const portals = blueprint.portals.filter(({ from }) => from === 'outside');
  // Hold both doors to the exact Alpha payload before any single-door fallback.
  if (blueprint.id === 'r1:greenhouse:snow:large:001') {
    assert(turns === 0 && ["d431cadd1e0d9da8cdf47b0c09f043dc00ec4d9d58d21e3e6ce29f581ba7cfa7","6ccbb17bb0381da85314fc2dd7c01f63d20c2ec1c938817260be0d3603bbf246"].includes(sourceVersion) &&
      sha(JSON.stringify(blueprint)) === sourceVersion && portals.length === 2,
      'Bridgefrost requires both authenticated entrances');
    return openPortalPlacement(blueprint, sourceVersion, turns, createPlacementContract, true);
  }
  return portals.length === 1 && portals[0].at[2] === 1 ?
    createHearthFixtureContract(blueprint, {
      sourceVersion, turns, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
    }) : openPortalPlacement(blueprint, sourceVersion, turns, createPlacementContract);
}

export async function qualifyHearthBatch({ builder, builderHead, inherited, sources, git, batch, geometryDirectory,
  transfers, previous, allowCompactPack1 = false, roofInstanceWitnesses, probeQuarterTurn = false, residentialTurn, prefabVisualCapture }) {
  assert.ok(residentialTurn === undefined || ([1,2,3].includes(residentialTurn) && !probeQuarterTurn &&
    !prefabVisualCapture && !previous && !roofInstanceWitnesses && !geometryDirectory));
  assert.ok(!probeQuarterTurn || prefabVisualCapture === undefined,
    'Quarter-turn advisory cannot issue a prefab visual fixture');
  if (prefabVisualCapture !== undefined) assert.ok(typeof prefabVisualCapture === 'function' &&
    batch.length === 1 && !batch[0].testedSite && !previous && !roofInstanceWitnesses,
    'Prefab visual capture requires one fresh exact controlled original');
  if (prefabVisualCapture) requireNewAlphaBuilding(batch[0]);
  const load = path => import(pathToFileURL(resolve(builder, path)));
  const [doorSource, { auditM1PhysicalSources }, { createPlacementContract, planBuildingPlacement },
    { createHearthFixtureContract }, hearthSchema, communitySchema] = await Promise.all([
    load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
    load('src/building-pool/roadmap-1a/m1-physical-sources.mjs'), load('src/building-pool/unified/placement.mjs'),
    load('tools/building-pool/fixture-placement-contracts.mjs'), load('src/building-pool/roadmap-1a/legacy-schema.mjs'),
    load('src/building-pool/roadmap-1b/legacy-stable-schema.mjs'),
  ]);
  const started = performance.now();
  const evidence = new Map(), producerBlobs = new Map(), results = [];
  let geometryReads = 0, reusedNative = 0, transferReads = 0;
  if (geometryDirectory) await mkdir(geometryDirectory, { recursive: true });
  for (const { canonicalId, sourceVersion, placement, testedSite } of batch) {
    const original = sources.get(canonicalId);
    const {approvedSaffronRiverbendSuccessor,deriveApprovedSaffronRiverbendSuccessor}=await import('./pending-approved-saffron-riverbend-successor.mjs');
    const repaired=approvedSaffronRiverbendSuccessor(canonicalId);
    if(repaired)assert(repaired.name==='saffron'&&sourceVersion===repaired.sourceVersion&&original.version===repaired.predecessor&&!testedSite&&!placement&&!transfers&&!previous?.get(canonicalId),'Fresh exact repaired granary intrinsic qualification required');
    const { biome, category } = inherited.get(canonicalId);
    const result = { canonicalId, sourceVersion, biome, category,
      producer: { path: original.sourcePath, blob: original.sourceBlob } };
    const roofWitness = roofInstanceWitnesses?.get(canonicalId);
    if (residentialTurn !== undefined) assert(category==='house' && !testedSite && !placement);
    const prior = previous?.get(canonicalId), previousResult = prior?.row;
    if (previousResult?.sourceVersion === sourceVersion && previousResult.producer.path === original.sourcePath &&
        previousResult.producer.blob === original.sourceBlob) {
      if (previousResult.state === 'native-compatible') {
        const filename = sourceVersion + '.json.gz';
        let packed;
        for (const directory of prior.directories) {
          packed = await readFile(resolve(directory, filename)).catch(error => {
            if (error.code !== 'ENOENT') throw error;
            return null;
          });
          if (packed) break;
        }
        if (packed) {
          transferReads++;
          const payload = gunzipSync(packed);
          const expected = original.versionBasis === 'compiled-cells-and-source' ? previousResult.payloadSha256 : sourceVersion;
          assert.equal(sha(payload), expected, 'Transferred original Hearth payload differs from its verified bytes');
          authenticatePinnedBlueprint(JSON.parse(payload), original);
          await writeFile(resolve(geometryDirectory, filename), packed, { flag: 'wx' });
          results.push(previousResult);
          reusedNative++;
          continue;
        }
      }
      if (previousResult.state === 'exception') {
        results.push(previousResult);
        reusedNative++;
        continue;
      }
    }
    let check = 'source-provenance';
    try {
      if (!producerBlobs.has(original.sourcePath))
        producerBlobs.set(original.sourcePath, git('rev-parse', builderHead + ':' + original.sourcePath));
      assert.equal(producerBlobs.get(original.sourcePath), original.sourceBlob);
      if (testedSite) {
        if (!evidence.has(testedSite.evidence)) {
          const path = resolve(builder, 'docs/building-pool/unified', testedSite.evidence);
          const bytes = await readFile(path);
          evidence.set(testedSite.evidence, { digest: sha(bytes), rows: new Map(JSON.parse(bytes).rows.map(row => [row.canonicalId, row])) });
        }
        const prior = evidence.get(testedSite.evidence), existing = prior.rows.get(canonicalId);
        assert.equal(prior.digest, testedSite.evidenceSha256);
        assert.equal(existing.version, sourceVersion);
        assert.equal(existing.replay.snapshotSha256 ?? existing.replay.snapshotDigest, testedSite.snapshotSha256);
        result.originalWitness = { file: testedSite.evidence, digest: prior.digest, snapshot: testedSite.snapshotSha256 };
      }
      const { blueprint: frozenBlueprint, archiveRead } = await readOriginalGeometryTransfer(inherited, original, transfers);
      const blueprint=repaired?deriveApprovedSaffronRiverbendSuccessor(frozenBlueprint):frozenBlueprint;
      geometryReads += Number(archiveRead);
      transferReads += Number(!archiveRead);
      const geometry = JSON.stringify(blueprint);
      // The frozen catalog authenticates compiled geometry through its producer
      // blob and cell signature. Keep the full payload digest for transport.
      if (original.versionBasis === 'compiled-cells-and-source') result.payloadSha256 = sha(geometry);
      assert.equal(blueprint.id, canonicalId);

      check = 'materials-and-entrance';
      const pairedDoors=category==='lighthouse' && original.pairedDoorOverlay ? await readPinnedHearthDoors(original,blueprint,load) : undefined;
      const reviewedDividerLayout=category==='stable'?approvedStableDividerLayout(canonicalId,sourceVersion):null;
      let { overlay, overrides } = nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources, pairedDoors,reviewedDividerLayout });
      if(reviewedDividerLayout)overlay=buildReviewedHearthOverlay(blueprint,sourceVersion,{fixtureOverlays:{[canonicalId]:{sourceVersion,overrides,dividerPairs:reviewedDividerLayout.pairs,dividerSingles:reviewedDividerLayout.singles}}},buildHearthsDoorSuccessor);
      if (residentialTurn !== undefined) overlay.authoredRoofOrientations=true;
      if(pairedDoors) {
        assert.deepEqual(overlay.staticPlacements,blueprint.placements);
        result.pairedDoorSha256=sha(JSON.stringify(overlay.doors));
        assert.equal(result.pairedDoorSha256,original.pairedDoorOverlay.version);
      }
      const floorPortals = overlay.doors.filter(door => door.axisFromAuthoredFloor);
      if (floorPortals.length) result.portalApproaches = floorPortals.map(({ portalAt, axis, sourceStowedAt, from, to }) =>
        ({ portalAt, axis, sourceStowedAt, from, to }));
      let origin;
      if (probeQuarterTurn || residentialTurn !== undefined) {
        assert.ok(!testedSite && !placement && !roofWitness);
        origin = [8, 8, 8]; // One fixed advisory alignment; no alignment hunt.
      } else if (testedSite) {
        origin = [sectionCoordinate(testedSite.origin[0]), testedSite.origin[1], sectionCoordinate(testedSite.origin[2])];
      } else if (roofWitness) {
        assert.equal(roofWitness.version, sourceVersion);
        origin = roofWitness.alignment;
        const manualCells = overlay.staticPlacements.filter(cell => /^pack[14]:/.test(cell.asset));
        const bare=authoredBareRecessFacing(overlay.original),portal=bare&&overlay.original.portals.find(p=>p.from==='outside');
          const north = { origin, turns: 0, entrances: [{ facing: bare?.facing??'north', ...(portal&&{at:portal.at.map((v,i)=>v+origin[i])}) }] };
        if (manualCells.length) validateHearthManual14Budget(manualCells, north, housePositions(overlay, north).at, allowCompactPack1);
        result.roofAlignment = { origin, instancedSections: roofWitness.sections };
      } else {
        check = 'native-roof-alignment';
        const manualCells = overlay.staticPlacements.filter(cell => /^pack[14]:/.test(cell.asset));
        let manualBudgetRefusals = 0;
        result.roofAlignment = chooseNorthRoofOrigin(overlay.staticPlacements, [8, 8, 8], origin => {
          if (!manualCells.length) return true;
          const bare=authoredBareRecessFacing(overlay.original),portal=bare&&overlay.original.portals.find(p=>p.from==='outside');
          const north = { origin, turns: 0, entrances: [{ facing: bare?.facing??'north', ...(portal&&{at:portal.at.map((v,i)=>v+origin[i])}) }] };
          try {
            validateHearthManual14Budget(manualCells, north, housePositions(overlay, north).at, allowCompactPack1);
          } catch (error) {
            if (!(error instanceof Manual14ChunkBudgetExceeded)) throw error;
            manualBudgetRefusals++;
            return false;
          }
          return true;
        });
        if (manualBudgetRefusals) result.roofAlignment.manualBudgetRefusals = manualBudgetRefusals;
        assert.ok(result.roofAlignment.origin, result.roofAlignment.failure);
        origin = result.roofAlignment.origin;
      }
      check = 'authored-structural-contract';
      const turns = residentialTurn ?? (probeQuarterTurn ? 1 : testedSite?.turns ?? 0);
      if (!testedSite) {
        const schema = Object.hasOwn(hearthSchema.QUOTAS, category) ? hearthSchema : communitySchema;
        schema.validateBlueprint(blueprint);
      }
      check = 'native-placement-contract';
      const contract = placement ? createPlacementContract(placement) :
        intrinsicHearthContract(blueprint,sourceVersion,turns,createHearthFixtureContract,createPlacementContract);
      const bare=authoredBareRecessFacing(overlay.original),portal=bare&&overlay.original.portals.find(p=>p.from==='outside');
      const facings=['north','east','south','west'],entryFacing=facings[(facings.indexOf(bare?.facing??'north')+turns)%4];
      const rotatedPortal=portal&&orientFoundationContact(portal.at[0],portal.at[2],blueprint.footprint.width,blueprint.footprint.depth,turns);
      const recessAt = turns !== 0 && !testedSite
        ? housePositions(overlay, { origin, turns, entrances: [{ facing:entryFacing,...(rotatedPortal&&{at:[origin[0]+rotatedPortal[0],origin[1]+portal.at[1],origin[2]+rotatedPortal[1]]}) }] }).at : null;
      const recessed = !testedSite ? new Set(contract.foundations.filter((_, index) => index % 4 === 0)
        .map(([x,z]) => {
          const [wx,,wz] = recessAt ? recessAt([x,0,z]) : [origin[0]+x,0,origin[2]+z];
          return `${wx},${wz}`;
        })) : new Set();
      const groundY = (x, z) => origin[1] - 1 - Number(recessed.has(`${x},${z}`));
      const fresh = () => {
        const world = new FourRegionWorld(179, fourRegionProfile(179, M7_ENVIRONMENT_GENERATOR));
        world.legacyBlockAt = (x, height, z) => height <= groundY(x, z) ? BLOCK.STONE : BLOCK.AIR;
        world.naturalAndLandmarkBlock = world.legacyBlockAt;
        world.environmentWaterState = () => null;
        return world;
      };
      const plan = planBuildingPlacement(contract, { origin, turns }, {
        surfaceAt: (x, z) => ({ kind: contract.surfaceKinds[0], topY: groundY(x, z), bearing: true }),
        isClear: ({ min, max }) => min[1] > groundY(min[0], min[2]) && max[1] > min[1],
        canUseEntrance: () => true, canConnectRoad: () => true,
      });
      assert.ok(plan.ok, plan.reason);
      assert.equal(plan.entrances.length, contract.entrances.length, 'A planned placement lost an original outside portal');
      if (!testedSite) {
        assert.equal(plan.foundationCells, recessed.size,
          'The mounted foundation did not exercise every unique recessed bearing contact');
        result.structuralBasis = { sourceVersion, foundationContacts: contract.foundations.length,
          exercisedFoundationCells: plan.foundationCells, outsidePortals: plan.entrances.length };
      }
      const positions = housePositions(overlay, plan);
      const includePack3 = overlay.staticPlacements.some(cell => cell.asset.startsWith('pack3:'));
      const memory = new Map();
      const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)),
        removeItem: key => memory.delete(key), ...(prefabVisualCapture && {
          get length() { return memory.size; }, key: i => [...memory.keys()][i] ?? null,
        }) };
      const captureBanks = () => readVillagePlacementSave(storage, 179, { includePack3: true });
      if (prefabVisualCapture) activateFourRegionProfile(storage, 179, {
        explicitNewWorld: true, generator: M7_ENVIRONMENT_GENERATOR,
      });
      const visualBefore = prefabVisualCapture && captureBanks();
      const expandedInn = category === 'inn' &&
        overlay.staticPlacements.filter(cell => /^pack[14]:/.test(cell.asset)).length > MANUAL14_MAX_CELLS;
      const expandedHost = { seed: 179, generator: M7_ENVIRONMENT_GENERATOR, hasWriteAuthority: () => true };
      let port = storage, constructionFence;
      if (expandedInn) {
        const initial = await prepareManual14Expansion(storage, expandedHost);
        constructionFence = initial.staged.fence;
        for (const key of ['fence', 'previousGood', 'primary']) storage.setItem(initial.keys[key], initial.staged[key]);
      }
      const mount = async owner => {
        const expandedManual14Store = expandedInn ? await openManual14ExpandedStore(storage, expandedHost) : undefined;
        if (expandedInn) assert.equal(expandedManual14Store.state, 'current', expandedManual14Store.reason);
        if (expandedInn) port = openManual14ConstructionWorldStorage(storage, { ...expandedHost, constructionFence, manual14() {
          const { primary, previousGood } = expandedManual14Store.currentImages();
          return [primary, previousGood];
        } });
        return mountSettlementConstruction(owner, port, { includePack3, allowCompactPack1, expandedManual14Store,
        ...(roofWitness && { pack3Bridge: createPack3LiveBridge(owner, port, { allowRoofInstancing: true }) }) });
      };
      const world = new Pack2LiveWorld(fresh());
      const layers = await mount(world);
      check = 'native-construction-and-render-budget';
      placeHouse(world, layers, overlay, plan, positions.at);
      let verifiedRoofSections = roofWitness?.sections;
      if (roofWitness) {
        check = 'native-strip-receiving-composition';
        if (roofWitness.stockAdvisory) {
          const stockOwners = layers.validateUpperFurnishings();
          const upper = stockOwners.filter(owner => owner.key.startsWith('sky:'));
          const total = upper.reduce((sum, owner) => sum + owner.bytes, 0);
          assert.ok(upper.length <= UPPER_GPU_OWNERS && total <= UPPER_RESIDENT_BYTES && total <= UPPER_STAGE_BYTES,
            'Detached upper replacement batch exceeds the stock aggregate GPU ceiling');
          result.detachedStockOwnerBudget = { owners: stockOwners, upperOwners: upper.length, upperBytes: total };
          const sections = new Set(layers.pack3.runtime.entries().map(({ at: [x, y, z] }) =>
            [Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE), runtimeSectionForY(y)].join(',')));
          verifiedRoofSections = [...sections].filter(owner => {
            const [x, z, section] = owner.split(',').map(Number);
            return layers.pack3.runtime.chunkNeedsIndex(x, z, section) &&
              Boolean(layers.pack3.runtime.compactChunkMesh(x, z, section)?.roofInstances);
          });
          assert.ok(verifiedRoofSections.length, 'Stock indexed strip route did not mount');
        }
        const actualRoofs = layers.pack3.runtime.entries();
        result.roofOwner = { cells: actualRoofs.length,
          authoredCells: actualRoofs.filter(row => row.authoredRoof === true).length,
          orientations: [...new Set(actualRoofs.map(row => row.yaw))].sort((a, b) => a - b) };
        result.composedRoof = readInstancedHearthComposition(world, layers, verifiedRoofSections, roofWitness.stockAdvisory);
      }
      check = 'cold-native-save';
      const saved = savePack2LiveWorld(port, world);
      assert.ok(saved.ok, saved.reason);
      const baseImage = world.save(), coldBase = fresh();
      port.setItem(worldSlotKey(world.seed), JSON.stringify(baseImage));
      for (const [x, y, z, id, rotation] of JSON.parse(storage.getItem(worldSlotKey(world.seed))).edits)
        assert.ok(coldBase.set(x, y, z, id, rotation ?? 0));
      const { world: cold } = loadPack2LiveWorld(port, coldBase);
      const state = await mount(cold);
      const manualImage = owner => expandedInn ? owner.manual14.snapshot().raw : owner.manual14.snapshot();
      const snapshot = [cold.save(), cold.pack2Snapshot(), manualImage(state), state.pack5.snapshot(), state.pack3?.runtime.serialize() ?? null];
      assert.deepEqual(snapshot, [baseImage, world.pack2Snapshot(), manualImage(layers), layers.pack5.snapshot(), layers.pack3?.runtime.serialize() ?? null]);
      result.nativeSnapshot = sha(JSON.stringify(snapshot));
      if (roofWitness) assert.deepEqual(readInstancedHearthComposition(cold, state, verifiedRoofSections, roofWitness.stockAdvisory), result.composedRoof);
      if (allowCompactPack1) {
        const layer = state.manual14.layer;
        const sections = new Set(Array.from(layer.entries(), row => manual14ChunkKey(row.at)));
        result.compactPack1Sections = [...sections].flatMap(key => {
          const section = key.split(',').map(Number);
          const mesh = meshManual14Chunk(layer, ...section);
          if (!mesh.compactPack1) return [];
          const ids = layer.entriesInSection(...section).filter(row => row.sourcePack === 1).map(row => row.numericId);
          return [{ key, compactInstances: ids.length, materialIds: [...new Set(ids)].sort((a, b) => a - b),
            instances: mesh.instances, vertices: mesh.vertices, opaqueBytes: mesh.opaque.byteLength }];
        });
      }
      check = 'native-entrance-and-clearance';
      const verifiedEntrances = plan.entrances.map(entrance => {
        const { at: [ex, , ez], facing } = entrance;
        const [dx, dz] = facingSteps[facing];
        const approach = [2, 3, 4, 5, 6].map(length => [ex + dx * length, origin[1], ez + dz * length]);
        // Same stock transform as the whole plan above. A second door may stand on another side of the original.
        return walkHouse(cold, { overlay, plan: { ...plan, entrances: [entrance] }, approach, ...positions }, doorSource.hearthsDoorCrossing);
      });
      const [{ walkableCellsChecked, doorPairsChecked }] = verifiedEntrances;
      result.nativeAccess = { walkableCellsChecked, doorPairsChecked,
        ...((verifiedEntrances.length > 1 || residentialTurn !== undefined) && { exteriorWalks: verifiedEntrances.map(({ exteriorWalk }) => exteriorWalk) }) };

      if(pairedDoors) {
        assert.equal(doorPairsChecked,pairedDoors.length);
        check='authored-lighthouse-route';
        const {auditLighthouseNavigation}=await load('tools/building-pool/audit-lighthouse-navigation.mjs');
        result.nativeAccess.beacon=auditLighthouseNavigation(blueprint,
          {world:cold,playerAt:positions.playerAt,placeAt:positions.at},turns);
      }
      if (category === 'house' || category === 'inn') {
        check = category === 'house' ? 'resident-rooms-and-routes' : 'guest-rooms-and-routes';
        result.rooms = deriveNativeRooms(cold, blueprint, overlay, plan, doorSource);
        assert.ok(result.rooms.length > 0);
        if (category === 'inn') {
          try {
            result.reception = verifyAuthoredInnReception(cold, blueprint, plan, overlay);
            const policy = originalRegionalInns.find(inn => inn.canonicalId === canonicalId && inn.sourceVersion === sourceVersion);
            if (policy) {
              const plot = { ...plan, canonicalId };
              const guestRooms = inspectVillageGuestRooms(cold, plot);
              assert.ok(guestRooms, 'The original inn beds failed live physical verification');
              const physical = guestRooms.rooms.concat(guestRooms.nonGuestRooms ?? []);
              assert.deepEqual(physical.map(room => room.id).sort(), result.rooms.map(room => room.room).sort());
              assert.equal(inspectVillageWorkplaces(cold, [plot], [policy]).length, 1, 'The original desk failed live workplace verification');
              result.reception.liveCoverage = true;
            }
          }
          catch (error) { result.receptionRefusal = String(error.message).split('\n')[0]; }
        }
      } else if ([...originalSeedSorting, ...originalInventoryInspections].some(row => row.canonicalId === canonicalId)) {
        const plot = { ...plan, canonicalId, sourceVersion, turns }, inspection = inventoryInspectionFor(plot);
        check = inspection ? 'original-inventory-inspection-workday' : 'original-seed-sorting-workday';
        const binding = inspection ?? seedSortingFor(plot);
        assert(binding && sha(JSON.stringify(blueprint)) === sourceVersion);
        assert.equal(sha(JSON.stringify(contract)), binding.placementContractSha256);
        const { routeOffset, publicCell, fixtures, occupation, appearance, floor } = binding;
        const stations = binding.inspectionStations ?? binding.seedStations;
        if (inspection) {
          assert.equal(new Set(stations.map(s => s.fixture)).size, 2);
          const replacements = stations.map(s => fixtures[s.fixture]).map(table =>
            blueprint.placements.findIndex(cell => String(cell.at) === String(table.at) && cell.asset === 'live:wood'));
          assert.deepEqual(overrides, replacements.filter(i => i >= 0).sort((a,b) => a-b)
            .map(i => [i, {asset:'pack4:059',numericId:172}]));
        } else assert.deepEqual(overrides, []);
        const walkable = new Set(blueprint.walkable.map(String));
        const inside = (p, room) => p.every((v,i) => v >= room.min[i] && v < room.max[i]);
        const cells = routeOffset.map(p => p.map(Math.floor));
        const adjacent = (a,b) => a[1] === b[1] && Math.abs(a[0]-b[0]) + Math.abs(a[2]-b[2]) === 1;
        assert([...cells, publicCell].every(p => walkable.has(String(p))));
        assert(!cells.some(p => String(p) === String(publicCell)) && adjacent(publicCell, cells.at(-1)));
        assert.equal(blueprint.placements.filter(c => c.role === 'furnishing').length, fixtures.length);
        assert.deepEqual(new Set(stations.map(s => fixtures[s.fixture].numericId)), new Set(inspection ? [172] : [170,171,172]));
        for (const [i, {fixture, waypoint, room, label}] of stations.entries()) {
          const station = fixtures[fixture], bounds = blueprint.rooms.find(r => r.id === room);
          assert(bounds && inside(station.at,bounds) && inside(cells[waypoint],bounds));
          assert(adjacent(station.at, cells[waypoint]) && (i ? waypoint > stations[i-1].waypoint : waypoint === 0));
          assert.equal(overlay.staticPlacements.filter(c => c.role === 'furnishing' && c.asset === station.asset &&
            String(c.at) === String(station.at) && (c.purpose ?? c.label) === label).length, 1);
        }
        assert.equal(stations.at(-1).waypoint, cells.length-1);
        assert(inside(publicCell,blueprint.rooms.find(r => r.id === stations.at(-1).room)));
        const [work] = inspectVillageWorkplaces(cold, [plot], [binding]);
        assert(work);
        const query = createWorldQuery(createM7MobCollisionReader(cold), { resident: () => true, sectionAt: runtimeSectionForY });
        const verifiedMovementTicks = [work.route, work.route.toReversed()].map(path => {
          const movement = walkResidentRoute(query, path, cold.seed, resident);
          assert.ok(movement.ok && movement.grounded, JSON.stringify(movement));
          return movement.ticks;
        });
        result.workday = { occupation, appearance, activity: inspection ? inspection.recordKind + ' inspection and records' : 'seed sorting', liveCoverage: true,
          derivedFromOriginalRooms: true, nativeBinding: binding, verifiedMovementTicks,
          visitor: { room: stations.at(-1).room, cell: publicCell, floor },
          staff: { room: stations[0].room, cell: cells[0] }, route: routeOffset };
      } else if (category === 'tavern' && villagePublicanForPlot({ canonicalId, sourceVersion, turns })) {
        check = 'original-publican-counter-and-workday';
        const plot = { ...plan, canonicalId, sourceVersion, turns }, binding = villagePublicanForPlot(plot);
        assert.equal(sha(JSON.stringify(contract)), binding.placementSha256);
        assert.deepEqual(contract.entrances, [{ at: binding.door, facing: 'north', road: true }]);
        const serviceRoom = blueprint.rooms.find(room => room.id === (binding.serviceRoom ?? 'taproom'));
        if (hasPublicanTable(binding)) {
          assert.ok(serviceRoom && binding.fixtures.every(f => blueprint.placements.some(c =>
            c.role === 'furnishing' && c.room === serviceRoom.id && c.asset === f.asset &&
            String(c.at) === String(f.at) && c.orientation === 'north')));
        } else assert.ok(serviceRoom && blueprint.placements.some(c => c.asset === 'pack5:086' && c.room === serviceRoom.id &&
          String(c.at) === String(binding.fixtures[0].at) && c.orientation === 'north'));
        assert.ok([...binding.route, binding.publicCell].every(point => point.every((v, i) =>
          v >= serviceRoom.min[i] && v < serviceRoom.max[i]) && blueprint.walkable.some(cell => cell.join() === point.join())));
        const failures = [];
        const [work] = inspectVillageWorkplaces(cold, [plot], [binding], { onRefusal: reason => failures.push(reason) });
        assert.ok(work, JSON.stringify(failures));
        const query = createWorldQuery(createM7MobCollisionReader(cold), { resident: () => true, sectionAt: runtimeSectionForY });
        const verifiedMovementTicks = [work.route, work.route.toReversed()].map(path => {
          const movement = walkResidentRoute(query, path, cold.seed, resident);
          assert.ok(movement.ok && movement.grounded, JSON.stringify(movement));
          return movement.ticks;
        });
        result.workday = { occupation: binding.occupation, appearance: binding.appearance, liveCoverage: true,
          visitor: { room: serviceRoom.id, cell: binding.publicCell, floor: binding.floor },
          staff: { room: serviceRoom.id, cell: binding.route[0] }, nativeBinding: binding, verifiedMovementTicks,
          route: work.route.map(point => point.map((v, i) => v - plan.origin[i])) };
      } else if (category === 'stable') {
        try { result.shelter = verifyOriginalStableShelter(cold, blueprint, plan, overlay); }
        catch (error) { result.shelterRefusal = String(error.message).split('\n')[0]; }
      } else {
        try {
          result.workday = verifyAuthoredHearthWorkday(cold, blueprint, plan, overlay, doorSource);
          // Workday routes are measured in rotated world offsets. The receiver expects original continuous source coordinates.
          const [sourceWidth,,sourceDepth]=original.dimensions;
          const sourceRoute=result.workday?.route?.map(([x,y,z])=>turns===1?[z,y,sourceDepth-x]:turns===2?[sourceWidth-x,y,sourceDepth-z]:turns===3?[sourceWidth-z,y,x]:[x,y,z]);
          const policy = [...originalForestBathhouses, ...originalFiberBarns, originalScreeledgeBath].find(contract =>
            contract.canonicalId === canonicalId && contract.sourceVersion === sourceVersion);
          if (policy) {
            const row = result.workday;
            assert.deepEqual([policy.publicCell, policy.routeOffset], [row?.visitor.cell, sourceRoute]);
            assert.equal(inspectVillageWorkplaces(cold, [{ ...plan, canonicalId }], [policy]).length, 1,
              'The original service rooms failed live workplace verification');
            row.liveCoverage = true;
          }
          if (result.workday?.derivedFromOriginalRooms) {
            const { activity, appearance, occupation, visitor } = result.workday;
            const [x, , z] = original.dimensions;
            const binding = { key: canonicalId.replaceAll(':', '-'), canonicalId, sourceVersion, turns,
              extents: { x, z }, building: blueprint.title,
              displayName: blueprint.title + (occupation === 'barn-worker' ? ' Barn Worker' : ' Bath Attendant'),
              occupation, appearance, routeOffset: sourceRoute, publicCell: visitor.cell, floor: visitor.floor,
              publicShift: 0, intents: derivedWorkdayIntents[activity] ?? derivedWorkdayIntents[occupation] };
            assert.equal(inspectVillageWorkplaces(cold, [{ ...plan, canonicalId }], [binding]).length, 1,
              'The derived room binding failed the existing physical workplace owner');
            result.workday.nativeBinding = policy === originalScreeledgeBath ? policy : binding;
          }
        }
        catch (error) { result.workdayRefusal = String(error.message).split('\n')[0]; }
      }
      if (probeQuarterTurn) {
        result.orientationAdvisory = { kind:'detached-stock-native-quarter-turn-v1', grantsPlacementAuthority:false,
          sourceVersion, orientation:turns, contractSha256:sha(JSON.stringify(contract)),
          worldDoor:plan.entrances[0], exteriorWalk:verifiedEntrances[0].exteriorWalk };
        result.nativeOrigin = origin;
        result.turns = turns;
        result.state = 'orientation-advisory';
        results.push(result);
        continue;
      }
      result.placement = placement ?? contract;
      result.fixtureOverrides = overrides; if(reviewedDividerLayout){result.reviewedDividerPairs=reviewedDividerLayout.pairs;result.reviewedDividerSingles=reviewedDividerLayout.singles;}
      result.nativeOrigin = origin;
      result.turns = turns;
      if (geometryDirectory) await writeFile(resolve(geometryDirectory, sourceVersion + '.json.gz'), gzipSync(geometry), { flag: 'wx' });
      result.state = 'native-compatible';
      if (prefabVisualCapture) {
        check = 'visual-only-controlled-owner-capture';
        let overlaySha256;
        if (overrides.length) {
          assert.equal(turns,0);
          assert.deepEqual(result.placement,intrinsicHearthContract(blueprint,sourceVersion,turns,createHearthFixtureContract,createPlacementContract));
          const {deriveHearthVariants,checkHearthVariantOwners}=await import('./prestige-hearth-variants.mjs');
          const derived=deriveHearthVariants(blueprint,sourceVersion,auditM1PhysicalSources,pairedDoors,sha(geometry));
          assert.deepEqual(overrides,derived.binding.overrides);
          assert.equal(sha(JSON.stringify(overlay)),derived.overlaySha256);
          checkHearthVariantOwners(derived.mounted,plan,snapshot[3],snapshot[1]);
          overlaySha256=derived.overlaySha256;
        }
        prefabVisualCapture({ seed: 179, generator: M7_ENVIRONMENT_GENERATOR,
          ...(overlaySha256 && {overlaySha256}),
          plot: {canonicalId, sourceVersion, origin, turns}, contract: result.placement,
          support: {topY: origin[1] - 1, recessed: [...recessed]},
          producer: result.producer, nativeSnapshot: result.nativeSnapshot, includePack3,
          before: visualBefore, mounted: captureBanks() });
      }
    } catch (error) {
      result.state = 'exception';
      result.failedCheck = check;
      result.reason = String(error.message).split('\n')[0];
    }
    results.push(result);
  }
  return { evidenceScope: 'Original Hearths source and runtime compatibility on bounded native support',
    inspected: results.length, geometryReads, reusedNative, transferReads, distinctOriginalEvidenceFiles: evidence.size,
    passed: results.filter(row => row.state === 'native-compatible').length,
    failures: Object.groupBy(results.filter(row => row.state === 'exception').map(row => row.canonicalId),
      id => results.find(row => row.canonicalId === id).failedCheck),
    milliseconds: Math.round(performance.now() - started), results };
}

function deriveNativeRooms(world, blueprint, overlay, plan, doorSource) {
  const positions = housePositions(overlay, plan);
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
    observe: () => ({ hazard: false }) });
  const beds = overlay.staticPlacements.filter(cell => cell.role === 'furnishing' && cell.asset === 'pack5:082');
  const used = new Set();
  const rooms = beds.map(authored => {
    const room = blueprint.rooms.find(item => item.id === authored.room);
    assert.ok(room && (blueprint.category === 'inn' || !used.has(room.id)), 'Missing or repeated original bedroom ' + authored.room);
    if (blueprint.category === 'inn') assert.ok(authored.at.every((v,i) => v >= room.min[i] && v < room.max[i]), 'Bed outside its authored room');
    used.add(room.id);
    const bed = positions.at(authored.at), mounted = world.pack5Layer.cell(bed);
    assert.deepEqual([mounted?.symbolicId, mounted?.variant, mounted?.anchor], [authored.asset, authored.variant, bed]);
    const anchorDistance = cell => cell.reduce((distance, value, axis) => distance + Math.abs(value - authored.at[axis]), 0);
    const reachable = blueprint.walkable.filter(cell => cell.every((value, axis) => value >= room.min[axis] && value < room.max[axis]))
      .sort((first, second) => anchorDistance(first) - anchorDistance(second)).filter(cell => {
        const [x, y, z] = positions.at(cell);
        return query.grounded([x + .5, y, z + .5], resident.body);
      });
    return { room: room.id, bed, bedVariant: mounted.variant, bedRotation: mounted.rotation, targets: reachable.slice(0, 6).map(positions.at) };
  });
  const routes = traceOriginalHearthRoutes(world, blueprint, positions, rooms.flatMap(room => room.targets),
    { ...doorSource, buildHearthsDoorSuccessor: () => overlay });
  const verified = rooms.map(({ targets, ...room }) => {
    for (const point of targets) {
      const route = routes.get(point.join(','))?.waypoints;
      if (!route) continue;
      const outward = walkResidentRoute(query, route, world.seed, resident);
      const returning = walkResidentRoute(query, route.toReversed(), world.seed, resident);
      if (outward.ok && returning.ok) return { ...room, route };
    }
    throw Error('Original bedroom has no verified player and resident route: ' + room.room);
  });
  if (blueprint.category !== 'inn') return verified;
  // Rent rooms, not individual bunks. Every bed still needs a distinct
  // mounted anchor and its own verified bidirectional route.
  const byRoom = new Map(), anchors = new Set();
  for (const bed of verified) {
    assert(!anchors.has(bed.bed.join()), 'Repeated bed anchor');
    anchors.add(bed.bed.join());
    const room = byRoom.get(bed.room);
    if (!room) byRoom.set(bed.room, bed);
    else (room.extraBeds ??= []).push(bed);
  }
  return [...byRoom.values()];
}

