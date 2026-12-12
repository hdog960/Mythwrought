import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createPack3RuntimeStage } from '../../src/builder-assets/pack3-runtime.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthCityPlacement, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { villagePlacementWitnessKey } from '../../src/civilization/placement-owner.mjs';
import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { mountainV8Storage } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openVillageGi2ReceiptAudit } from './village-gi2-receipt.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { auditVillageCohortStage, replaySettlementRoad, replayVillageCohort, replayVillageExtension,
  replayVillagePlot } from './village-plot-replay.mjs';

const [builder, ...options] = process.argv.slice(2);
const currentAlphaProfile = options[0] === '--current-alpha-profile';
const alphaProfile = currentAlphaProfile || options[0] === '--alpha-profile';
const [mode, output, roadOutput, ...extra] = alphaProfile ? options.slice(1) : options;
const roadMode = mode === '--road';
const cohortMode = mode === '--cohort-preflight';
const compact = mode === '--compact' || roadMode || cohortMode;
const durableMode = mode === '--durable';
assert.ok(builder && !extra.length && (!roadOutput || roadMode) &&
  (durableMode || roadMode || cohortMode ? output : mode === undefined && !output || compact),
  'Pass pinned Builder, --durable or --cohort-preflight with pinned UNI, --compact with optional output, or --road with the city stage and optional output');
const generator = currentAlphaProfile ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR :
  alphaProfile ? WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR : WORLD_ASCENSION_LOWEST_STAIR_GENERATOR;
const profile = currentAlphaProfile ? 'v45' : alphaProfile ? 'v43' : 'v41';
const evidenceRoot = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
if (mode === '--compact' && output) assert.ok(process.execArgv.some(arg => arg.startsWith('--localstorage-file=')),
  'Pass the verified city predecessor Web Storage file when exporting an extension');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const source = path => import(pathToFileURL(resolve(builder, 'src/building-pool', path)));
