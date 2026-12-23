import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {openForestTownCandidateReview,inspectForestTownCandidateReview,verifyForestTownCandidateStagePair,matchForestTownStockDescriptor,addHeldForestTownReservations} from '../tools/civilization/forest-town-candidate-receiver.mjs';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {planInitialPrestigeFrontage} from '../tools/civilization/plan-initial-prestige-frontage.mjs';
const site={id:'civ:surface-v1:167826651:-3:-4',classification:'town',biome:'enchanted-forest',center:[-1906,8,-2766],radius:30,minY:3,maxY:9,bearingSamples:21,surfaceMaterials:[403,404,405],waterSamples:0};
const id='r1:farm-barn:enchanted-forest:large:001', version='f832eecbb32a04eeaf92222c3199e81fb1a549216fb604740ec10385edd435a0';
const base={canonicalId:id,biome:'enchanted-forest',category:'farm-barn',size:'large',settlements:[]};
const stock=entry=>({catalog:{get:()=>entry}});
test('Forest Town candidate gate rejects wrong class, biome, generated region, alternate and held lot bounds',async()=>{
 for(const invalid of [{...site,classification:'village'},{...site,biome:'snow'},{...site,id:'civ:surface-v1:167826651:-1:-1'},{...site,center:[0,0,0]}])
  assert.equal(await openForestTownCandidateReview({builder:'not-read',stock:stock(base),site:invalid}),null);
 assert.equal(await openForestTownCandidateReview({builder:'not-read',stock:stock(base),site,alternate:3}),null);
 assert.equal(await openForestTownCandidateReview({builder:'not-read',stock:stock(base),site,heldLots:[[0,0,10,10]]}),null);
});
test('rejects wrong role, size, source ID, occupied/admitted row before any Builder access',async()=>{
 for(const invalid of [{...base,category:'inn'},{...base,size:'medium'},{...base,canonicalId:'wrong'},{...base,sourceVersion:version},{...base,settlements:['town']},{...base,placement:{}}])
 assert.equal(await openForestTownCandidateReview({builder:'not-read',stock:stock(invalid),site}),null);
});
test('forged review cannot satisfy context or the stock detached planner/stage guard',async()=>{
 const fake={scope:{site:site.id,seed:167826651,generator:'mythwrought-world-ascension-v120'},grantsAuthority:false};
 const world=new Proxy({}, {get(){throw Error('world read past fake gate')}});
 assert.equal(inspectForestTownCandidateReview(fake,{world,site}),null);
 assert.equal(verifyForestTownCandidateStagePair(fake,{},'0'.repeat(64)),false);
 const result=await planInitialPrestigeFrontage({site,forestTownCandidate:fake,bounds:{radius:1,maxColumns:1,targetScores:1,maxChecks:1}});
 assert.equal(result.state,'unverified-forest-town-candidate');
});
const builder=process.env.MYTHWROUGHT_PINNED_BUILDER_DIR;
test('exact pending source control stays local and current admitted Briarhall refuses duplicate candidate authority',{skip:builder?false:'Explicit pinned Builder directory unavailable'},async()=>{
 const assets=new URL('../assets/civilization/',import.meta.url),production=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async url=>new Response(await readFile(new URL(new URL(url).pathname.slice(1),assets)))});
 assert.deepEqual(production.catalog.get(id).settlements,['town']);
 assert.equal(await openForestTownCandidateReview({builder,stock:production,site,alternate:1}),null);
 // The original pre-admission gate remains a source-bound control, not a production write.
 const handle=await openForestTownCandidateReview({builder,stock:stock(base),site,alternate:1,heldLots:[[-1921,-2784,-1891,-2748]]});assert(handle);
 assert.deepEqual(handle.source,{canonicalId:id,sourceVersion:version,placementContractSha256:'6cae4b04fdd45ca8526647969a9aae6ea5037beb8836207381f86f92a2064d60',turns:0});
 assert.deepEqual(handle.catalog.get(id).settlements,['town']);assert.equal(handle.admitted,false);assert.equal(handle.grantsAuthority,false);
 assert(!handle.catalog.loadBlueprint(id,{settlement:'village',version}));assert(!handle.catalog.loadBlueprint(id,{settlement:'town',version:'0'.repeat(64)}));
 assert(!handle.catalog.planPlacement(id,{settlement:'town',version,turns:1},()=>{throw Error('wrong turn touched terrain')}));
 assert.deepEqual(production.catalog.get(id).settlements,['town']);
});

test('descriptor selection follows exact center across preceding district refusal, not ordinal index',()=>{
 const older={...site,center:[-1906,8,-2646]},other={...site,center:[-1906,5,-2526]};
 assert.equal(matchForestTownStockDescriptor([older,site,other],site.center).currentAlternate,1);
 const current=matchForestTownStockDescriptor([site,other],site.center);assert.equal(current.currentAlternate,0);assert.deepEqual(current.current,site);
 assert.equal(matchForestTownStockDescriptor([other],site.center).current,null);
 const shiftedY={...site,center:[-1906,9,-2766]};assert.deepEqual(matchForestTownStockDescriptor([shiftedY],site.center).current,shiftedY);
 assert.equal(matchForestTownStockDescriptor([other,other,other,site],site.center).current,null);
});

test('typed held lots add to stock claimed Set without erasing generated owners',()=>{
 const claimed=new Set(['8,9','2,2']);const actual=addHeldForestTownReservations(claimed,[[1,1,3,3]]);
 assert.equal(actual,claimed);assert.deepEqual([...actual].sort(),['1,1','1,2','2,1','2,2','8,9']);
 assert.throws(()=>addHeldForestTownReservations(new Map(),[[1,1,3,3]]));
});
