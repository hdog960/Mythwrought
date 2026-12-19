import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { prepareCombinedSettlementRoad } from '../../src/civilization/combined-settlement-region.mjs';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection, hasWalkableSettlementEntrance } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [builder, output, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Pass the clean pinned Builder checkout and a fresh paired-stage output');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const read = async name => gunzipSync(await readFile(new URL('original-sunspire-school-1287-' + name + '.json.gz', evidence)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { builderHead, builderTree, sources, git } = await openPinnedBuilderSources(builder);
const { createPlacementContract, planBuildingPlacement } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
const bytes = await read('blueprint'), blueprint = JSON.parse(bytes), version = sha(bytes);
const source = sources.get(blueprint.id);
assert.equal(source.version, version);
assert.equal(git('rev-parse', builderHead + ':' + source.sourcePath), source.sourceBlob);
const rows = [];
for (const [name, stageName] of [['native', 'stage'], ['independent-native', 'independent-stage']]) {
  const [native, packed] = await Promise.all([read(name), read(stageName)]);
  const input = JSON.parse(native), [row] = input.results;
  assert.deepEqual([input.builderHead, input.builderTree, row.sourceVersion, sha(packed), input.saveUnchanged],
    [builderHead, builderTree, version, row.accepted.stageSha256, true]);
  const placement = packed.toString(), identity = villagePlacementStageScope(placement);
  const { stage } = openVillagePlacementStage(placement, identity), [plot] = stage.plots;
  assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.origin, plot.turns],
    [blueprint.id, version, row.accepted.origin, row.accepted.turns]);
  const site = input.site;
  const before = storageForVillageImage(identity.seed, stage.before);
  const { world: prior } = openM2World(before, planM2WorldChoice(String(identity.seed)));
  const original = originalInstitutionPlacement(blueprint, version);
  const contract = createPlacementContract({ ...original.placement, orientations: [plot.turns] });
  const center = plot.origin.map((value, axis) => value + (axis === 1 ? 0 : Math.floor(contract.dimensions[axis] / 2)));
  const search = scanHearthPlot(prior, site, contract, planBuildingPlacement, 'city', { centers: [center], radius: 1, stride: 1,
    tradeApproach: true, screenFoundation: (x, z) => x === plot.origin[0] && z === plot.origin[2] ? undefined : 'different-pose',
    acceptPlacement: ({ plan }) => plan.origin.join(',') === plot.origin.join(',') });
  let scan = search.next();
  while (!scan.done) scan = search.next();
  const { candidate } = scan.value;
  assert.ok(candidate);
  assert.deepEqual(candidate.plan.entrances, row.accepted.mountedEntrances);
  const approach = candidate.approaches[0], roadEnd = approach.at(-1);
  const survey = { site, plots: [{ candidate }], isCurrent: () => true };
  const reserved = hearthPlotReservation(candidate);
  const away = plot.turns === 0 ? -1 : 1;
  const { paving, branch, refusedBranches } = await inspectSavedVillageStage(placement, world => {
    assert.ok(hasWalkableSettlementEntrance(world, candidate));
    const refusedBranches = [];
    for (const depth of [7, 10, 13]) for (const side of [0, -4, 4]) {
      const x = roadEnd[0] + side, z = roadEnd[2] + away * depth;
      const bearing = readSettlementPlotBearing(world, x, z, site.biome);
      if (!bearing || bearing.water) { refusedBranches.push({ x, z, reason: 'unsupported-road-end' }); continue; }
      const target = [x, bearing.topY + 1, z];
      const link = findVillageConnection(world, site, roadEnd, target, reserved);
      if (!link?.forward.ok || !link.reverse.ok) {
        refusedBranches.push({ target, reason: 'road-connection', ...(link && { forward: link.forward, reverse: link.reverse }) });
        continue;
      }
      const plan = prepareCombinedSettlementRoad({ scope: identity, record: placement,
        survey: { ...survey, links: [link.route] }, verifyNavigation: true });
      if (plan.ok) return { paving: plan.record, branch: link.route, refusedBranches };
      refusedBranches.push({ target, reason: plan.state });
    }
    assert.fail('No original Sunspire paving branch: ' + JSON.stringify(refusedBranches));
  });
  const { stage: roads } = openVillagePlacementStage(paving, identity);
  assert.deepEqual(roads.before, stage.staged);
  const courses = row.accepted.interiors.schoolCourses;
  const entrance = candidate.plan.entrances[0].at;
  const teacher = courses.workday.route[0];
  const course = await inspectSavedVillageStage(paving, world => {
    assert.ok(hasWalkableSettlementEntrance(world, candidate));
    for (const offset of [0, .1, -.1, .25, -.25]) {
      const exterior = approach.toReversed().map(([x, y, z]) => [x + .5 + offset, y, z + .5]);
      const interior = Array.from({ length: Math.abs(Math.floor(teacher[2]) - entrance[2]) + 1 },
        (_, step) => [entrance[0] + .5 + offset, entrance[1], entrance[2] + .5 - away * step]);
      const walk = [...exterior, ...interior, ...courses.workday.route.slice(1)];
      const poses = walk.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
      const forward = traverseRetainedDescent(world, poses), reverse = traverseRetainedDescent(world, poses.toReversed());
      if (forward.ok && reverse.ok) return { points: walk, forward, reverse, offset };
    }
    assert.fail('No bidirectional grounded Sunspire entrance-to-classroom course');
  });
  rows.push({ identity, plot, placement, paving, placementSha256: sha(placement), pavingSha256: sha(paving), rawNativeSha256: sha(native),
    branch, pavingCells: roads.road.length, refusedBranches, course, courses });
}
await writeFile(output, JSON.stringify({ builderHead, builderTree, version, wholeSettlementQualified: false, productionQualified: false, rows }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(rows.map(({ identity, placementSha256, pavingSha256, pavingCells, course }) =>
  ({ identity, placementSha256, pavingSha256, pavingCells, positions: course.points.length, forward: course.forward.frames, reverse: course.reverse.frames }))));
