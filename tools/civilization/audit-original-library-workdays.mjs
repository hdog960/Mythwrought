import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { inspectOriginalCivicHall } from '../../src/civilization/original-civic-hall.mjs';
import { inspectOriginalLibraryCourse } from '../../src/civilization/original-library-course.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, reportPath, output, geometryDirectory, ...extra] = process.argv.slice(2);
assert.ok(builder && reportPath && output && !extra.length,
  'Pass BUILDER, a native institution terrain report, OUTPUT and an optional directory of authenticated geometry.');
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const native = JSON.parse(await readFile(reportPath, 'utf8'));
assert.ok(native.saveUnchanged && settlementClassForSite(native.site.id) === 'city' && native.results.length <= 8);
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:root-archivist');

const inspectCourse = { library: inspectOriginalLibraryCourse, 'civic-hall': inspectOriginalCivicHall };

function verifyWorkday(world, original, plot) {
  const course = inspectCourse[original.type](world, original, plot);
  if (!course) return { state: 'staff-cell-route-refused' };
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const { route } = course;
  const forward = walkResidentRoute(query, route, world.seed, species);
  const reverse = walkResidentRoute(query, route.toReversed(), world.seed, species);
  return { state: forward.ok && reverse.ok ? 'native-workday' : 'staff-movement-refused', ...course, forward, reverse };
}

const results = [];
let archiveReads = 0;
for (const row of native.results) {
  if (row.state !== 'native-placement') continue;
  const { canonicalId, sourceVersion, accepted } = row;
  const original = sources.get(canonicalId);
  assert.ok(Object.hasOwn(inspectCourse, inherited.get(canonicalId).category));
  assert.deepEqual([original.version, git('rev-parse', builderHead + ':' + original.sourcePath)], [sourceVersion, original.sourceBlob]);
  const record = await readFile(reportPath + '.' + canonicalId.replaceAll(':', '-') + '.stage.json', 'utf8');
  assert.equal(sha(record), accepted.stageSha256);
  const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, original, geometryDirectory);
  archiveReads += Number(archiveRead);
  const evidence = await inspectSavedVillageStage(record, world => {
    const snapshot = () => JSON.stringify([world.save(), world.pack2Snapshot(), world.manual14Layer.snapshot(), world.pack5Layer.snapshot()]);
    const initial = snapshot();
    const workday = verifyWorkday(world, blueprint, { ...accepted, canonicalId, sourceVersion });
    assert.equal(snapshot(), initial);
    return workday;
  });
  const result = { canonicalId, sourceVersion, origin: accepted.origin, turns: accepted.turns, stageSha256: accepted.stageSha256, ...evidence };
  results.push(result);
  console.log(JSON.stringify({ canonicalId, state: result.state, positions: result.route?.length }));
}
await writeFile(output, JSON.stringify({ builderHead, builderTree, scope: native.site.id, geometryReads: results.length,
  archiveReads, transferReads: results.length - archiveReads, milliseconds: Math.round(performance.now() - began), results }, null, 2) + '\n', { flag: 'wx' });
