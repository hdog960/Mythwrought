import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {allowsRegisteredMerchantWare,deliveryStockForPolicy,desertBlacksmithStockPolicy,merchantRestockQuantity,mountainBlacksmithStockPolicy,snowBlacksmithStockPolicy,temperateBlacksmithStockPolicy} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';
import {hasOriginalBlacksmithHearth} from '../src/civilization/original-blacksmith-hearth.mjs';import {originalModulePlacement} from '../src/civilization/original-module-placement-contract.mjs';
import {originalModuleStaticPlacements} from '../src/civilization/settlement-materializer.mjs';
import {mountainSmallForgeCandidate as s,openPlacedRegisteredSmallForge,registeredForgePavedApproach,smallForgeCandidates,temperateSmallForgeCandidate} from '../src/civilization/original-blacksmith-workplace.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex'),mountain=smallForgeCandidates.filter(c=>c.biome==='mountain');
test('each Mountain forge keeps the approved flint recipe, lots, capacity and prices under its own merchant id',()=>{
 assert.deepEqual(mountain.map(c=>c.canonicalId),['r3:blacksmith:mountain:small:1','r3:blacksmith:mountain:medium:1']);assert.equal(new Set(mountain.map(c=>mountainBlacksmithStockPolicy(c.canonicalId))).size,2);
 for(const s of mountain){
  const policy=mountainBlacksmithStockPolicy(s.canonicalId),supply=deliveryStockForPolicy(policy),approved=deliveryStockForPolicy(temperateBlacksmithStockPolicy(temperateSmallForgeCandidate.canonicalId));
  assert.deepEqual(supply,{...approved,canonicalId:s.canonicalId});assert.equal(hasOriginalBlacksmithHearth(s.canonicalId,s.sourceVersion),true);
  for(const other of [desertBlacksmithStockPolicy,snowBlacksmithStockPolicy,temperateBlacksmithStockPolicy])assert.equal(other(s.canonicalId),undefined);assert.equal(mountainBlacksmithStockPolicy('r3:blacksmith:mountain:small:2'),undefined);
  const terms={...redwashTerms,itemId:supply.itemId,merchantId:s.canonicalId,stockPolicyRevision:policy,stockCapacity:8,stock:2,revision:0,quantity:1};assert(allowsRegisteredMerchantWare(terms));
  assert.deepEqual(['buy','sell'].map(side=>priceQuote({...terms,side},()=>true).totalUnits),[120,80]);assert.deepEqual([[0,0,0],[0,0,1],[2,1,1],[2,1,2],[8,4,5]].map(row=>merchantRestockQuantity(terms,...row)),[0,2,0,2,0]);
 }
});
test('the live receiver opens registered small forges only, and refuses a wrong forge, door or road before reading the world',async()=>{
  assert.deepEqual(smallForgeCandidates.map(c=>[c.canonicalId,c.classification]),[['r3:blacksmith:temperate:small:1','village'],['r3:blacksmith:snow:small:1','town'],['r3:blacksmith:mountain:small:1','village'],['r3:blacksmith:mountain:medium:1','village'],['r3a:blacksmith:temperate:medium:1','village'],['r3:blacksmith:temperate:large:1','town'],['r3:blacksmith:snow:large:1','town'],['r3:blacksmith:enchanted-forest:small:1','village'],['r3:blacksmith:enchanted-forest:medium:1','village']]);
  const ports={isCurrent:()=>true,getWorld:()=>assert.fail('an unregistered forge reached the world')};assert.equal(await openPlacedRegisteredSmallForge(ports,{},{},'r3:blacksmith:mountain:small:2'),null);
  const world={get:()=>assert.fail('read the world for a refused entrance')},scope={site:'civ:surface-v1:1775983142:-3:-1'},plot={canonicalId:s.canonicalId,sourceVersion:s.sourceVersion,turns:0,origin:[-1952,10,-272]},door={at:[8,2,18],facing:'south',road:true},roads=['-1944,7,-249'];
  for(const [p,d,r] of [[plot,{...door,facing:'north'},roads],[plot,{...door,at:[6,2,15]},roads],[{...plot,sourceVersion:'0'.repeat(64)},door,roads],[{...plot,canonicalId:'r3:blacksmith:mountain:small:2'},door,roads],[plot,door,[]]])assert.equal(registeredForgePavedApproach(world,scope,p,{entrances:[d]},r),false);
});
test('each exact frozen Mountain forge keeps its stone deck, anvil, hearth and contract; a changed source is refused',{skip:!process.env.BUILDER&&'BUILDER=pinned Builder checkout'},async()=>{
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs'),{createPlacementContract}=await import('file://'+process.env.BUILDER+'/src/building-pool/unified/placement.mjs'),frozen=await openPinnedBuilderSources(process.env.BUILDER);
 for(const [s,anvil,hearth] of [[mountain[0],[14,2,13],[2,2,13]],[mountain[1],[18,2,17],[2,2,17]]]){
  const {blueprint}=await frozen.inherited.inspectPlacementSource(s.canonicalId,s.sourceVersion);assert.equal(hash(blueprint),s.sourceVersion);
  const contract=createPlacementContract(originalModulePlacement(blueprint,s.sourceVersion,'mountain'));assert.equal(hash(contract),s.placementContractSha256);assert.deepEqual(contract.entrances,[{at:[...s.entrance],facing:'south',road:true}]);
  const cells=originalModuleStaticPlacements(blueprint,s.sourceVersion),at=asset=>cells.filter(c=>c.asset===asset).map(c=>c.at.join());assert.deepEqual([at('pack5:088'),at('pack4:064')],[[anvil.join()],[hearth.join()]]);assert(cells.some(c=>c.asset==='pack1:007'&&c.at.join()===[anvil[0],1,anvil[2]].join()&&c.variant));
  const moved=structuredClone(blueprint);moved.features.find(f=>f.name==='anvil').position[0]--;assert.throws(()=>originalModuleStaticPlacements(moved,s.sourceVersion));
 }
});
