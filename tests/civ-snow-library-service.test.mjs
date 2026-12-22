import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { housePositions } from '../src/civilization/hearth-materializer.mjs';
import { inspectOriginalLibraryCourse } from '../src/civilization/original-library-course.mjs';
import { originalInstitutionPlacement } from '../src/civilization/original-institution.mjs';
import { inspectPlacedDesertLibrary, inspectPlacedSnowLibrary, openPlacedSnowLibrary } from '../src/civilization/original-library-service.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference, villagePlacementReceiptRoute,
  villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { prepareCityRoadPlacement } from '../src/civilization/road-placement.mjs';
import { recoverReviewedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { readSettlementPlotBearing } from '../src/civilization/site-discovery.mjs';
import { openSnowLibraryLibrarian, readSnowLibraryWorkday, snowLibrary } from '../src/civilization/snow-library-librarian.mjs';
import { findVillageConnection } from '../src/civilization/village-connection.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { createM7MobCollisionReader } from '../src/mobs/ecosystem-world-geometry.mjs';
import { MobEngine } from '../src/mobs/engine.mjs';
import { createWorldQuery } from '../src/mobs/world-query.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { walkResidentRoute } from '../tools/civilization/resident-route-traversal.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/', import.meta.url);
const recorded = async name => JSON.parse(await readFile(new URL(name, evidence)));
const stageRecord = async name => gunzipSync(await readFile(new URL('2026-12-14/' + name, evidence))).toString();
const assets = new URL('../assets/civilization/', import.meta.url);
const { catalog } = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async url => new Response(await readFile(new URL('.' + new URL(url).pathname, assets))) });
const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:root-archivist');
const queryOf = world => createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
const locks = { request: (name, options, run) => run({ name, mode: options.mode }) };
Object.defineProperty(navigator, 'locks', { value: locks });

function mount(storage, seed, image) {
  const { world, source } = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(image, 'pack3'), allowCompactPack1: true });
  return world;
}

function memory() {
  const values = new Map();
  return { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
}

/** Commit one placed and paved City pair through the stock owners, then return its ordinary opener. */
async function commitCity(placement, paving) {
  const scope = villagePlacementStageScope(placement), { seed, generator } = scope;
  const { stage } = openVillagePlacementStage(placement, scope), { road } = openVillagePlacementStage(paving, scope).stage;
  const raw = memory(), storage = storageForVillageImage(seed, stage.before, mountainV8Storage(raw));
  const { indexedDB } = nativeJournalDatabases();
  const host = { storage: raw, indexedDB, locks, verifyWriteAuthority: identity => identity.seed === seed && identity.generator === generator };
  const draft = await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner => owner.prepare(placement, { pavingRecord: paving }));
  assert.equal(draft.state, 'prior');
  assert.ok((await recoverReviewedVillagePlacement({ ...host, seed, generator, verifyReview: row => row.record === placement })).ok);
  const roads = road.map(({ at }) => at.join(','));
  return { scope, stage, openWorld: () => mount(storage, seed, stage.staged),
    open: (ports, source) => openOrdinarySettlement({ indexedDB, storage, locks, isCurrent: () => true, canTrade: () => true, ...ports },
      scope, { catalog: source, roads }) };
}

/** Run one librarian day and Journal study through the ordinary receiver, then reopen the same save cold. */
async function runLibraryDay(placement, paving, source) {
  const { scope, stage, openWorld, open: openCity } = await commitCity(placement, paving), { seed } = scope;
  let world, player, status;
  const ports = { getWorld: () => world, readPlayer: () => player, readCitizen: id => status?.id === id ? status : null };
  async function open() {
    world = openWorld();
    const city = await openCity(ports, source);
    assert.deepEqual(city?.citizens.map(({ id }) => id), [scope.site + ':library:librarian']);
    const [citizen] = city.citizens, workday = citizen.createWorkday();
    const engine = new MobEngine(queryOf(world), seed, { resolveSpecies: () => citizen.species });
    const actor = engine.spawn(citizen.species.id, workday.start);
    return { city, citizen, workday, study: await city.libraryLesson.connect(city.libraryLesson.observe, () => true),
      /** Stand in one of the two rooms until the librarian serves it. */
      meet(point) {
        player = { x: point[0], feet: point[1], z: point[2], onGround: true };
        for (let frame = 0; frame < 7200; frame++) {
          engine.advance(1 / 60, mob => workday.command(mob, 1 / 60, () => true), actor);
          status = { id: citizen.id, actor: engine.get(actor), intent: workday.intent,
            registrationRevision: citizen.registrationRevision, placementRevision: citizen.placementRevision };
          const visit = city.observe();
          if (visit) return visit;
        }
        assert.fail('The librarian never reached ' + point + ' from ' + JSON.stringify(status));
      } };
  }

  const day = await open(), [plot] = stage.plots;
  const blueprint = await source.loadBlueprint(plot.canonicalId, { settlement: 'city', version: plot.sourceVersion });
  const inspect = blueprint.biome === 'snow' ? inspectPlacedSnowLibrary : inspectPlacedDesertLibrary;
  const { route } = inspect(world, blueprint, plot);
  day.meet(route[0]);
  assert.equal(await day.study.begin(), true);
  day.meet(route.at(-1));
  assert.equal(await day.study.recordDestination(), true);
  assert.equal(await day.study.complete(), false, 'the reading room cannot close the study');
  day.meet(route[0]);
  assert.equal(await day.study.complete(), true);
  assert.equal(day.citizen.saveWorkday(day.workday.snapshot([...status.actor.position])), true);
  player = { ...player, x: player.x + 1 };
  assert.equal(day.city.observe(), null, 'one block away is not served');
  const saved = JSON.stringify(day.workday.snapshot([...status.actor.position]));
  day.study.dispose();

  const cold = await open();
  assert.equal(cold.workday.restored, true);
  assert.equal(JSON.stringify(cold.workday.snapshot(cold.workday.start)), saved);
  assert.deepEqual([cold.study.status(), cold.citizen.registrationRevision], ['completed', 1]);
  cold.study.dispose();
  return { route, name: day.citizen.species.displayName };
}

