import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectVillagePlacementStage, openVillagePlacementStage, repairVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { prepareCityRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { hearthPlotReservation, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { pavedRoadPosition } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { mountainV8Storage, V8_STORAGE_PREFIX } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { worldSlotKey } from '../../src/seeds.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { prepareProposedSnowHouse } from './proposed-snow-house-repair.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [builder, winterglassPath, northglazePath, flag, ...extra] = process.argv.slice(2);
const output = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(builder && winterglassPath && northglazePath && !extra.length && (!flag || output),
  'Pass pinned Builder, the Winterglass and Northglaze stages, and optionally --stage=PATH.');
const load = path => import(pathToFileURL(resolve(builder, path)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createHearthFixtureContract }, { planBuildingPlacement }, { validateBlueprint },
  frostpine, winterglass, northglaze, winterStage, northStage] = await Promise.all([
  openPinnedBuilderSources(builder), load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/unified/placement.mjs'), load('src/building-pool/roadmap-1a/legacy-schema.mjs'),
  read(new URL('v328-frostpine-native-repair.json', evidence)), read(new URL('v328-winterglass-linked-native.json', evidence)),
  read(new URL('v328-northglaze-linked-native.json', evidence)), read(winterglassPath), read(northglazePath),
]);
const { scope } = northglaze, { seed, generator } = scope;
const record = northStage.extension.record, sourceSha256 = northglaze.replay.stage.sha256;
assert.equal(sha(winterStage.predecessor), frostpine.placementSha256);
assert.equal(sha(winterStage.extension.record), winterglass.replay.stage.sha256);
assert.equal(winterStage.extension.record, northStage.predecessor);
assert.equal(sha(record), sourceSha256);
const { stage: source } = openVillagePlacementStage(record, scope);
assert.deepEqual(source.plots, [frostpine, winterglass, northglaze].map(({ id, proposedVersion, origin }) =>
  ({ canonicalId: id, sourceVersion: proposedVersion, origin, turns: 0 })));

const natural = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(natural, 3, 4);
assert.equal(site.id, scope.site);
const { successor } = await prepareProposedSnowHouse(inherited, frostpine.id, validateBlueprint);
const firstContract = createHearthFixtureContract(successor, { sourceVersion: frostpine.proposedVersion, turns: 0,
  maxFoundationCells: successor.placements.filter(cell => cell.role === 'foundation').length * 4 });
const [x, y, z] = frostpine.origin, [w, , d] = firstContract.dimensions;
const { candidate: first } = surveyHearthCityPlot(natural, site, firstContract, planBuildingPlacement, {
  centers: [[x + Math.floor(w / 2), y, z + Math.floor(d / 2)]], stride: 2, radius: 2, supportApproach: true,
  acceptPlacement: ({ plan }) => plan.origin.every((value, axis) => value === frostpine.origin[axis]),
});
assert.ok(first);
const [second] = winterStage.extension.neighborhood, [third] = northStage.extension.neighborhood;
assert.deepEqual(second.plan, winterglass.plan);
assert.deepEqual(third.plan.origin, northglaze.origin);
const plots = [first, second, third];
const reservations = plots.map(hearthPlotReservation);
const reserved = (x, z) => reservations.some(check => check(x, z));
const routes = [winterStage.approach, northStage.approach];
assert.deepEqual(routes.map(route => route.length), [winterglass.connection, northglaze.connection]);
assert.deepEqual(routes[0][0], first.approaches[0].at(-1));
assert.deepEqual(routes[0].at(-1), second.approaches[0].at(-1));
assert.deepEqual(routes[1].at(-1), third.approaches[0].at(-1));
assert.deepEqual(routes[1][0], northglaze.junction);
assert.ok(routes[0].some(cell => cell.join(',') === northglaze.junction.join(',')));

const primary = worldSlotKey(seed), entries = new Map([[primary, 'ordinary slot sentinel']]);
const raw = { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value),
  removeItem: key => entries.delete(key), key: index => [...entries.keys()][index] ?? null, get length() { return entries.size; } };
const storage = storageForVillageImage(seed, source.staged, mountainV8Storage(raw));
const paved = await inspectSavedVillageStage(record, async world => {
  const plan = prepareCityRoadPlacement({ getWorld: () => world, storage, site, routes, reserved,
    plots: plots.map(({ plan }) => plan), retainNaturalApproaches: true });
  assert.ok(plan.ok, plan.state);
  const interrupted = await plan.place({ record: plan.record, isolated: true, verifyWriteAuthority: authority =>
    authority.seed === seed && authority.generator === generator && authority.site === site.id, storage: { ...raw, setItem(key, value) {
    if (key === V8_STORAGE_PREFIX + primary) throw Error('Injected city road primary interruption');
    raw.setItem(key, value);
  } } });
  assert.equal(interrupted.state, 'journal-recoverable');
  assert.equal(inspectVillagePlacementStage(storage, plan.record, scope).state, 'journal-recoverable');
  assert.deepEqual(repairVillagePlacementStage(storage, plan.record, scope, () => true),
    { ok: true, state: 'staged', repaired: true });
  return plan.record;
});
const { stage } = openVillagePlacementStage(paved, scope);
assert.deepEqual(stage.before, source.staged);
assert.deepEqual(stage.plots, source.plots);
assert.deepEqual(readVillagePlacementSave(storage, seed), stage.staged);
assert.equal(raw.getItem(primary), 'ordinary slot sentinel');
for (const owner of ['manual14', 'pack5']) assert.deepEqual(stage.staged[owner], source.staged[owner]);
assert.ok(stage.road.every(({ at: [x, , z] }) => !reserved(x, z)));
const paving = new Set(stage.road.map(({ at }) => at.join(',')));
const pavedAt = ([x, feet, z]) => paving.has([x, feet - 1, z].join(','));
const sampleIndex = routes[0].findIndex((point, index, route) => route[index + 1]?.[1] === point[1] &&
  pavedAt(point) && pavedAt(route[index + 1]));
assert.ok(sampleIndex >= 0);
const sample = { from: routes[0][sampleIndex], to: routes[0][sampleIndex + 1] };
const roadPaths = await inspectSavedVillageStage(paved, world => {
  for (const { at, state } of stage.road) assert.deepEqual(world.getPack2State(...at), state);
  return routes.map(route => {
    const poses = route.map(([x, feet, z]) => pavedAt([x, feet, z]) ? pavedRoadPosition(world, x, feet, z) : { x, feet, z });
    const forward = traverseRetainedDescent(world, poses);
    const reverse = traverseRetainedDescent(world, poses.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
    return { length: route.length, forward, reverse };
  });
});
if (output) await writeFile(output, paved, { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, sourceSha256, placements: stage.plots, junction: northglaze.junction,
  pavedCells: paving.size, firstPaving: stage.road[0].at, sample, roadPaths, stageSha256: sha(paved), stageBytes: Buffer.byteLength(paved),
  constructionSidecarsPreserved: true, ordinarySlotPreserved: true, exactInterruptedJournalRepaired: true }, null, 2));
