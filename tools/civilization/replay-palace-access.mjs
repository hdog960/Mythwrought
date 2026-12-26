import {palaceRoadPrefix} from './palace-road-prefix-DOT.mjs';
// Read-only native replay on the paved image. Browser interaction and recovery are separate checks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { replayStockGroundedStops } from './native-lighthouse-route-replay.mjs';
import { verifyOriginalInstitution } from './original-institution-placement.mjs';
import { verifyPalaceNative } from './prepare-palace-access.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = data => sha(JSON.stringify(data));
const center = ([x, y, z]) => [x + .5, y, z + .5];

export async function replayPalaceAccess(input) {
  const start = performance.now();
  const [sourceBytes, nativeBytes, pairBytes, runner] = await Promise.all([
    ...['source', 'native', 'pair'].map(name => readFile(resolve(input, name + '.json'))),
    readFile(new URL(import.meta.url))
  ]);
  const source = JSON.parse(sourceBytes), native = JSON.parse(nativeBytes), pair = JSON.parse(pairBytes);
  const { placement, paving } = pair, scope = villagePlacementStageScope(placement);
  assert.deepEqual(scope, { site: native.site.id, seed: native.seed, generator: native.generator });
  assert.deepEqual([native.builderHead, native.builderTree], [alphaBuildingScope.builderHead, alphaBuildingScope.builderTree]);
  assert.deepEqual([source.type, source.variant, source.architecturalNotes.entrance, source.biome],
    ['castle-palace', 1, 'unobstructed-gate', native.site.biome]);
  assert.equal(source.id, 'r4:castle-palace:' + source.biome + ':' + source.size + ':01');
  assert.equal(native.site.classification, source.size === 'large' ? 'town' : 'village');
  const sourceVersion = sha(sourceBytes);
  requireNewAlphaBuilding({ canonicalId: source.id, sourceVersion });
  const institution = originalInstitutionPlacement(source, sourceVersion);
  assert.equal(institution.overlay.doors.length, 0);
  // The course digest uses the frozen Builder contract's serialized field order.
  const { canonicalId, dimensions, foundations, entrances, surfaceKinds, setbacks,
    maxFoundationDepth, maxFoundationCells, maxSurfaceRise } = institution.placement;
  const contract = { canonicalId, sourceVersion, dimensions, foundations, entrances, orientations: [0],
    surfaceKinds, setbacks, maxFoundationDepth, maxFoundationCells, maxSurfaceRise };
  const plot = verifyPalaceNative(native, pair, source, contract, scope);
  const { accepted } = native.results[0], { winner } = accepted.publicApproachCourse;
  const { stage } = openVillagePlacementStage(paving, scope);
  const at = local => local.map((n, i) => n + plot.origin[i]);
  const forecourt = institution.publicApproach.map(at);
  assert.deepEqual(accepted.mountedEntrances, [{ at: forecourt[0], facing: 'north', road: true }]);
  const gate = at(institution.entries[0].at);
  assert.deepEqual(forecourt.at(-1), gate);
  const [rx, ry, rz] = stage.road[0].at;
  const connector=palaceRoadPrefix(accepted,stage.road);
  const course = winner.course.map(({ x, feet, z }) => center([x, feet, z]));
  // The last stop of the signed course is one cell inside the apron.
  assert.deepEqual(course.at(-1), center(forecourt[1]));
  const inside = [1, 2].map(dz => [gate[0], gate[1], gate[2] + dz]);
  const replay = await inspectSavedVillageStage(paving, world => {
    assert.equal(world.base.generationProfile.generator, scope.generator);
    for (const { at: cell } of stage.road) assert.equal(world.get(...cell), VILLAGE_ROAD_PAVING_ID);
    const first = pavedRoadPosition(world, rx, ry + 1, rz);
    const route = [center([rx, first.feet, rz]), ...connector.slice(1), ...course, ...forecourt.slice(2).map(center), ...inside.map(center)].filter((p,i,a)=>!i||p.some((x,j)=>x!==a[i-1][j]));
    const walk = replayStockGroundedStops(world, route);
    assert(walk.ok, JSON.stringify(walk.inward.blocked ?? walk.outward?.blocked));
    const interiors = verifyOriginalInstitution(world, source, institution, { ...plot, entrances: accepted.mountedEntrances });
    assert.deepEqual(interiors, accepted.interiors);
    return { route, walk, interiors };
  }, { allowCompactPack1: true });
  return {
    schema: 'mythwrought.palace-paved-access.v1', nativeOnly: true, admitted: false, scope, plot,
    builderHead: native.builderHead, builderTree: native.builderTree, runnerSha256: sha(runner),
    sourceSha256: sourceVersion, nativeReportSha256: sha(nativeBytes), pairSha256: sha(pairBytes),
    placementSha256: sha(placement), pavingSha256: sha(paving), pavedImageSha256: hash(stage.staged),
    contractSha256: hash(contract), courseSha256: hash(accepted.publicApproachCourse),
    gate, forecourt, ...replay, saveUnchanged: true, elapsedMs: Math.round(performance.now() - start)
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [input, output] = process.argv.slice(2);
  assert(input && output && process.argv.length === 4, 'Pass INPUTDIR FRESH_RESULT_JSON');
  const report = await replayPalaceAccess(input);
  const bytes = JSON.stringify(report, null, 2) + '\n';
  await writeFile(output, bytes, { flag: 'wx' });
  console.log(report.plot.canonicalId, report.walk.frames, 'frames', report.elapsedMs, 'ms', sha(bytes));
}