/** Pave a real street from the recorded outdoor end of a placed library's public route. */
function paveStreet(placement, start) {
  const scope = villagePlacementStageScope(placement), { stage } = openVillagePlacementStage(placement, scope);
  const storage = storageForVillageImage(scope.seed, stage.staged), world = mount(storage, scope.seed, stage.staged);
  const site = { id: scope.site, biome: 'desert', classification: 'city' };
  const { origin: [x0, , z0], turns } = stage.plots[0], [width, , depth] = catalog.get(stage.plots[0].canonicalId).placement.dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  const reserved = (x, z) => x >= x0 - 1 && x <= x0 + w && z >= z0 - 1 && z <= z0 + d;
  for (const [dx, dz] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) {
    const x = start[0] + dx * 6, z = start[2] + dz * 6, ground = readSettlementPlotBearing(world, x, z, site.biome);
    const link = ground && !ground.water && findVillageConnection(world, site, start, [x, ground.topY + 1, z], reserved);
    if (!link?.forward.ok || !link.reverse.ok) continue;
    const road = prepareCityRoadPlacement({ getWorld: () => world, storage, site, plots: stage.plots, routes: [link.route], reserved,
      retainNaturalApproaches: true, verifyNavigation: true });
    if (road.ok) return road.record;
  }
  assert.fail('No recorded street could be paved at ' + scope.site);
}

test('the signed v45 librarian keeps its recorded course and registration', async () => {
  const proof = await recorded('2026-12-04/v332-snow-library-librarian-native.json');
  const { selection } = await recorded('2026-12-04/v330-signed-snow-institutions-native.json');
  const plots = [...selection, ...await Promise.all(['v330-signed-snow-tavern-native', 'v331-signed-snow-inn-native',
    'v331-signed-snow-library-native'].map(async name => {
    const { id: canonicalId, sourceVersion, origin, turns } = await recorded('2026-12-04/' + name + '.json');
    return { canonicalId, sourceVersion, origin, turns };
  }))];
  const reference = villagePlacementReceiptReference(proof.scope, proof.digest, 'extension', 'snow-signed-library');
  const { source, claim } = villagePlacementReceiptRoute(reference);
  const receipt = { claim, revision: 7, request: { source, evidence: reference }, outcome: JSON.stringify({ reference, placements: plots }) };
  const workday = readSnowLibraryWorkday(receipt);
  assert.deepEqual([workday.course, workday.landmark, workday.citizenId], [proof.course, proof.landmark, proof.citizenId]);
  const librarian = await openSnowLibraryLibrarian({ indexedDB: nativeJournalDatabases().indexedDB, storage: memory(),
    scope: { worldId: 'world:19777', profileId: proof.scope.generator }, placementReceipt: receipt, isCurrent: () => true }, workday);
  assert.deepEqual([librarian.id, librarian.species.displayName, librarian.registrationRevision, librarian.createWorkday().start],
    [proof.citizenId, 'Snow Librarian', 1, proof.course[0]]);
});

