import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_CREW_RECEIPTS_REPORT: output } = process.env;
assert.match(origin ?? '', /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/);
assert.ok(output);
const { seed, plants } = JSON.parse(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-12/v568-crew-cordage-native.json', import.meta.url)));
const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage();
  await page.route(origin + '?crew-receipt-probe', route => route.fulfill({ body: '<title>Crew receipt qualification</title>',
    contentType: 'text/html' }));
  await page.goto(origin + '?crew-receipt-probe');
  const observed = await page.evaluate(async ({ seed, plants }) => {
    const require = (ok, message) => { if (!ok) throw Error(message); };
    const { FourRegionWorld, fourRegionProfile } = await import('/src/manual-biomes/profile-world.mjs');
    const { WORLD_ASCENSION_WINDCUT_LANTERNCAP_GENERATOR: generator } = await import('/src/environment-ground.mjs');
    const { Pack2LiveWorld } = await import('/src/pack2-world.mjs');
    const { collides } = await import('/src/voxel.mjs');
    const { openStockDuplicativeWorld } = await import('/src/duplicative-rpg/stock-world.mjs');
    const { duplicativeLifePorts } = await import('/src/duplicative-rpg/stock-world-slots.mjs');
    const { openGleamstepHarvest, observeFrontierHarvest } = await import('/src/veilreach-expansion/gleamstep-harvest.mjs');
    const { crewCordageQuest, openCrewCordageQuest } = await import('/src/veilreach-expansion/gleamstep-crew-cordage-quest.mjs');
    const profile = fourRegionProfile(seed, generator);
    const openNative = () => new Pack2LiveWorld(new FourRegionWorld(seed, profile));
    const open = create => openStockDuplicativeWorld({ indexedDB, seed, openNative, create });
    const ledger = 'gi2:adventure:gleamstep-crew-cordage';
    const cordage = 'artifice:material:cordage', fiber = 'artifice:material:plant-fiber';
    let slot = await open(true), gathering, crew, pose, aim;
    const actor = lifetime => slot.session.actorState(lifetime);
    const state = lifetime => actor(lifetime)?.quests?.get(crewCordageQuest.id) ?? null;
    const step = () => require(slot.step({}), 'Stock driver did not reach its next tick');
    const closeOwners = () => { gathering.dispose(); crew.dispose(); };
    async function openOwners() {
      const { world } = slot;
      const ports = duplicativeLifePorts(localStorage, indexedDB, seed, slot.session.player.id);
      const terrain = slot.session.view();
      const current = () => slot.world === world;
      const readCraftPose = () => pose && !collides(world, ...pose) && collides(world, pose[0], pose[1] - .025, pose[2]) ? pose : null;
      const readTarget = () => {
        const grounded = readCraftPose();
        if (!grounded || !aim) return null;
        const [x, feet, z] = grounded, eye = [x, feet + 1.5, z];
        const ray = aim.map((value, axis) => value - eye[axis]);
        const length = Math.hypot(...ray);
        return observeFrontierHarvest({ world, player: { x, feet, z, onGround: true }, eye,
          direction: ray.map(value => value / length), residentAt: (atX, _y, atZ) => terrain.hasColumn(atX, atZ),
          creative: false, revision: 0 });
      };
      const ownerPorts = { ...ports, world, isCurrent: current, temporalCapture: slot };
      gathering = await openGleamstepHarvest({ ...ownerPorts, readTarget, readCraftPose, readRevision: () => 0,
        readTime: () => slot.session.clock, projectHarvest: changes => changes.every(at => world.set(...at)) });
      crew = await openCrewCordageQuest({ ...ownerPorts, readHarvest: gathering.adventureEvidence });
      return readTarget;
    }
    const readTarget = await openOwners();
    step();
    require(await crew.accept(), 'The actual Crew Cordage owner refused quest acceptance');
    require(!crew.advance() && !crew.complete(), 'The quest advanced without its gathering receipts');
    const harvests = [];
    for (const [index, original] of plants.entries()) {
      step();
      const [bx, by, bz] = original.cell;
      aim = original.aim;
      let witnessed = false;
      for (let y = by - 2; y <= by + 1 && !witnessed; y++) {
        for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          // This focused receipt probe selects a nearby stance. The stock journey separately walks here.
          pose = [bx + dx + .5, y, bz + dz + .5];
          slot.session.arrive(slot.session.clock, 'overworld', { x: pose[0], y, z: pose[2], yaw: 0, pitch: 0 });
          if (String(readTarget()?.cell) === String(original.cell)) { witnessed = true; break; }
        }
      }
      require(witnessed, 'No grounded 3x3 ray to original rush ' + original.cell);
      const start = index * 1000;
      require(gathering.start(start), 'Original harvesting activity did not start');
      require((await gathering.advance(start + 500))?.ok && await crew.advance(), 'Accepted rush did not progress the quest');
      harvests.push({ cell: original.cell, pose, progress: state(1) });
    }
    require(!crew.advance() && !crew.complete(), 'The quest advanced before actual handcraft');
    require(actor(1).inventory.get(fiber)?.count === 3, 'Original gathering did not award three Plant Fiber');
    const crafted = await gathering.craft('artifice:recipe:cordage');
    require(crafted && await crew.advance() && await crew.complete(), 'The original Cordage recipe did not complete the quest');
    const first = state(1), at = slot.session.clock, exactEvents = gathering.adventureEvidence();
    require(first.status === 'completed' && slot.session.canonicalRevision(ledger) === 6, 'Incorrect canonical quest completion');
    require(!actor(1).inventory.has(fiber) && actor(1).inventory.get(cordage)?.count === 1, 'Incorrect original recipe output');
    const activeRevision = slot.revision;
    closeOwners();
    slot.close();
    slot = await open(false);
    await openOwners();
    require(slot.revision === activeRevision && crew.status() === 'completed' &&
      JSON.stringify(state(1)) === JSON.stringify(first), 'Active quest state failed cold recovery');
    closeOwners();
    step();
    step();
    await slot.recordDamage({ health: 0, amount: 100, down: true });
    await openOwners();
    require(crew.status() === 'available' && state(2) === null && slot.session.canonicalRevision(ledger) === 0,
      'New lifetime inherited its predecessor’s quest');
    while (slot.session.clock < at) step();
    require(JSON.stringify(state(1)) === JSON.stringify(first) && state(2) === null &&
      actor(1).inventory.get(cordage)?.count === 1 && !actor(2).inventory.has(cordage), 'Historical quest or item leaked or was lost');
    const saved = await slot.save();
    closeOwners();
    slot.close();
    slot = await open(false);
    await openOwners();
    require(slot.revision === saved && JSON.stringify(state(1)) === JSON.stringify(first) && state(2) === null,
      'Saved historical progress failed cold recovery');
    const recovered = { revision: slot.revision, current: state(2), historical: state(1) };
    closeOwners();
    slot.close();
    return { seed, generator, scopedStances: true, harvests, exactEvents, first, at, activeRevision, recovered };
  }, { seed, plants });
  await writeFile(output, JSON.stringify(observed, null, 2) + '\n');
} finally {
  await browser.close();
}
