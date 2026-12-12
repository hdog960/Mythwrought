import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { speciesEligibility } from '../../src/age-of-discovery/owner-observations.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { createLiveMobSession } from '../../src/mobs/live-game.mjs';
import { createMobSourceRevision } from '../../src/mobs/source-edit-epoch.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../../src/environment-ground.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { inspectSavedVillageStage, storageForVillageImage } from './village-plot-replay.mjs';

const scope = {
  seed: -757,
  generator: WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,
  site: 'civ:surface-v1:-757:1:-1',
};
const placement = {
  canonicalId: 'r1:stable:mountain:small:003',
  sourceVersion: 'f234f2b3d6b06c9d6493288428f74f1e5dad77503b066d4e176af5aca3b7c012',
  origin: [1245, 10, -254],
  turns: 0,
};
const stageSha256 = '29e54f91b07fc267c75f54a5f6f2696b5c729b0cd470ee22be27ae74fb876762';

const [stagePath, sourcePath, ...extra] = process.argv.slice(2);
assert.ok(stagePath && sourcePath && !extra.length, 'Pass the exact native stage and original Stonebridle stable geometry.');
const [stageFile, sourceBytes] = await Promise.all([readFile(stagePath), readFile(sourcePath)]);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const stageBytes = stagePath.endsWith('.gz') ? gunzipSync(stageFile) : stageFile;
assert.equal(sha(stageBytes), stageSha256);
assert.equal(sha(sourceBytes), placement.sourceVersion);
const record = stageBytes.toString('utf8');
const source = JSON.parse(sourceBytes);
const opened = openVillagePlacementStage(record, scope);
assert.ok(opened.stage, opened.state);
const { stage } = opened;
assert.deepEqual(stage.plots, [placement]);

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
console.log(JSON.stringify({ scope, placement, stageSha256, observations, exactWorldAfterRestore: true,
  settlementQualified: false, productionAdmitted: false }, null, 2));
