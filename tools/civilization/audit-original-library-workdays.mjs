import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { settlementClassForSite } from '../../src/civilization/settlement-identity.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, reportPath, output, geometryDirectory, ...extra] = process.argv.slice(2);
assert.ok(builder && reportPath && output && !extra.length,
  'Pass BUILDER, a native Library terrain report, OUTPUT and an optional directory of authenticated geometry.');
const began = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const native = JSON.parse(await readFile(reportPath, 'utf8'));
assert.ok(native.saveUnchanged && settlementClassForSite(native.site.id) === 'city' && native.results.length <= 8);
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:root-archivist');
const steps = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const cell = point => point.join(',');

function verifyWorkday(world, original, plot) {
  const { overlay } = originalInstitutionPlacement(original, plot.sourceVersion);
  const plan = { ...plot, entrances: plot.mountedEntrances };
  const { playerAt } = housePositions(overlay, plan);
  const place = ([x, feet, z]) => playerAt([x + .5, feet, z + .5]);
  const catalogue = original.spaces.find(({ kind }) => kind === 'catalogue').access;
  const reader = original.spaces.find(({ kind }) => kind === 'reading-room').access;
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const pathCells = new Set(original.navigation.map(({ at }) => cell(at)));
  assert.ok(pathCells.has(cell(catalogue)) && pathCells.has(cell(reader)));
  const routeByCell = new Map([[cell(catalogue), null]]);
  const queue = [catalogue], goal = cell(reader);
  for (let index = 0; index < queue.length && !routeByCell.has(goal); index++) {
    const point = queue[index], [x, y, z] = point;
    for (const [dx, dz] of steps) {
      const next = [x + dx, y, z + dz], key = cell(next);
      if (routeByCell.has(key) || !pathCells.has(key) || !query.grounded(place(next), species.body)) continue;
      routeByCell.set(key, point);
      queue.push(next);
    }
  }
  if (!routeByCell.has(goal)) return { state: 'staff-cell-route-refused', catalogue, reader, checked: queue.length };
  const local = [];
  for (let point = reader; point; point = routeByCell.get(cell(point))) local.push(point);
  local.reverse();
  const route = local.map(place);
  const forward = walkResidentRoute(query, route, world.seed, species);
  const reverse = walkResidentRoute(query, route.toReversed(), world.seed, species);
  return { state: forward.ok && reverse.ok ? 'native-workday' : 'staff-movement-refused', catalogue, reader, local, route, forward, reverse };
}

const results = [];
let archiveReads = 0;
for (const row of native.results) {
  if (row.state !== 'native-placement') continue;
  const { canonicalId, sourceVersion, accepted } = row;
  const original = sources.get(canonicalId);
  assert.equal(inherited.get(canonicalId).category, 'library');
  assert.deepEqual([original.version, git('rev-parse', builderHead + ':' + original.sourcePath)], [sourceVersion, original.sourceBlob]);
  const record = await readFile(reportPath + '.' + canonicalId.replaceAll(':', '-') + '.stage.json', 'utf8');
  assert.equal(sha(record), accepted.stageSha256);
  const { blueprint, archiveRead } = await readPinnedBlueprint(inherited, original, geometryDirectory);
  archiveReads += Number(archiveRead);
  const evidence = await inspectSavedVillageStage(record, world => {
    const snapshot = () => JSON.stringify([world.save(), world.pack2Snapshot(), world.manual14Layer.snapshot(), world.pack5Layer.snapshot()]);
    const initial = snapshot();
    const workday = verifyWorkday(world, blueprint, { ...accepted, sourceVersion });
    assert.equal(snapshot(), initial);
    return workday;
  });
  const result = { canonicalId, sourceVersion, origin: accepted.origin, turns: accepted.turns, stageSha256: accepted.stageSha256, ...evidence };
  results.push(result);
  console.log(JSON.stringify({ canonicalId, state: result.state, positions: result.route?.length }));
}
await writeFile(output, JSON.stringify({ builderHead, builderTree, scope: native.site.id, geometryReads: results.length,
  archiveReads, transferReads: results.length - archiveReads, milliseconds: Math.round(performance.now() - began), results }, null, 2) + '\n', { flag: 'wx' });
