import assert from 'node:assert/strict';import test from'node:test';import{readFileSync}from'node:fs';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';
import{nativeJournalDatabases}from'./helpers/duplicative-rpg-native-journal-db.mjs';import{openGameplayTransactions}from'../src/age-of-integration/gameplay-transactions.mjs';import{commitSharedLodging,readPrivateCreatureRoster,validPrivateCivilizationState,adoptSharedMerchantOffer}from'../src/age-of-integration/private-roster-adoption.mjs';import{villageCohortPlacementOutcome,villagePlacementStageScope,villagePlacementReceiptReference,villagePlacementReceiptRoute}from'../src/civilization/placement-stage.mjs';import{combinedVillagePlacementScope}from'../src/civilization/service-placement.mjs';import{redwashTerms}from'../src/civilization/redwash-stock-commerce.mjs';import{saltwindGrainStockPolicy}from'../src/age-of-discovery/commerce-settlement.mjs';import{barnProductionForStockPolicy}from'../src/age-of-discovery/commerce-settlement.mjs';
const {placement,paving}=JSON.parse(gunzipSync(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-13/ordinary-desert-six-building-inn-stages.json.gz',import.meta.url)))),identity=villagePlacementStageScope(placement),scope=combinedVillagePlacementScope(identity),sha=x=>createHash('sha256').update(x).digest('hex'),place=villagePlacementReceiptReference(identity,sha(placement)),road=villagePlacementReceiptReference(identity,sha(paving),'road'),actorId='civ-builder';
const binding={placementReference:place,canonicalId:'r1:inn:desert:small:003',sourceVersion:'11266ba0d7921545e0c7caf0a5ed0b17307784a3ae0ad364fb604d0ef85a8152',room:'west-sleeping'};
async function fixture(){
 const{indexedDB}=nativeJournalDatabases(),host={indexedDB,scope,seed:identity.seed,isCurrent:()=>true};
 const owner=await openGameplayTransactions({indexedDB,scope,initialState:JSON.stringify({settlement:identity.site}),canInitialize:()=>true,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),validateState:validPrivateCivilizationState,plan(q,raw){const reference=q.evidence,{claim}=villagePlacementReceiptRoute(reference);return{claim,state:raw,outcome:reference===place?villageCohortPlacementOutcome(reference,placement):road};}});
 assert((await owner.initialize()).ok);
 for(const[i,evidence]of[place,road].entries()){const{source,claim}=villagePlacementReceiptRoute(evidence);assert((await owner.commit({actorId,source,sourceRevision:'0',attemptId:claim,expectedRevision:i,evidence})).ok)}
 owner.close();return host;
}
test('ordinary inn can rent and rest without unrelated merchant, with durable single shared purse',async()=>{
 const host=await fixture(),read=()=>readPrivateCreatureRoster(host),book=()=>commitSharedLodging({...host,readSiteAction:()=>({binding,sourceRevision:4})});
 const first=await book();assert(first.ok,JSON.stringify(first));let s=await read();assert(s.ok);assert.equal(s.lodgingWallet,880);assert.equal(s.lodging.funds,120);assert.equal(s.merchantOffer,undefined);assert.equal((await book()).ok,false);
 const wrong=await commitSharedLodging({...host,rest:true,readSiteAction:()=>({binding:{...binding,room:'south-sleeping'},sourceRevision:4})});assert.equal(wrong.ok,false);
 const used=await commitSharedLodging({...host,rest:true,readSiteAction:()=>({binding,sourceRevision:4})});assert(used.ok,JSON.stringify(used));s=await read();assert(s.ok);assert.equal(s.lodgingWallet,880);assert.deepEqual(s.lodging,{funds:120,stay:null});assert.equal((await commitSharedLodging({...host,rest:true,readSiteAction:()=>({binding,sourceRevision:4})})).ok,false);
 const prod=barnProductionForStockPolicy(saltwindGrainStockPolicy),terms={...redwashTerms,merchantId:prod.canonicalId,placementVersion:'62f4d20c7d167e1000331b68c227dca707a8a03af9fc05af2cdc9cca864298be',itemId:prod.itemId,stockPolicyRevision:saltwindGrainStockPolicy,stockCapacity:prod.capacity,stock:0,catalogRevision:'civ:saltwind:wares-v1',valuationRevision:'adventure:ad5:saltwind-v1'};
 const adopted=await adoptSharedMerchantOffer({...host,terms,placementReference:place,readCounter:()=>({canonicalId:terms.merchantId,sourceVersion:terms.placementVersion,sourceRevision:5})});assert(adopted.ok,JSON.stringify(adopted));s=await read();assert(s.ok,JSON.stringify(s));assert.equal(s.lodgingWallet,undefined);assert.equal(s.merchantAccount.wallet,880);assert.equal(s.merchantAccount.stock,0);
});

test('inn-only purse cannot be topped up, duplicated, or used across a different room binding',async()=>{
 const host=await fixture(),read=()=>readPrivateCreatureRoster(host);
 for(let n=0;n<8;n++){
   const b=await commitSharedLodging({...host,readSiteAction:()=>({binding,sourceRevision:4+n})});assert(b.ok,JSON.stringify(b));
   const r=await commitSharedLodging({...host,rest:true,readSiteAction:()=>({binding,sourceRevision:4+n})});assert(r.ok,JSON.stringify(r));
 }
 const state=await read();assert(state.ok);assert.equal(state.lodgingWallet,40);assert.equal(state.lodging.funds,960);
 const ninth=await commitSharedLodging({...host,readSiteAction:()=>({binding,sourceRevision:12})});assert.equal(ninth.ok,false);
 assert.equal(validPrivateCivilizationState(JSON.stringify({settlement:identity.site,lodging:{funds:960,stay:null},lodgingWallet:1000})),false);
 assert.equal(validPrivateCivilizationState(JSON.stringify({settlement:identity.site,lodging:{funds:960,stay:null},lodgingWallet:40,adventure:{pendingTrade:null}})),false);
});
