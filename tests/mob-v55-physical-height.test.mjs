import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../src/environment-ground.mjs';
import { createLiveMobSession } from '../src/mobs/live-game.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';

test('ordinary v55 residents use the streamed physical section above the legacy surface', () => {
  const body = { radius: .29, height: 1.68 };
  const position = [.5, 19, .5];
  const section = runtimeSectionForY(20);
  const observed = new Set();
  assert.ok(section > 0);
  const world = {
    seed: 28473,
    base: { generationProfile: { generator: WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } },
    get: (_x, y) => y === 18 ? BLOCK.WOOD : BLOCK.AIR,
  };
  const live = createLiveMobSession({
    world, seed: world.seed, physicalSections: true,
    storage: { getItem: () => null, setItem: () => assert.fail('Read-only fixture was written') },
    resident: (_x, _z, section) => { observed.add(section); return section === 0 || section === runtimeSectionForY(20); },
    biomeAt: () => 'mountain', caveAt: () => ({ underground: false }), skyAt: () => ({ light: 1, dayPhase: 'day' }),
    playerAt: () => position, allowWrites: () => false,
  });
  try {
    assert.equal(live.query.grounded(position, body), true);
    assert.deepEqual([...observed].sort(), [0, section]);
  } finally { live.dispose(); }
});
