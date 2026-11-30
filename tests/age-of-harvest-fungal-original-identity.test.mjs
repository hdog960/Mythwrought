import test from 'node:test';
import assert from 'node:assert/strict';
import {describeCandidateObject} from '../src/nonblock/candidate-scene.mjs';
import {candidateFamilies} from '../src/nonblock/candidate-families.mjs';
import {FourRegionWorld,fourRegionProfile,M7_ENVIRONMENT_GENERATOR} from '../src/manual-biomes/profile-world.mjs';
import {probePlannedFungi} from '../src/age-of-harvest/forage-probe.mjs';
import {harvestFungalIdentity as encode,decodeHarvestFungalIdentity as decode} from '../src/age-of-harvest/fungal-identity.mjs';
const slugs=['button-mushroom','lantern-mushroom','ringed-morel','inkcap-cluster','velvet-cup','clustered-toadstools','shelf-fungus'];
test('original family descriptors and actual generated identity grammar agree',()=>{
 const keys=new Set();
 for(const slug of slugs){const sceneId='scene48:'+slug,f=candidateFamilies.get(sceneId);assert.ok(f);assert.equal(Boolean(f.wall),slug==='shelf-fungus');assert.equal(f.lane,'48');
  for(let variant=0;variant<4;variant++)for(let orientation=0;orientation<(f.wall?4:1);orientation++){
   const d=describeCandidateObject(179,{sceneId,anchor:[-12,4,8],variant,orientation});
   const p=encode({...d,kind:'planned-fungal-candidate',eligibility:'unverified'});
   assert.ok(p);assert.equal(keys.has(p.source),false);keys.add(p.source);assert.equal(decode(p.source).instanceKey,d.instanceKey);
  }
 }
 assert.equal(keys.size,40);
});
test('actual original planned fungi can round-trip without conferring eligibility',()=>{
 const w=new FourRegionWorld(179,fourRegionProfile(179,M7_ENVIRONMENT_GENERATOR));let found=0;
 for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++)for(const d of probePlannedFungi(w,x,z)){const p=encode(d);assert.ok(p);assert.equal(decode(p.source).instanceKey,d.instanceKey);assert.equal(p.eligibility,'unverified');found++;}
 assert.ok(found>0);assert.equal(w.edits.size,0);
});