test('real library doorways need the recorded offset, at every rotation in the approved stages', async () => {
  const workdays = (await recorded('2026-12-14/original-four-large-desert-libraries-v1224-workdays.json')).results;
  for (const row of workdays) {
    const record = await stageRecord('original-desert-large-library-' + row.canonicalId.slice(-2) + '-v1224-stage.json.gz');
    const scope = villagePlacementStageScope(record), { stage } = openVillagePlacementStage(record, scope), [plot] = stage.plots;
    const world = mount(storageForVillageImage(scope.seed, stage.staged), scope.seed, stage.staged), query = queryOf(world);
    const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement: 'city', version: plot.sourceVersion });
    assert.deepEqual(inspectPlacedDesertLibrary(world, blueprint, plot).route, row.route, 'the approved librarian is unchanged');
    assert.equal(inspectPlacedSnowLibrary(world, blueprint, plot), null, 'only the exact Snow original is received');

    // Walk from the catalogue out through a real inner door and back, then on to the reading room.
    const { overlay } = originalInstitutionPlacement(blueprint, plot.sourceVersion);
    const { playerAt } = housePositions(overlay, { ...plot, entrances: [{ facing: ['north', 'east', 'south', 'west'][plot.turns] }] });
    const { portalAt: door, axis: [dx, dz], openOffset } = overlay.doors.find(({ from }) => from === 'inside');
    const cells = new Set(blueprint.navigation.filter(({ mode }) => mode === 'walk').map(({ at }) => at.join(',')));
    const center = ([x, y, z]) => [x + .5, y, z + .5], access = kind => blueprint.spaces.find(space => space.kind === kind).access;
    function path(from, to) {
      const prior = new Map([[from.join(','), null]]), queue = [from];
      for (const [x, y, z] of queue) for (const [u, v] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const next = [x + u, y, z + v], id = next.join(',');
        if (prior.has(id) || !cells.has(id) || !query.grounded(playerAt(center(next)), species.body)) continue;
        prior.set(id, [x, y, z]);
        queue.push(next);
      }
      const route = [];
      for (let cell = prior.has(to.join(',')) ? to : null; cell; cell = prior.get(cell.join(','))) route.unshift(cell);
      return route;
    }
    const beside = step => [door[0] + dx * step, door[1], door[2] + dz * step];
    const step = [-1, 1].find(side => path(access('catalogue'), beside(side)).length);
    const course = offset => {
      const portal = [door[0] + .5 + Math.abs(dz) * offset, door[1], door[2] + .5 + Math.abs(dx) * offset];
      return [...path(access('catalogue'), beside(step)).map(center), portal, center(beside(-step)), portal,
        ...path(beside(step), access('reading-room')).map(center)];
    };
    assert.equal(inspectOriginalLibraryCourse(world, blueprint, plot, course(0)), null, 'the open leaf blocks the door centre');
    const { route } = inspectOriginalLibraryCourse(world, blueprint, plot, course(openOffset));
    for (const walk of [route, route.toReversed()]) assert.equal(walkResidentRoute(query, walk, world.seed, species).ok, true);
  }
});

test('an ordinary City opens its library, records the study and reopens cold at two independent sites', async () => {
  const streets = [await recorded('2026-12-14/original-large-desert-library-01-v1224-public-access-native.json')].flat();
  for (const [index, name] of ['', '-independent'].entries()) {
    const placement = await stageRecord('original-desert-large-library-01-v1224' + name + '-stage.json.gz');
    assert.equal(createHash('sha256').update(placement).digest('hex'), streets[index].stageSha256);
    const day = await runLibraryDay(placement, paveStreet(placement, streets[index].route[0].map(Math.floor)), catalog);
    assert.equal(day.name, 'Librarian');
  }
});

test('the Snow library stays closed without its exact source and City approval', async () => {
  const plot = { canonicalId: snowLibrary.canonicalId, sourceVersion: snowLibrary.sourceVersion, origin: [0, 9, 0], turns: 0 };
  const ports = { isCurrent: () => true, getWorld: () => assert.fail('an unapproved library reads no world') };
  if (catalog.get(plot.canonicalId).sourceVersion !== plot.sourceVersion)
    assert.equal(await openPlacedSnowLibrary(ports, {}, [plot], catalog), null, 'unapproved');
  assert.equal(await openPlacedSnowLibrary(ports, {}, [{ ...plot, sourceVersion: '0'.repeat(64) }], catalog), null, 'another version');
  assert.equal(await openPlacedSnowLibrary(ports, {}, [plot], null), null, 'no catalog');
});

// The exact original from the public Builder, placed and paved at the one lot recorded for the signed v45 library.
// This lot is historical proof. Set SNOW_LIBRARY_PLACEMENT and SNOW_LIBRARY_PAVING to run an ordinary site instead.
const { SNOW_LIBRARY_PLACEMENT, SNOW_LIBRARY_PAVING } = process.env;
const lot = new URL('2026-12-22/original-snow-library-recorded-lot/', evidence);
const packed = async name => gunzipSync(await readFile(new URL(name + '.json.gz', lot)));

