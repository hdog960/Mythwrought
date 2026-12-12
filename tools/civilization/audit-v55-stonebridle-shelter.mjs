import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { speciesEligibility } from '../../src/age-of-discovery/owner-observations.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../../src/environment-ground.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const [stagePath, sourcePath, mode, ...extra] = process.argv.slice(2);
const connected = new Map([
  ['--connected=-757', {
    seed: -757, site: 'civ:surface-v1:-757:1:-1', origin: [1085, 12, -266], roadCells: 172,
    stage: 'a7e84a4d14edb188095eee1df315bb53668dccdd1e6b9bb01c4b289802e551a2',
    road: '671ea73e5789da29e35d0911ed87ca9bfc9b2f7ff72bbba511c2bf18a6f48a0c',
  }],
  ['--connected=28473', {
    seed: 28473, site: 'civ:surface-v1:28473:-1:0', origin: [-312, 17, 380], roadCells: 333,
    stage: '69be689266ad8831623e09395bc3861c81752fb638b659579534accde69b57de',
    road: 'cd4414fe0ba6d2ba4bc34d22328da85625fd1b009f202e4a6c6088e1550fdc28',
  }],
]).get(mode);
assert.ok(stagePath && sourcePath && (mode === undefined || connected) && !extra.length,
  'Pass the exact native stage and original Stonebridle stable geometry. Use --connected=-757 or --connected=28473 for the corresponding three-plot town bundle.');
const scope = {
  seed: connected?.seed ?? -757,
  generator: WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,
  site: connected?.site ?? 'civ:surface-v1:-757:1:-1',
};
const placement = {
  canonicalId: 'r1:stable:mountain:small:003',
  sourceVersion: 'f234f2b3d6b06c9d6493288428f74f1e5dad77503b066d4e176af5aca3b7c012',
  origin: connected?.origin ?? [1245, 10, -254],
  turns: 0,
};
const stageSha256 = connected?.stage ??
  '29e54f91b07fc267c75f54a5f6f2696b5c729b0cd470ee22be27ae74fb876762';

const [stageFile, sourceBytes] = await Promise.all([readFile(stagePath), readFile(sourcePath)]);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const stageBytes = stagePath.endsWith('.gz') ? gunzipSync(stageFile) : stageFile;
const bundle = connected && JSON.parse(stageBytes);
const record = connected ? bundle.roadNetwork : stageBytes.toString('utf8');
assert.equal(sha(record), stageSha256);
assert.equal(sha(sourceBytes), placement.sourceVersion);
const source = JSON.parse(sourceBytes);
const opened = openVillagePlacementStage(record, scope);
assert.ok(opened.stage, opened.state);
const { stage } = opened;
const residences = connected ? stage.plots.filter(plot => plot.canonicalId.startsWith('r1:house:mountain:')) : [];
assert.equal(residences.length, connected ? 2 : 0);
assert.deepEqual(stage.plots, [...residences, placement]);
if (connected) assert.equal(sha(JSON.stringify(bundle.road)), connected.road);

const { at, playerAt } = housePositions({ original: source }, { ...placement, entrances: [{ facing: 'north' }] });
const stone = new Set(source.placements.filter(cell => cell.role === 'foundation' && cell.asset === 'live:stone')
  .map(({ at: position }) => position.join(',')));
const roofs = new Map(source.placements.filter(cell => cell.role === 'roof' && cell.asset === 'live:wood')
  .map(({ at: position }) => [[position[0], position[2]].join(','), position]));
const stalls = [
  { room: 'short-stall', at: [4.5, 1, 16.5], animal: 'cow' },
  { room: 'long-stall', at: [11.5, 1, 16.5], animal: 'horse' },
];
const aim = [0, -.85, -1.5];
const direction = aim.map(value => value / Math.hypot(...aim));
const [originX, floorY, originZ] = placement.origin;

