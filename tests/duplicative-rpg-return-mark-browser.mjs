import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {frontierSurveyQuests, needlewatchMysteryQuests} from '../src/veilreach-expansion/frontier-quests.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-12/', import.meta.url);
const readWitness = async name => JSON.parse(await readFile(new URL(name, evidence), 'utf8'));
const [prior, crew, wedge, slate] = await Promise.all([
  'v676-needlewatch-return-mark-stock.json', 'v676-botanical-crew-rush-witnesses.json',
  'v664-bound-wedge-quartz-native-course.json', 'v668-native-slate-plate-ingredients.json',
].map(readWitness));
const {seed, generator} = prior;
assert.equal(prior.pass && prior.offline && prior.returnMark.exactCold, true);
for (const record of [crew, wedge, slate]) assert.deepEqual([record.seed, record.generator], [seed, generator]);
const chapters = [prior.firstAscent, prior.underCrown, prior.returnRoute, prior.crewCordage, prior.returnMark];
const expected = chapters.map(({receipts}) => receipts.map(row => Array.isArray(row) ? row[0] : row.claim));
assert.deepEqual(expected.map(claims => claims.length), [4, 4, 4, 6, 4]);
const fixture = {seed, generator, expected, questIds: [...frontierSurveyQuests, needlewatchMysteryQuests[0]].map(row => row.id),
  ascent: prior.firstAscent, hollow: prior.underCrown, sighting: prior.returnMark.sighting,
  relay: JSON.parse(prior.returnMark.receipts[1].outcome).point,
  crew: crew.plants.map(row => ({...row, stance: row.pose})),
  starter: [wedge.twig, ...wedge.shards, slate.knapping, wedge.fiber, crew.wedgeFiber], slates: slate.markSlates,
  craft: JSON.parse(prior.returnMark.sourceReceipt.outcome)};
const {VEILREACH_ORIGIN: origin, DUPLICATIVE_RETURN_MARK_RELEASE: release,
  DUPLICATIVE_RETURN_MARK_MANIFEST: manifestHash, DUPLICATIVE_RETURN_MARK_REPORT: output,
  DUPLICATIVE_RETURN_MARK_PROFILE: profile, CHROMIUM_EXECUTABLE_PATH: executablePath} = process.env;
