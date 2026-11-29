import test from 'node:test';
import assert from 'node:assert/strict';
import {FourRegionWorld,fourRegionProfile,M7_ENVIRONMENT_GENERATOR} from '../../../src/manual-biomes/profile-world.mjs';
import {Pack2LiveWorld} from '../../../src/pack2-world.mjs';
import {OASIS_WATER,oasisSites} from '../../../src/manual-biomes/environment-oasis.mjs';
import {v6BiomeAt} from '../../../src/manual-biomes/v6-balanced-biomes.mjs';
import {terrainHeight,BLOCK} from '../../../src/voxel.mjs';
import {createOriginalOasisFishing} from '../../../src/liquids/water/content/original-oasis-fishing.mjs';
// Actual original terrain fixture, but explicit test-only host authority.
// Not live resident, durable revision or gameplay settlement qualification.
test('original oasis eligibility, edit rejection and placed-water denial',()=>{
  const seed=179,base=new FourRegionWorld(seed,fourRegionProfile(seed,M7_ENVIRONMENT_GENERATOR)),world=new Pack2LiveWorld(base);
  let revision=1,resident=true,protectedSource=false;
  const observe=createOriginalOasisFishing({world,readAuthority:cell=>({worldRef:world,world:'test-world',profile:'test-profile',generation:'test-generation',cell,revision,resident,allowed:true,protected:protectedSource})});
  const query=cell=>({world:'test-world',profile:'test-profile',cell});
  let found;
  outer:for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){
    const region=v6BiomeAt(x*512,z*512,seed);
    if(region?.name!=='desert')continue;
    for(const [a,b] of oasisSites(region.center,seed)){
      const o=observe(query([a,terrainHeight(a,b,seed)-1,b]));
      if(o.eligible){found=o;break outer;}
    }
  }
  assert.ok(found,'bounded original desert search must find natural water');
  assert.equal(found.units,8);assert.equal(base.edits.size,0);assert.equal(world.pack2Cells.size,0);
  const q={...query(found.cell),source:found.source,expectedRevision:found.revision};
  assert.deepEqual(observe(q),found);
  resident=false;assert.equal(observe(q).reason,'unloaded');resident=true;
  protectedSource=true;assert.equal(observe(q).reason,'source-denied');protectedSource=false;
  revision++;assert.equal(observe(q).reason,'stale-source');
  assert.equal(base.set(...found.cell,BLOCK.AIR),true);assert.equal(observe(query(found.cell)).eligible,false);
  assert.equal(world.placePack2(...found.cell,OASIS_WATER.id,OASIS_WATER),true);
  assert.equal(observe(query(found.cell)).eligible,false);
});
