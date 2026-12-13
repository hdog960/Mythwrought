import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { observeLivestockCareSource } from '../../src/civilization/livestock-care-source.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { getSpecies } from '../../src/mobs/species.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';

const [output] = process.argv.slice(2);
assert.ok(output, 'Pass a fresh Mirrorfrost source screen path');
const specs = [[30248,48],[20,48],[-1247,48],[-757,96],[38612,104],[-941,119],[181,120]];
const species = getSpecies('cow');
const results = [];
for (const [seed, version] of specs) {
  const generator = 'mythwrought-world-ascension-v' + version;
  const profile = fourRegionProfile(seed, generator);
  assert.equal(profile?.generator, generator);
  const base = new FourRegionWorld(seed, profile);
  const world = new Pack2LiveWorld(base);
  const before = JSON.stringify(world.save());
  const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY });
  const originalSources = new Map();
  for (let cx = 5; cx <= 10; cx++) for (let cz = 19; cz <= 27; cz++) {
    for (const [key, state] of base.environmentOasisWaterEntries(cx, cz)) {
      const point = key.split(',').map(Number);
      if (state.source && world.getPack2State(...point)?.source) originalSources.set(key, point);
    }
  }
  const originalStances = new Map();
  for (const [wx, wy, wz] of originalSources.values()) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue;
      for (const [fx, fz] of [[.5,.5],[.24,.5],[.76,.5],[.5,.24],[.5,.76],[.25,.25],[.75,.25],[.25,.75],[.75,.75]]) {
        const position = [wx + dx + fx, wy + 1, wz + dz + fz];
        const key = position.join(',');
        if (originalStances.has(key) || query.medium([position[0],position[1]+.18,position[2]]) === 'water') continue;
        const water = observeLivestockCareSource(world, query, {species,position}, 'drink');
        if (water) originalStances.set(key, {position,water,grass:observeLivestockCareSource(world,query,{species,position},'graze')});
      }
    }
  }
  assert.equal(JSON.stringify(world.save()), before);
  results.push({seed,generator,sourceCount:originalSources.size,originalSources:[...originalSources.values()],stances:[...originalStances.values()],terrainExact:true});
  console.log(JSON.stringify({seed,generator,sources:originalSources.size,stances:originalStances.size,grass:results.at(-1).stances.filter(row=>row.grass).length}));
}
await writeFile(output, JSON.stringify({scope:'Original upper Mirrorfrost basin water and native cow drinking positions',registryBounds:[80,304,175,447],results},null,2)+'\n',{flag:'wx'});