if (process.argv.includes('--native-rehearsal')) {
  const {nativeJournalDatabases} = await import('./helpers/duplicative-rpg-native-journal-db.mjs');
  const storage = new Map();
  globalThis.indexedDB = nativeJournalDatabases().indexedDB;
  globalThis.IDBKeyRange = {bound: (lower, upper) => ({lower, upper})};
  Object.defineProperty(globalThis, 'navigator', {value: {onLine: false, serviceWorker: {controller: true}}});
  globalThis.localStorage = {
    get length() {return storage.size;}, key: index => [...storage.keys()][index] ?? null,
    getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  globalThis.requestAnimationFrame = callback => setImmediate(callback);
  globalThis.window = {recordReturnMarkProgress: async (stage, details) => console.log(stage, details ?? '')};
  const moduleRoot = new URL('../', import.meta.url).href.slice(0, -1);
  const previous = await runOwnerJourney({...fixture, moduleRoot});
  const recovered = await runOwnerJourney({...fixture, moduleRoot, previous});
  console.log(JSON.stringify({nativeModel: true, seed, generator, receivedRows: previous.recording.length, recovered}, null, 2));
} else {
  assert.match(origin ?? '', /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/);
  assert.ok(release);
  assert.match(manifestHash ?? '', /^[a-f0-9]{64}$/);
  const response = await fetch(new URL('nonblock-stage-assets.json', origin), {signal: AbortSignal.timeout(15000)});
  assert.ok(response.ok);
  const manifest = Buffer.from(await response.arrayBuffer());
  assert.equal(createHash('sha256').update(manifest).digest('hex'), manifestHash);
  if (process.argv.includes('--preflight')) {
    console.log(JSON.stringify({release, manifestHash, seed, generator, expected}, null, 2));
  } else {
    assert.ok(output && profile);
    const {chromium} = createRequire(import.meta.url)('playwright');
    const context = await chromium.launchPersistentContext(profile, {executablePath, viewport: {width: 844, height: 390}});
    const report = {release, manifestHash, seed, generator, scope: 'installed Adventure and Artifice owners with staged grounded approaches',
      stage: 'install original offline package', stages: [], pass: false};
    const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
    try {
      const bootstrap = context.pages()[0] ?? await context.newPage();
      const protocol = await context.newCDPSession(bootstrap);
      report.browser = await protocol.send('Browser.getVersion');
      await protocol.detach();
      const entry = origin + '?alpha-preview';
      await bootstrap.goto(entry, {waitUntil: 'domcontentloaded', timeout: 180000});
      assert.equal(await bootstrap.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
      assert.equal(await bootstrap.evaluate(async () => {
        const {ensureM5OfflineCache} = await import('/src/manual-biomes/m5-offline-registration.mjs');
        return (await ensureM5OfflineCache()).supported;
      }), true);
      await bootstrap.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, {timeout: 180000});
      const probeUrl = new URL('duplicative-return-mark-owner-probe.html', origin).href;
      await context.route(probeUrl, route => route.fulfill({status: 200, contentType: 'text/html',
        body: '<!doctype html><title>Duplicative Return Mark owner qualification</title>'}));
      const active = await context.newPage();
      const cold = await context.newPage();
      for (const page of [active, cold]) {
        await page.exposeBinding('recordReturnMarkProgress', async (_source, stage, details) => {
          report.stage = stage;
          report.stages.push({stage, details});
          await save();
        });
        await page.goto(probeUrl, {waitUntil: 'domcontentloaded'});
        assert.equal(await page.title(), 'Duplicative Return Mark owner qualification');
        await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      }
      await context.setOffline(true);
      assert.ok((await bootstrap.reload({waitUntil: 'domcontentloaded', timeout: 180000})).fromServiceWorker());
      report.worker = await bootstrap.evaluate(() => navigator.serviceWorker.controller?.scriptURL);
      await bootstrap.close();
      // The staged owner probe has no game renderer. A second fresh document
      // lets real IndexedDB reopen while both documents stay offline.
      await active.bringToFront();
      report.recorded = await active.evaluate(runOwnerJourney, fixture);
      await active.close();
      await cold.bringToFront();
      report.recovered = await cold.evaluate(runOwnerJourney, {...fixture, previous: report.recorded});
      report.pass = true;
    } catch (error) {
      report.failure = error.message;
      throw error;
    } finally {
      try { await save(); }
      finally { await context.close(); }
    }
  }
}

async function runOwnerJourney({seed, generator, expected, questIds, ascent, hollow, sighting, relay, crew, starter, slates, craft, previous, moduleRoot = ''}) {
  const check = (value, label) => { if (!value) throw Error(label); };
  const equal = (value, expected, label) => check(JSON.stringify(value) === JSON.stringify(expected), label + ': ' + JSON.stringify(value));
  const progress = (stage, details) => window.recordReturnMarkProgress(stage, details);
  const [{FourRegionWorld, fourRegionProfile}, {Pack2LiveWorld}, {openStockDuplicativeWorld}, {duplicativeLifePorts},
    survey, {openCrewCordageQuest}, {openGleamstepHarvest, observeFrontierHarvest}, {collides}, {worldSlotKey},
    {gleamstepVent, readFrontierLift}, {createMobSourceRevision}, {GAMEPLAY_DB, GAMEPLAY_STORE},
    {openCheckpointStore}, {LifetimeRecording}, {frontierNativeMaterial}] = await Promise.all([
    '/src/manual-biomes/profile-world.mjs', '/src/pack2-world.mjs', '/src/duplicative-rpg/stock-world.mjs',
    '/src/duplicative-rpg/stock-world-slots.mjs', '/src/age-of-integration/windcut-survey-adventure.mjs',
    '/src/veilreach-expansion/gleamstep-crew-cordage-quest.mjs', '/src/veilreach-expansion/gleamstep-harvest.mjs',
    '/src/voxel.mjs', '/src/seeds.mjs', '/src/veilreach-expansion/windcut-lift.mjs', '/src/mobs/source-edit-epoch.mjs',
    '/src/age-of-integration/gameplay-transactions.mjs', '/src/duplicative-rpg/checkpoint-store.mjs', '/src/duplicative-rpg/recording.mjs',
    '/src/veilreach-expansion/frontier-material-sources.mjs',
  ].map(path => import(moduleRoot + path)));
  check(!navigator.onLine && navigator.serviceWorker.controller, 'Expected the installed offline worker');
  const oldKey = worldSlotKey(179), historical = JSON.stringify({schema: 1, seed: 179, edits: [[42, 64, -42, 3]]});
  if (!previous) {
    check(localStorage.getItem(oldKey) === null, 'Expected a fresh isolated browser profile');
    localStorage.setItem(oldKey, historical);
  }
  const assertHistorical = () => equal(localStorage.getItem(oldKey), historical, 'Historical schema-1 bytes changed');
  assertHistorical();
  const profile = fourRegionProfile(seed, generator);
  const open = create => openStockDuplicativeWorld({indexedDB, seed, create,
    openNative: () => new Pack2LiveWorld(new FourRegionWorld(seed, profile))});
  const scopes = ['adventure:windcut-first-ascent', 'adventure:windcut-under-crown', 'adventure:gleamstep-return-route',
    'adventure:gleamstep-crew-cordage', 'adventure:needlewatch-return-mark', 'frontier-survival-v1'];
  const readBytes = async (scope, id = 1) => {
    const request = duplicativeLifePorts(localStorage, indexedDB, seed, id).indexedDB.open(GAMEPLAY_DB);
    const db = await new Promise((resolve, reject) => {
      request.onupgradeneeded = () => request.transaction.abort();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    try {
      const tx = db.transaction(GAMEPLAY_STORE, 'readonly');
      const row = tx.objectStore(GAMEPLAY_STORE).get(JSON.stringify(['world:' + seed, generator, scope]));
      return await new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve(row.result);
        tx.onabort = () => reject(tx.error);
      });
    } finally {db.close();}
  };
  const readRecording = async sealed => {
    const store = await openCheckpointStore(indexedDB, 'mythwrought-duplicative-rpg-checkpoints-v1', {existingOnly: true});
    try {
      const checkpoint = await store.load(String(seed));
      const cursor = new LifetimeRecording(sealed ? checkpoint.recordings[0] : checkpoint.state.active, sealed).cursor();
      const result = [];
      for (let row; (row = cursor.read());) {
        if (questIds.includes(row.receipt?.outcome?.questId) || row.receipt?.provenance?.ledger === 'gi2:frontier-gathering') result.push(row);
      }
      return result;
    } finally {store.close();}
  };
  let slot, gathering, chapters = [], aim = null;
  const plates = craft.outputs[0].itemId;
  const actor = id => slot.session.actorState(id);
  const account = id => {
    const value = actor(id);
    return {quests: questIds.map(quest => value?.quests?.get(quest) ?? null), plates: value?.inventory.get(plates) ?? null};
  };
  function close() {
    for (const owner of chapters.reverse()) owner?.dispose();
    chapters = [];
    gathering?.dispose();
    gathering = null;
    slot?.close();
  }
  async function openOwners() {
    const {world} = slot;
    const {indexedDB: lifeDb} = duplicativeLifePorts(localStorage, indexedDB, seed, slot.session.player.id);
    const resident = (x, _y, z) => slot.session.view().hasColumn(x, z);
    const readPlayer = () => {
      const {x, y: feet, z} = slot.session.player.pose;
      return {x, feet, z, onGround: !collides(world, x, feet, z) && collides(world, x, feet - .025, z)};
    };
    const readSight = () => {
      const {x, feet, z} = readPlayer(), eye = [x, feet + 1.55, z];
      const vector = aim?.map((value, axis) => value - eye[axis]) ?? [0, 0, 1];
      return {eye, direction: vector.map(value => value / Math.hypot(...vector))};
    };
    const ports = {indexedDB: lifeDb, world, isCurrent: () => slot.world === world,
      readPlayer, readSight, resident, temporalCapture: slot};
    const readRevision = createMobSourceRevision(world);
    const readEquipped = () => actor(slot.session.player.id)?.equipment.get('frontier-tool')?.itemId ?? null;
    const readTarget = () => observeFrontierHarvest({world, player: readPlayer(), ...readSight(),
      residentAt: resident, creative: false, revision: readRevision(), tool: readEquipped()});
    gathering = await openGleamstepHarvest({...ports, readTarget, readEquipped, readRevision,
      readTime: () => Math.floor(slot.session.worldTime / 1000), projectHarvest: edits => edits.every(edit =>
        world.get(...edit.slice(0, 3)) === edit[3] || world.set(...edit)),
      readCraftPose: () => {
        const {x, feet, z, onGround} = readPlayer();
        return onGround && slot.health > 0 ? [x, feet, z] : null;
      }});
    return {ports, readTarget};
  }
  const pose = ({x, feet: y, z, yaw = 0}) => ({x, y, z, yaw, pitch: 0});
  function arrive(next) {
    const y = Math.abs(next.y - Math.round(next.y)) < .005 ? Math.round(next.y) + .001 : next.y;
    slot.session.arrive(slot.session.clock + 10000, 'overworld', {...next, y});
    check(!collides(slot.world, next.x, y, next.z) && collides(slot.world, next.x, y - .025, next.z),
      'Original staged pose is not grounded: ' + JSON.stringify(next));
  }
  async function mountChapters(ports) {
    const completed = index => () => chapters[index]?.status() === 'completed';
    const push = async opening => { const owner = await opening; chapters.push(owner); return owner; };
    return {first: () => push(survey.openFirstAscent(ports)),
      hollow: () => push(survey.openUnderCrown(ports, completed(0))),
      route: () => push(survey.openReturnRoute(ports, completed(1))),
      crew: () => push(completed(2)() ? openCrewCordageQuest({...ports, readHarvest: gathering.adventureEvidence}) : null),
      mark: () => push(survey.openMissingReturnMark(ports, completed(3), gathering.adventureEvidence))};
  }
  async function verifyBytes(saved) {
    equal(await Promise.all(scopes.map(scope => readBytes(scope))), saved.ledgers, 'Stored GI2 bytes changed after a cold open');
    equal(account(1), saved.account, 'Prior-life outcome changed after recovery');
    equal(slot.session.original, saved.original, 'Pinned original changed after recovery');
    assertHistorical();
  }
  try {
    if (previous) {
      await progress('cold open the ended lifetime from IndexedDB');
      slot = await open(false);
      equal(slot.session.player.id, 2, 'Wrong cold lifetime');
      await verifyBytes(previous);
      equal(account(2), {quests: questIds.map(() => null), plates: null}, 'Quest or output appeared in new-life recovery');
      equal(await readRecording(true), previous.recording, 'Sealed recording changed');
      return {revision: slot.revision, current: account(2), historical: account(1), exactBytes: true};
    }
    const exactPrior = {quests: questIds.map(() => null), plates: null};
    slot = await open(true);
    const {ports, readTarget} = await openOwners();
    const mount = await mountChapters(ports);
    check(!await survey.openMissingReturnMark(ports, () => false, gathering.adventureEvidence), 'Opened the mark before prerequisite');
    const finish = async (owner, label) => {
      check(await owner.complete() && owner.status() === 'completed', label + ' did not complete');
      const journal = owner.readJournal('completed');
      check(journal.ok && journal.rows.some(row => row.title === label && row.status === 'completed'), label + ' journal differs');
    };
    await progress('earn The First Ascent and Under the Crown with original grounded stances');
    const first = await mount.first();
    check(await first.accept() && !await first.advance(), 'First Ascent admission changed');
    arrive(pose(ascent.launch));
    check(await first.advance(), 'Original Windcut launch did not qualify');
    arrive(pose(ascent.sill));
    check(await first.advance(), 'Original Windcut gate did not qualify');
    await finish(first, 'The First Ascent');
    const lanterncap = await mount.hollow();
    check(await lanterncap.accept() && !await lanterncap.inspect(), 'Under the Crown admission changed');
    arrive(pose(hollow.chamber));
    check(await lanterncap.advance(), 'Original Hollow chamber did not qualify');
    arrive(pose(hollow.stance));
    const plant = slot.world.base.celestialFrontierLanterncaps.find(row => String(row.cell) === String(hollow.cell));
    const box = plant.plant.boxes[1];
    aim = plant.cell.map((coord, axis) => coord + (box[axis] + box[axis + 3]) / 2);
    check(await lanterncap.inspect(), 'Original Hollow Lanterncap did not qualify');
    await finish(lanterncap, 'Under the Crown');

    await progress('earn both original Gleamstep crossings with stock temporal movement');
    const route = await mount.route();
    check(await route.accept() && !await route.advance(), 'Return Route accepted an unobserved crossing');
    const ravine = slot.world.base.celestialFrontierRavine;
    const vents = [-1, 1].map((side, index) => ({...gleamstepVent(ravine, side), lower: ravine.launches[index]}));
    const options = {readWind: player => readFrontierLift(slot.world, player), sampleMovement: route.sampleMovement};
    const step = input => check(slot.step(input, options), 'Stock motion failed to reach its next tick');
    function until(test, limit, input, label) {
      for (let count = 0; count < limit; count++) {
        if (test(slot.session.player.pose)) return;
        step(input);
      }
      throw Error(label + ': ' + JSON.stringify(slot.session.player.pose));
    }
    arrive({x: vents[0].x, y: vents[0].lower, z: vents[0].z, yaw: 0, pitch: 0});
    const landings = [];
    for (const [index, from] of vents.entries()) {
      const to = vents[1 - index], yaw = index ? Math.PI : 0;
      until(() => slot.movementState().onGround, 40, {yaw}, 'Did not settle at original launch');
      step({jump: true, yaw});
      until(point => Math.abs(point.y - from.upper) < .01, 2400, {yaw}, 'Did not ascend original vent');
      until(point => Math.hypot(point.x - to.x, point.z - to.z) < .25, 2500, {forward: 1, yaw}, 'Did not cross original ravine');
      step({jump: true, yaw});
      until(point => slot.movementState().onGround && Math.abs(point.y - to.lower) < .025,
        2400, {yaw}, 'Did not descend into original landing');
      check(await route.advance(), 'Canonical route did not witness original crossing ' + (index + 1));
      landings.push(slot.session.player.pose);
    }
    await finish(route, 'The Return Route');

    const materialVisits = [];
    function visitRayColumn(x, feet, z) {
      const base = slot.world.base;
      for (const [dx, dz] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        for (const change of [0, 1, -1, 2, -2, 3, -3]) {
          const point = {x: x + dx + .5, y: Math.round(feet) + change + .001, z: z + dz + .5, yaw: 0, pitch: 0};
          if (collides(base, point.x, point.y, point.z) || !collides(base, point.x, point.y - .025, point.z)) continue;
          arrive(point);
          materialVisits.push(point);
          return;
        }
      }
      throw Error('No native grounded approach to original sight column ' + [x, feet, z]);
    }
    async function gather(witness) {
      const [x, y, z] = witness.stance ?? [witness.body.x, witness.body.feet, witness.body.z];
      const stance = {x, y, z, yaw: 0, pitch: 0};
      arrive(stance);
      // Ordinary RPG has full terrain reads. Duplicative only sees visited columns,
      // so stage grounded visits along the authenticated material sightline first.
      const view = slot.session.view(), [aimX, , aimZ] = witness.aim;
      for (let percent = 1; percent <= 20; percent++) {
        const cx = Math.floor(x + (aimX - x) * percent / 20), cz = Math.floor(z + (aimZ - z) * percent / 20);
        if (!view.hasColumn(cx, cz)) visitRayColumn(cx, y, cz);
        check(view.hasColumn(cx, cz), 'Original sight column did not become resident');
      }
      for (const [cx, , cz] of frontierNativeMaterial(slot.world, witness.cell)?.witness ?? []) {
        if (!view.hasColumn(cx, cz)) visitRayColumn(cx, y, cz);
        check(view.hasColumn(cx, cz), 'Original material support did not become resident');
      }
      arrive(stance);
      aim = witness.aim;
      equal(readTarget()?.cell, witness.cell, 'Original material is outside the resident grounded ray ' + witness.cell);
      const start = Math.floor(performance.now());
      check(gathering.start(start), 'Original material activity refused to begin');
      const deadline = start + 32000;
      while (performance.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, 80));
        const outcome = await gathering.advance(Math.floor(performance.now()));
        if (!outcome) continue;
        check(outcome.ok, 'Original material gathering failed: ' + JSON.stringify({cell: witness.cell,
          elapsedMs: Math.floor(performance.now()) - start, outcome}));
        equal(slot.world.get(...witness.cell), 0, 'Gathered original cell did not project');
        return;
      }
      throw Error('Original material gathering never completed');
    }
    await progress('earn Crew Cordage through the three original rushes and a live handcraft', landings);
    const cordage = await mount.crew();
    check(await cordage.accept() && !await cordage.advance(), 'Crew accepted without original fiber');
    for (const plant of crew) {
      await gather(plant);
      check(await cordage.advance(), 'Crew did not witness an original rush');
    }
    check(!await cordage.complete() && await gathering.craft('artifice:recipe:cordage') && await cordage.advance(), 'Live Cordage proof failed');
    await finish(cordage, 'A Line for the Next Crew');
    await progress('record the original Relay and handcraft Survey Marker Plates in the same life');
    const mark = await mount.mark();
    check(await mark.accept() && !await mark.advance(), 'Return Mark admitted a remote sighting');
    arrive(pose(sighting));
    equal(slot.world.base.celestialFrontierNeedlewatchRelay.sightingLine, relay, 'Original Relay coordinates changed');
    check(await mark.advance() && !await mark.advance() && !await mark.complete(), 'Return Mark did not require post-sighting craft');
    for (const witness of starter) await gather(witness);
    check(await gathering.craft('artifice:recipe:bound-wedge'), 'Bound Wedge craft failed');
    await slot.recordFrontierTool('artifice:tool:bound-wedge');
    check(await gathering.craft('artifice:recipe:flint-flake'), 'Flint Flake craft failed');
    for (const witness of slates) await gather(witness);
    check(await gathering.craft(craft.recipeId) && await mark.advance(), 'The live Survey Marker Plates craft did not advance the quest');
    await finish(mark, 'The Missing Return Mark');
    const ledgers = await Promise.all(scopes.map(scope => readBytes(scope)));
    const receipts = ledgers.map(bytes => JSON.parse(bytes).receipts);
    for (const [index, claims] of expected.entries()) {
      equal(receipts[index].map(row => row.claim.startsWith('craft:') ? 'craft' : row.claim),
        claims.map(claim => claim.startsWith('craft:') ? 'craft' : claim), 'Original chapter claims changed');
    }
    const actual = receipts.at(-1).find(row => row.request.source === craft.recipeId);
    equal(JSON.parse(actual.outcome), {...craft, inventoryRevision: actual.revision}, 'Original slate recipe inputs or output changed');
    const sight = JSON.parse(receipts[4][1].outcome);
    equal(sight.point, relay, 'Original sighting receipt point changed');
    check(actual.revision > sight.before, 'Recipe preceded the actual Relay sighting');
    equal(JSON.parse(receipts[4][2].outcome), {id: craft.recipeId, claim: actual.claim, revision: actual.revision}, 'Quest did not bind the actual Artifice commit');
    const saved = {ledgers, account: account(1), original: slot.session.original, recording: await readRecording(false)};
    equal(saved.recording.filter(row => row.receipt.operation === 'quest-progress').length, 22, 'Incomplete recorded Adventure outcomes');
    check(saved.account.quests.every(quest => quest?.status === 'completed'), 'Missing completed first-life quest');
    equal(saved.account.plates, {count: 1}, 'Original plate item missing from actual inventory');
    const at = slot.session.clock;
    await progress('reopen active owner bytes and then seal and replay the prior life', {clock: at});
    close();
    slot = await open(false);
    await verifyBytes(saved);
    const reopened = await openOwners();
    const reopen = await mountChapters(reopened.ports);
    for (const key of ['first', 'hollow', 'route', 'crew', 'mark']) {
      check((await reopen[key]()).status() === 'completed', 'Cold owner did not reopen the exact quest: ' + key);
    }
    slot.session.advanceTo(at + 20000);
    await slot.endLife('fall');
    equal(slot.session.player.id, 2, 'Next life failed to open');
    equal(account(2), exactPrior, 'Next life inherited a quest or plate');
    while (!slot.session.advanceTo(at, {eventBudget: 1024}).reached) {}
    equal(account(1), saved.account, 'Prior-life replay changed a complete quest or plate');
    equal(account(2), exactPrior, 'Prior-life replay credited the current player');
    const revision = await slot.save();
    equal(await readRecording(true), saved.recording, 'Canonical sealed receipt bytes changed');
    await verifyBytes(saved);
    return {...saved, revision, materialVisits};
  } finally {close();}
}