const [{ createPlacementContract, planBuildingPlacement }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }] =
  await Promise.all([source('unified/placement.mjs'), source('builder-b-hearths/session08-door-successors.mjs')]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const pins = [
  ['r1:house:temperate:medium:016', 'd17ee7cac759a3bb70d804be80bb1895b0f729a4f382e59db56830cfd341f859'],
  ['r1:house:temperate:medium:012', 'bb395fc10401ef8f2161badabf276de75dcb4e0c234dda502e2f81ef871f593e'],
  ['r1:house:temperate:medium:011', '841d225a4010f9808d7ffa0531e68ec1ada2a896fdf5978989a1d4350c4df125'],
];
const compactPin = ['r1:house:temperate:medium:003', '673cfa8c6b5e2a4e7d89e6c65911fd31d48fc0a550504bdf4d82453637666df7'];
async function readCompact() {
  const [id, sourceVersion] = compactPin;
  const entry = inherited.get(id);
  const original = await inherited.inspectBlueprint(id, sourceVersion);
  assert.equal(entry.disposition, 'source-reported');
  assert.equal(entry.size, 'medium');
  assert.equal(hash(JSON.stringify(original)), sourceVersion);
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
  const [{ buildFrostwillowNativeRepair }, { validateBlueprint }, { createHearthFixtureContract }] = await Promise.all([
    source('unified/frostwillow-native-repair.mjs'), source('roadmap-1a/legacy-schema.mjs'),
    import(pathToFileURL(resolve(builder, 'tools/building-pool/fixture-placement-contracts.mjs'))),
  ]);
  const frostwillow = buildFrostwillowNativeRepair();
  const precedent = frostwillow.placements.find(cell => cell.asset === 'pack5:084');
  assert.equal(precedent?.variant, 'scholar-oak-stack');
  const roofPrecedent = frostwillow.placements.find(cell => cell.role === 'roof' && cell.asset === 'live:wood');
  assert.deepEqual(roofPrecedent?.occupancy, { kind: 'full-cell', bounds: [0, 0, 0, 1, 1, 1] });
  const shelves = original.placements.filter(cell => cell.asset === 'pack5:084');
  assert.equal(shelves.length, 1);
  const [shelf] = shelves;
  assert.equal(shelf.variant, undefined);
  assert.equal(shelf.room, 'study');
  const roofAsset = 'pack3:025';
  const roof = original.placements.filter(cell => cell.asset === roofAsset);
  assert.equal(roof.length, 399);
  assert.ok(roof.every(cell => cell.role === 'roof' && cell.orientation === 'north'));
  const blueprint = { ...original, placements: original.placements.map(cell => {
    if (cell === shelf) return { ...cell, variant: precedent.variant };
    if (cell.asset === roofAsset) return { ...cell, asset: roofPrecedent.asset, occupancy: roofPrecedent.occupancy };
    return cell;
  }), dependencies: original.dependencies.filter(dependency => dependency.asset !== roofAsset) };
  validateBlueprint(blueprint);
  const version = hash(JSON.stringify(blueprint));
  const foundationContacts = blueprint.placements.filter(cell => cell.role === 'foundation').length;
  return { id, version, blueprint, original, roof, sourceVersion,
    repair: { shelf: { at: shelf.at, asset: shelf.asset, variant: precedent.variant },
      roof: { from: roofAsset, to: roofPrecedent.asset, cells: roof.length }, precedent: 'frostwillow-native-repair' },
    contract: createHearthFixtureContract(blueprint, { sourceVersion: version, turns: 0, maxFoundationCells: foundationContacts * 4 }) };
}

async function readOriginal([id, version]) {
  const { entry, blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(entry.size, 'medium');
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(hash(JSON.stringify(blueprint)), version);
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version }), null);
  const bytes = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
  assert.equal(hash(bytes), fixture.testedSite.evidenceSha256);
  assert.equal(JSON.parse(bytes).rows.find(row => row.canonicalId === id).replay.snapshotSha256, fixture.testedSite.snapshotSha256);
  return { id, version, blueprint, contract: createPlacementContract(fixture.placement) };
}
const seed = 2026, world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, -3, -2);
assert.equal(site?.id, 'civ:surface-v1:2026:-3:-2');
assert.equal(site.classification, 'city');
assert.equal(site.biome, 'temperate');
const start = { base: world.save(), pack2: world.pack2Snapshot() };
const [x, y, z] = site.center;
const primary = await readOriginal(pins[0]);
const [firstWidth, , firstDepth] = primary.contract.dimensions;
const first = surveyHearthCityPlot(world, site, primary.contract, planBuildingPlacement, {
  ...(compact ? { radius: 4, centers: [[-1945 + Math.floor(firstWidth / 2), 11, -1089 + Math.floor(firstDepth / 2)]] }
    : { radius: 32, centers: [site.center, [x - 34, y, z], [x + 34, y, z], [x, y, z - 34], [x, y, z + 34]] }),
});
assert.ok(first.candidate);
assert.deepEqual(first.candidate.plan.origin, [-1945, 11, -1089]);
assert.ok(prepareHearthCityPlacement(() => world, site, primary.contract, planBuildingPlacement, first.candidate).ok);
const reserveFirst = hearthPlotReservation(first.candidate);
const firstLane = first.candidate.approaches[0];
const position = ({ plan, approaches }) => ({ origin: plan.origin, turns: plan.turns, foundationCells: plan.foundationCells, approaches });
const firstSpec = { id: primary.id, version: primary.version, attempts: first.attempts, refusals: first.refusals, ...position(first.candidate) };
const firstPlot = { plan: first.candidate.plan, approach: firstLane, overlay: buildHearthsDoorSuccessor(primary.blueprint) };
const survey = [];
let district;
const neighborPins = compact ? [compactPin] : alphaProfile ? [] : pins.slice(1);
for (const pin of durableMode ? [] : neighborPins) {
  const original = compact ? await readCompact() : await readOriginal(pin);
  let connection;
  const { candidate, attempts, refusals } = surveyHearthCityPlot(world, site, original.contract, planBuildingPlacement, {
    radius: 32, centers: [[x - 70, y, z + 34], [x - 35, y, z + 55], [x - 59, y, z - 33],
      [x + 20, y, z + 53], [x - 80, y, z + 53], site.center], isReserved: reserveFirst,
    acceptPlacement(plot) {
      const reserveSecond = hearthPlotReservation(plot);
      const route = findVillageConnection(world, site, firstLane.at(-1), plot.approaches[0].at(-1),
        (x, z) => reserveFirst(x, z) || reserveSecond(x, z));
      if (!route?.forward.ok || !route.reverse.ok) return false;
      connection = route.route;
      return true;
    },
  });
  survey.push({ id: original.id, version: original.version, attempts, refusals });
  if (!candidate) continue;
  assert.ok(prepareHearthCityPlacement(() => world, site, original.contract, planBuildingPlacement, candidate,
    { isReserved: reserveFirst }).ok);
  let originalRoofRefusal;
  if (original.repair) {
    const roofRuntime = createPack3RuntimeStage(world);
    const { at } = housePositions({ original: original.original }, candidate.plan);
    const rows = original.roof.map(cell => ({ ...cell, at: at(cell.at) }));
    assert.throws(() => roofRuntime.placeMany(rows), error => {
      originalRoofRefusal = error.message;
      return error instanceof RangeError && originalRoofRefusal === 'Pack 3 physical chunk GPU budget exceeded';
    });
    assert.equal(roofRuntime.size(), 0);
    assert.equal(hash(JSON.stringify(original.original)), original.sourceVersion);
  }
  let replay;
  if (cohortMode) {
    const secondPlot = { plan: candidate.plan, approach: candidate.approaches[0], overlay: buildHearthsDoorSuccessor(original.blueprint) };
    replay = await auditVillageCohortStage({ world, site: site.id, plots: [firstPlot, secondPlot],
      cohort: { site, planBuildingPlacement, plots: [{ contract: primary.contract, candidate: first.candidate },
        { contract: original.contract, candidate }] }, reviewReceipt: await openVillageGi2ReceiptAudit(output) });
  } else if (roadMode) {
    const predecessor = JSON.parse(await readFile(new URL('civ-' + profile + '-city-hillwood-native.json', evidenceRoot)));
    const { record } = JSON.parse(await readFile(output, 'utf8'));
    assert.equal(predecessor.generator, generator);
    assert.deepEqual(connection, predecessor.district.connection);
    const reserveSecond = hearthPlotReservation(candidate);
    let roadRecord;
    replay = await replaySettlementRoad({ sourceRecord: record, expectedSourceSha256: predecessor.district.replay.stage.sha256,
      predecessorExtension: 'city-hillwood',
      site, route: connection, reserved: (x, z) => reserveFirst(x, z) || reserveSecond(x, z), doorCrossing: hearthsDoorCrossing,
      plots: [firstPlot, { plan: candidate.plan, approach: candidate.approaches[0],
        overlay: buildHearthsDoorSuccessor(original.blueprint) }], captureStage: stage => { roadRecord = stage; } });
    if (roadOutput) await writeFile(roadOutput, roadRecord, { flag: 'wx' });
  } else if (compact && output) {
    const predecessorEvidence = JSON.parse(await readFile(new URL('civ-' + profile + '-temperate-city-durable.json', evidenceRoot)));
    assert.equal(predecessorEvidence.generator, generator);
    const record = mountainV8Storage(localStorage).getItem(villagePlacementWitnessKey(seed));
    const houses = [{ blueprint: original.blueprint, contract: original.contract, candidate, reserved: reserveFirst,
      links: [{ route: connection }] }];
    let fixture;
    replay = replayVillageExtension({ sourceFixture: { record },
      expectedSourceSha256: predecessorEvidence.durable.receipt.recordSha256, seed, site, additions: houses,
      planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing, preparePlot: prepareHearthCityPlacement,
      predecessorHouse: firstPlot, extension: 'city-hillwood', measureStage: true, captureStage: stage => { fixture = stage; } });
    await writeFile(output, JSON.stringify(fixture), { flag: 'wx' });
  } else {
    replay = await replayVillageCohort({ world, plots: [firstPlot, { plan: candidate.plan, approach: candidate.approaches[0],
      overlay: buildHearthsDoorSuccessor(original.blueprint) }], connection, doorCrossing: hearthsDoorCrossing });
  }
  district = { second: { id: original.id, version: original.version, ...position(candidate) }, connection,
    ...(original.repair ? { originalVersion: original.sourceVersion, repair: original.repair, originalRoofRefusal } : {}),
    replay };
  break;
}
if (compact) assert.ok(district, 'Expected a connected compact Hearth plot');
const replay = district || durableMode ? undefined : await replayVillagePlot({ world, ...firstPlot, doorCrossing: hearthsDoorCrossing });
const durable = durableMode ? await auditVillageCohortStage({ world, plots: [firstPlot], site: site.id,
  reviewReceipt: await openVillageGi2ReceiptAudit(output), durably: true }) : null;
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, start);
console.log(JSON.stringify({ builderHead, generator, site, first: firstSpec, survey, district,
  ...(replay ? { replay } : {}), ...(durable ? { durable, door: first.candidate.plan.entrances[0].at } : {}), sourceSavePreserved: true, productionAdmitted: false }, null, 2));
