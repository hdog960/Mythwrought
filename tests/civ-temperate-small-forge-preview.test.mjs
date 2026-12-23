import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {deliveryStockForPolicy,desertBlacksmithStockPolicy,snowBlacksmithStockPolicy,temperateBlacksmithStockPolicy,merchantRestockQuantity,allowsRegisteredMerchantWare} from '../src/age-of-discovery/commerce-settlement.mjs';
import {priceQuote} from '../src/age-of-discovery/commerce-quote.mjs';
import {redwashTerms} from '../src/civilization/redwash-stock-commerce.mjs';
import {hasOriginalBlacksmithHearth} from '../src/civilization/original-blacksmith-hearth.mjs';
import {openPlacedTemperateSmallForge,readTemperateSmallForgeCustody,temperateSmallForgeCandidate,temperateForgeTerms,temperateForgePavedApproach} from '../src/civilization/original-blacksmith-workplace.mjs';
import {originalModuleStaticPlacements} from '../src/civilization/settlement-materializer.mjs';
const s=temperateSmallForgeCandidate,hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
test('exact approved Flint Flake finite stock delivers only after actual-cycle input; unchanged Desert/Snow policy',()=>{
 assert.equal(hasOriginalBlacksmithHearth(s.canonicalId,s.sourceVersion),true);
 assert.equal(temperateBlacksmithStockPolicy('r3:blacksmith:temperate:small:2'),undefined);
 assert.equal(temperateBlacksmithStockPolicy('r3:blacksmith:desert:small:1'),undefined);
 assert.equal(desertBlacksmithStockPolicy(s.canonicalId),undefined);assert.equal(snowBlacksmithStockPolicy(s.canonicalId),undefined);
 const stockPolicyRevision=temperateBlacksmithStockPolicy(s.canonicalId), supply=deliveryStockForPolicy(stockPolicyRevision);
 assert.equal(supply.canonicalId,s.canonicalId);assert.equal(supply.itemId,temperateForgeTerms.itemId);assert.equal(supply.capacity,8);assert.equal(supply.foundingLots,4);
 assert.equal(supply.crafting.id,'artifice:recipe:flint-flake');assert.deepEqual(supply.crafting.ingredients,[{itemId:'artifice:material:flint-shard',quantity:1}]);assert.equal(supply.crafting.outputs[0].quantity,2);
 const terms={...redwashTerms,itemId:supply.itemId,merchantId:supply.canonicalId,stockPolicyRevision,stockCapacity:8,stock:0};
 assert(allowsRegisteredMerchantWare(terms));assert(!allowsRegisteredMerchantWare({...terms,itemId:'artifice:material:dry-twig'}));
 const quote=(side,stock)=>priceQuote({...terms,side,quantity:1,stock,revision:0},()=>true);
 assert.equal(quote('buy',0).ok,false);assert.equal(quote('buy',2).totalUnits,120);assert.equal(quote('sell',2).totalUnits,80);
 for(const [stock,previous,cycle,out] of [[0,0,0,0],[0,0,1,2],[2,1,1,0],[2,1,2,2],[4,2,4,4],[8,4,5,0],[0,4,99,0],[7,1,4,0]])assert.equal(merchantRestockQuantity(terms,stock,previous,cycle),out);
});
test('Preview refuses stale lease and missing or fake scope/stock custody without touching catalog or registering actor',async()=>{
 assert.equal(await openPlacedTemperateSmallForge({isCurrent:()=>false,getWorld(){assert.fail('stale world accessed');}},{}),null);
 const world={seed:1417612859,base:{generationProfile:{generator:'mythwrought-world-ascension-v120'}}};
 const catalog={get(){assert.fail('unauthenticated catalog access');}};const generator=world.base.generationProfile.generator;
 for(const scope of [{site:'civ:surface-v1:1417612859:4:2',seed:world.seed,generator},{site:'civ:surface-v1:1417612859:4:2',seed:world.seed,generator:'old'}])assert.equal(await readTemperateSmallForgeCustody({world,catalog,isCurrent:()=>true,receipts:{scope,placementSha256:'f'.repeat(64),placement:{request:{source:'forged'}}}}),null);
});
test('exact stock authored source geometry and contract digest; source-only no native claim',{skip:!process.env.FORGE_ORIGINAL},()=>{
 const blueprint=JSON.parse(readFileSync(process.env.FORGE_ORIGINAL)), report=JSON.parse(readFileSync(process.env.FORGE_SOURCE_REPORT));
 assert.equal(hash(blueprint),s.sourceVersion);assert.equal(hash(report.placement),s.placementContractSha256);assert.equal(report.id,s.canonicalId);
 assert.deepEqual(report.placement.entrances,[{at:[6,2,15],facing:'south',road:true}]);assert.equal(report.placement.foundations.length,224);
 const cells=originalModuleStaticPlacements(blueprint,s.sourceVersion),anvil=cells.find(c=>c.asset==='pack5:088'),hearth=cells.find(c=>c.asset==='pack4:064');
 assert.deepEqual(anvil.at,[10,2,10]);assert.deepEqual(hearth.at,[2,2,10]);assert(cells.some(c=>c.asset==='pack1:007'&&c.at.join()==='10,1,10'&&c.variant));
 const world={get(){assert.fail('invalid source should fail before world query');}};
 const scope={site:'civ:surface-v1:1417612859:4:2'};const plot={canonicalId:s.canonicalId,sourceVersion:s.sourceVersion,turns:0,origin:[3300,9,1750]};
 assert(!temperateForgePavedApproach(world,scope,plot,{...report.placement,entrances:[{at:[6,2,15],facing:'north',road:true}]},['1,2,3']));
 assert(!temperateForgePavedApproach(world,scope,{...plot,sourceVersion:'0'.repeat(64)},report.placement,['1,2,3']));
});