async function snowOriginal() {
  const { canonicalId, sourceVersion } = snowLibrary, bytes = await packed(sourceVersion);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sourceVersion);
  const blueprint = JSON.parse(bytes);
  const [placement, paving] = await Promise.all(SNOW_LIBRARY_PLACEMENT && SNOW_LIBRARY_PAVING ?
    [readFile(SNOW_LIBRARY_PLACEMENT, 'utf8'), readFile(SNOW_LIBRARY_PAVING, 'utf8')] : [packed('placement'), packed('paving')].map(async file => (await file).toString()));
  // This reader receives the exact source without approving it. Production still needs the typed City approval.
  const { turns } = openVillagePlacementStage(placement, villagePlacementStageScope(placement)).stage.plots[0];
  const candidate = { get: id => id === canonicalId ? { canonicalId, sourceVersion, category: 'library', name: null,
    settlements: ['city'], placement: { orientations: [turns] } } : null,
    loadBlueprint: async (id, { settlement, version }) => id === canonicalId && settlement === 'city' && version === sourceVersion ? blueprint : null };
  return { blueprint, placement, paving, candidate };
}

test('the exact Snow original is received only as it was authored', async () => {
  const { blueprint, placement } = await snowOriginal(), scope = villagePlacementStageScope(placement);
  const { stage } = openVillagePlacementStage(placement, scope), [plot] = stage.plots;
  const fresh = () => mount(storageForVillageImage(scope.seed, stage.staged), scope.seed, stage.staged);
  const world = fresh(), received = inspectPlacedSnowLibrary(world, blueprint, plot);
  assert.ok(received);
  for (const route of [received.route, received.route.toReversed()])
    assert.equal(walkResidentRoute(queryOf(world), route, world.seed, species).ok, true);
  assert.equal(inspectOriginalLibraryCourse(world, blueprint, plot), null, 'the cell-centred walk cannot leave the catalogue room');
  if (!SNOW_LIBRARY_PLACEMENT) {
    const [walk, building] = await Promise.all(['v332-snow-library-librarian-native', 'v331-signed-snow-library-native']
      .map(name => recorded('2026-12-04/' + name + '.json')));
    const order = rows => rows.map(({ at, id }) => [id, ...at].join(',')).sort();
    assert.deepEqual(received.route, walk.course);
    assert.deepEqual(order(received.fixtures), order(building.materials.fixtures));
  }

  const { playerAt } = housePositions(originalInstitutionPlacement(blueprint, plot.sourceVersion).overlay,
    { ...plot, entrances: [{ facing: ['north', 'east', 'south', 'west'][plot.turns] }] });
  const cell = ([x, y, z]) => playerAt([x + .5, y, z + .5]).map(Math.floor);
  const close = (changed, door, up) => { const at = cell([door[0], door[1] + up, door[2]]);
    return changed.updatePack2State(...at, { ...changed.getPack2State(...at), open: false }); };
  for (const [change, edit] of [
    ['a blocked aisle', changed => changed.set(...cell([8, 2, 7]), BLOCK.STONE)],
    ['another catalogue floor', changed => changed.set(...cell([6, 1, 15]), BLOCK.STONE)],
    ['a missing reading room floor', changed => changed.set(...cell([16, 1, 6]), BLOCK.AIR)],
    ...[[7, 2, 11], [10, 2, 7]].flatMap(door => [0, 1].map(up => ['a closed leaf at ' + door + ' +' + up, changed => close(changed, door, up)])),
  ]) {
    const changed = fresh();
    assert.equal(edit(changed), true, change);
    assert.equal(inspectPlacedSnowLibrary(changed, blueprint, plot), null, change);
  }
  for (const other of [{ sourceVersion: '0'.repeat(64) }, { turns: (plot.turns + 1) % 4 }, { origin: [plot.origin[0] + 1, ...plot.origin.slice(1)] }])
    assert.equal(inspectPlacedSnowLibrary(world, blueprint, { ...plot, ...other }), null);
});

test('an ordinary Snow City opens the exact library, records the study and reopens cold', async () => {
  const { placement, paving, candidate } = await snowOriginal();
  const day = await runLibraryDay(placement, paving, candidate);
  assert.deepEqual([day.name, day.route.length], ['Snow Librarian', snowLibrary.course.length]);
  if (catalog.get(snowLibrary.canonicalId).sourceVersion !== snowLibrary.sourceVersion) {
    const { openWorld, open } = await commitCity(placement, paving), world = openWorld();
    assert.equal(await open({ getWorld: () => world }, catalog), null, 'the production catalog has not approved it');
  }
});