const observations = await inspectSavedVillageStage(record, world => {
  const original = world.save();
  const sourceRevision = createMobSourceRevision(world);
  return stalls.map(stall => {
    const room = source.rooms.find(entry => entry.id === stall.room);
    assert.ok(room);
    const position = playerAt(stall.at);
    const roof = at(roofs.get([Math.floor(stall.at[0]), Math.floor(stall.at[2])].join(',')));
    const player = [position[0], position[1], position[2] + 1.5];
    const eye = [player[0], player[1] + 1.55, player[2]];
    const storage = storageForVillageImage(scope.seed, stage.staged);

    function observeRoof(mob, query) {
      if (!speciesEligibility(mob.species.id)?.breeding) return null;
      const [x, feet, z] = mob.position;
      const { radius } = mob.species.body;
      if (Math.abs(feet - floorY - 1) > .025 || !query.grounded(mob.position, mob.species.body)) return null;
      for (let px = Math.floor(x - radius); px <= Math.floor(x + radius); px++) {
        for (let pz = Math.floor(z - radius); pz <= Math.floor(z + radius); pz++) {
          const dx = px - originX;
          const dz = pz - originZ;
          const cover = roofs.get([dx, dz].join(','));
          if (dx < room.min[0] || dx > room.max[0] || dz < room.min[2] || dz > room.max[2] ||
              !stone.has([dx, 0, dz].join(',')) || !cover ||
              world.get(px, floorY, pz) !== BLOCK.STONE || world.get(...at(cover)) !== BLOCK.WOOD) return null;
        }
      }
      return { id: placement.canonicalId, label: source.title };
    }

    const open = () => createLiveMobSession({
      world, seed: scope.seed, storage, resident: () => true, biomeAt: () => 'mountain',
      skyAt: () => ({ light: .8, dayPhase: 'day' }), caveAt: () => ({ underground: false }),
      playerAt: () => player, sourceRevision,
    });
    const live = open();
    let id, sheltered;
    try {
      id = live.engine.spawn(stall.animal, position);
      assert.ok(id);
      const animal = live.engine.get(id).species.displayName;
      assert.equal(live.ownedAnimalShelter(eye, direction, observeRoof), null);
      assert.equal(live.interact(), animal + ' tamed');
      sheltered = live.ownedAnimalShelter(eye, direction, observeRoof);
      assert.deepEqual(sheltered, { animal, shelter: source.title });
      assert.equal(world.get(...roof), BLOCK.WOOD);
      assert.equal(world.set(...roof, BLOCK.AIR), true);
      try { assert.equal(live.ownedAnimalShelter(eye, direction, observeRoof), null); }
      finally { assert.equal(world.set(...roof, BLOCK.WOOD), true); }
      assert.deepEqual(live.ownedAnimalShelter(eye, direction, observeRoof), sheltered);
      assert.equal(live.save(), true);
    } finally { live.dispose(); }

    const reopened = open();
    try {
      assert.ok(reopened.engine.get(id));
      assert.deepEqual(reopened.ownedAnimalShelter(eye, direction, observeRoof), sheltered);
    } finally { reopened.dispose(); }
    assert.deepEqual(world.save(), original);
    return { room: room.id, position, roof, ...sheltered, refusedUntamed: true,
      revokedMissingRoof: true, exactOwnedReopen: true };
  });
});
const streetActors = connected && await inspectSavedVillageStage(record, world => {
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true });
  const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader');
  const walker = { ...species, movement: { ...species.movement, stepHeight: 1.01 } };
  const paved = new Set(stage.road.map(({ at }) => at.join(',')));
  assert.equal(paved.size, connected.roadCells);
  return bundle.road.routes.map(path => {
    const positions = path.map(([x, feet, z]) => {
      const covered = paved.has([x, feet - 1, z].join(','));
      if (covered) assert.equal(world.get(x, feet - 1, z), VILLAGE_ROAD_PAVING_ID);
      return [x + .5, covered ? pavedRoadPosition(world, x, feet, z).feet : feet, z + .5];
    });
    return { length: positions.length, from: positions[0], to: positions.at(-1), waypointsSha256: sha(JSON.stringify(positions)),
      forward: walkResidentRoute(query, positions, scope.seed, walker),
      reverse: walkResidentRoute(query, positions.toReversed(), scope.seed, walker) };
  });
});
console.log(JSON.stringify({ scope, placement, stageSha256, observations, exactWorldAfterRestore: true,
  ...(connected ? { residences, roadCells: stage.road.length, streetActors } : {}),
  settlementQualified: false, productionAdmitted: false }, null, 2));
