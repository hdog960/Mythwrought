import test from 'node:test';import assert from 'node:assert/strict';
import {readVillageCivicCustody,villageCivicHallSources,openPlacedSnowCivicHall} from '../src/civilization/original-civic-hall.mjs';
import {villagePlacementReceiptReference} from '../src/civilization/placement-stage.mjs';
const scope={site:'civ:surface-v1:1518278573:-3:4',seed:1518278573,generator:'mythwrought-world-ascension-v120'},placed='1'.repeat(64),paved='2'.repeat(64);
const ref=villagePlacementReceiptReference(scope,placed,'placement'),road=villagePlacementReceiptReference(scope,paved,'road');
const source=villageCivicHallSources[0],plot={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,turns:0,origin:[-1976,9,3507]};
const custody=(plots=[plot])=>({scope,placementSha256:placed,pavedStageSha256:paved,placement:{revision:1,claim:scope.site,request:{source:'civ:placement',evidence:ref},outcome:JSON.stringify({reference:ref,placements:plots})},paving:{revision:2,claim:scope.site+':road',request:{source:'civ:road',expectedRevision:1,evidence:road},outcome:road}});
const world={seed:scope.seed,base:{generationProfile:{generator:scope.generator}},get(){throw Error('physical read before exact source ownership')}};
const entry={canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,category:'civic-hall',biome:'temperate',size:'small',settlements:['village'],placement:{}};
const catalog={get:()=>entry,loadBlueprint(){throw Error('wrong exact contract must not load')}};
test('small civic Village role refuses invalid receipts, source/turn, and catalog contract before physical work',async()=>{
 const read=(r,c=catalog,active=true)=>readVillageCivicCustody(world,r,[],c,()=>active);
 assert.equal(await read(custody(),catalog,false),null);
 const wrong=custody();wrong.paving.claim='wrong';assert.equal(await read(wrong),null);
 assert.equal(await read(custody([{...plot,sourceVersion:'3'.repeat(64)}])),null);
 assert.equal(await read(custody([{...plot,turns:1}])),null);
 assert.equal(await read(custody([{...plot,origin:[0,9,0]}])),null);
 assert.equal(await read(custody()),null);
 assert.equal(await read(custody(),{...catalog,get:()=>({...entry,settlements:['city']})}),null);
});
test('the proven small Snow Village source cannot open the existing Snow City role',async()=>{
 const s=villageCivicHallSources[1],p={...plot,canonicalId:s.canonicalId,sourceVersion:s.sourceVersion};
 const ports={isCurrent:()=>true,getWorld(){throw Error('must refuse before world read')}};
 assert.equal(await openPlacedSnowCivicHall(ports,{scope},[p],catalog),null);
});
