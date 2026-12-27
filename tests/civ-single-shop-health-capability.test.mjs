import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';
import {openStagedShopWorld} from '../tools/civilization/open-staged-shop-world.mjs';
import {singleShopHealthCapability} from '../tools/civilization/single-shop-health-capability.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const evidence='docs/developer-checkpoints/evidence/2026-12-26/business-pool-02-arcane-b05-verified/mossglyph/original-source.json';
const version='843a3a43be1716a9011267f187ca8204d7fbfab62297fb95be30a04b9f56c990',id='r2:magic-shop:enchanted-forest:small:02';
async function original(){
 const bytes=execFileSync('git',['--no-replace-objects','cat-file','blob','HEAD:'+evidence],{env:{...process.env,GIT_NO_LAZY_FETCH:'1'},maxBuffer:8<<20}),bp=JSON.parse(bytes);
 assert.equal(sha(JSON.stringify(bp)),version);assert((await prepareReviewedGeneralStore(bp,version)).role);return bp;
}
test('stock-only capability is a negative diagnostic, not a measured health value',async()=>{
 const blueprint=await original(),scope={seed:27194,site:'civ:surface-v1:27194:91:33',generator:'mythwrought-world-ascension-v120'},plot={canonicalId:id,sourceVersion:version,origin:[70112,10,25863],turns:0};
 const world={seed:scope.seed,base:{generationProfile:{generator:scope.generator}}},stage={plots:[plot],road:[{at:[70112,9,25862]}]};
 const args={world,scope,stage,plot,blueprint,freshIsolatedSingleSite:true};
 const refusal=singleShopHealthCapability(args);assert.equal(refusal.state,'canonical-owner-unavailable');assert.equal(refusal.measured,false);assert(!Object.hasOwn(refusal,'health'));
 const proposed=singleShopHealthCapability({...args,installedOrdinaryHealthOwner:true});assert.equal(proposed.state,'requires-live-authority-observation');assert.equal(proposed.measured,false);assert(!Object.hasOwn(proposed,'health'));assert.equal(proposed.reason,'signed-single-shop-needs-live-durable-owner-binding');
 assert.equal(singleShopHealthCapability({...args,freshIsolatedSingleSite:false}).state,'requires-live-authority-observation');
 assert.equal(singleShopHealthCapability({...args,world:{...world,base:{...world.base,aetherwildsGatewaySite:{artifactEligible:true}}}}).state,'requires-live-authority-observation');
 assert.throws(()=>singleShopHealthCapability({...args,world:{...world,seed:1}}),/Different staged health world/);
 assert.throws(()=>singleShopHealthCapability({...args,stage:{...stage,plots:[plot,{canonicalId:'healer'}]}}),/Different single-shop/);
 assert.throws(()=>singleShopHealthCapability({...args,plot:{...plot,canonicalId:'same-role-other-source'}}),/Different single-shop/);
});
test('actual sealed Mossglyph B has no eligible relic or clinic host; both reports stopped before any role', {skip:!process.env.MOSSGLYPH_INPUT}, async()=>{
 const r=process.env.MOSSGLYPH_INPUT,bp=await original(),pairBytes=readFileSync(r+'/native.json.r2-magic-shop-enchanted-forest-small-02.general-store.json');
 assert.equal(sha(pairBytes),'5a7a9353dd0177eb57cae2e118c0a71ad6e78edd7bf64094e26a21a794275788');
 const {placement,paving}=JSON.parse(pairBytes),scope=villagePlacementStageScope(placement);assert(consecutiveVillageRoadStages(placement,paving,scope));
 const stage=openVillagePlacementStage(paving,scope).stage,[plot]=stage.plots;
 const world=await openStagedShopWorld(stage.staged,scope);assert.equal(world.seed,27194);
 const cap=singleShopHealthCapability({world,scope,stage,plot,blueprint:bp,freshIsolatedSingleSite:true});
 assert.equal(cap.state,'canonical-owner-unavailable');assert.equal(world.base.aetherwildsGatewaySite?.artifactEligible===true,false);
 for(const [dir,pin] of [['actual-B','14a73ed36258162dcf8b9a69ff18dd1b3409efaabd2e04342c984bba816afcb6'],['actual-B-retry','3701262d7ebdf013423cc8a8fb255bf59bc2494b771dc68cbc4c8702ae7d8d5d']]){
  const b=readFileSync(r+'/'+dir+'/report.json');assert.equal(sha(b),pin);const v=JSON.parse(b);
  assert.deepEqual([v.scope,v.plot,v.pairSha256],[scope,plot,sha(pairBytes)]);assert.equal(v.verified,false);assert.equal(v.installed,false);assert.deepEqual([v.steps,v.trades,v.refills],[[],[],[]]);assert(v.prestigeQualification[0].active&&!v.prestigeQualification[0].naturalBirthAllowed);
 }
 console.log(JSON.stringify({scope,plot,capability:cap,pairSha256:sha(pairBytes),gateway:world.base.aetherwildsGatewaySite??null,authority:false}));
});
