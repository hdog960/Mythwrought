import test from 'node:test';import assert from 'node:assert/strict';
import {generalStoreSources,reviewedGeneralStoreApproachLength} from '../src/civilization/original-general-store.mjs';
import {reviewedGeneralStoreStreet,reviewedGeneralStoreSourceForPlot} from '../src/civilization/ordinary-reviewed-general-store.mjs';
test('outer ordinary store dispatch uses the same exact registered source matcher as downstream intake',()=>{
 for(const source of generalStoreSources){const p={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,turns:0};assert.equal(reviewedGeneralStoreSourceForPlot(p),source);assert.equal(reviewedGeneralStoreSourceForPlot({...p,sourceVersion:'0'.repeat(64)}),undefined);assert.equal(reviewedGeneralStoreSourceForPlot({...p,turns:1}),undefined);assert.equal(reviewedGeneralStoreSourceForPlot({...p,canonicalId:'r1:schoolhouse:mountain:small:001'}),undefined);}
 assert.equal(reviewedGeneralStoreSourceForPlot(null),undefined);assert.equal(reviewedGeneralStoreSourceForPlot({canonicalId:'r2:general-store:mountain:small:99',sourceVersion:generalStoreSources[0].sourceVersion,turns:0}),undefined);
});
import {deliveryStockForPolicy} from '../src/age-of-discovery/commerce-settlement.mjs';import {BLOCK} from '../src/voxel.mjs';import {groundCell} from '../src/block-packs/pack-2/ground.mjs';
for(const source of generalStoreSources.filter(s=>s.paired))test(source.key+' registered paired recessed lane uses both genuine stock leaves and authentic pavers',()=>{
 const contract={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,dimensions:source.contractDimensions,entrances:source.paired.entrances,setbacks:1};
 assert.equal(reviewedGeneralStoreApproachLength(contract),{'cragberry-east-gate':15,'maplebrook-crossway':9,'dunequill-split-souk':8,sunquill:6,silkshade:7,winterthread:6,willowknife:7,basaltcut:5,rimebarrow:5,saffronhook:8,whitecap:5,starbark:5,starfrost:9,thistleford:5,stonewhisper:5,starling:8}[source.key]);
 assert.equal(reviewedGeneralStoreApproachLength({...contract,sourceVersion:'0'.repeat(64)}),5);
 assert.equal(reviewedGeneralStoreApproachLength({...contract,entrances:[{...contract.entrances[0],facing:'south'},contract.entrances[1]]}),5);
 assert.deepEqual(deliveryStockForPolicy(source.stockPolicyRevision),{canonicalId:source.canonicalId,itemId:source.itemId,capacity:8,...((source.dailyTopUp??!source.finiteDelivery)&&{dailyTopUp:true})});
 const plot={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,origin:[-1165,7,390],turns:0},scope={site:'civ:surface-v1:1518278573:-2:0',seed:1518278573},c=source.paired.corridors[0],dir={east:[1,0],north:[0,-1],west:[-1,0]}[c.facing],out=c.boundaryExit,keys=new Set([1,2].map(n=>[plot.origin[0]+out[0]+n*dir[0],8,plot.origin[2]+out[1]+n*dir[1]].join(','))),cobble=groundCell(71,0);let blocked=false,actualPavers=true;
 const door=source.paired.corridors[1].entry.map((v,i)=>v+plot.origin[i]);
 const world={seed:scope.seed,get(x,y,z){if(blocked&&x===door[0]&&z===door[2]&&y>=door[1]&&y<=door[1]+1)return BLOCK.STONE;if(actualPavers&&keys.has([x,y,z].join(',')))return 71;return y<=8?BLOCK.STONE:BLOCK.AIR;},getPack2State(...at){return actualPavers&&keys.has(at.join(','))?cobble:null;}};
 assert(reviewedGeneralStoreStreet(world,scope,plot,[...keys]));blocked=true;assert(!reviewedGeneralStoreStreet(world,scope,plot,[...keys]));blocked=false;actualPavers=false;assert(!reviewedGeneralStoreStreet(world,scope,plot,[...keys]));actualPavers=true;assert(!reviewedGeneralStoreStreet(world,scope,{...plot,sourceVersion:'0'.repeat(64)},[...keys]));
});