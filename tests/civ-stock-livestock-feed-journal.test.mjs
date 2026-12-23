import assert from 'node:assert/strict';
import test from 'node:test';
import {openGameplayTransactions} from '../src/age-of-integration/gameplay-transactions.mjs';
import {validPrivateCivilizationState} from '../src/age-of-integration/private-roster-adoption.mjs';
import {applyPrivateInventoryDelta,emptyStarterInventory} from '../src/age-of-integration/private-inventory-ports.mjs';
import {livestockFeedItem} from '../src/civilization/rimecroft-feed-stock.mjs';
import {nativeJournalDatabases} from './helpers/duplicative-rpg-native-journal-db.mjs';
import {openStockLivestockFeedJournal} from '../src/age-of-integration/stock-livestock-feed-journal.mjs';

test('stock gameplay transaction owner only debits verified pending exact feed and recovers the committed receipt',async()=>{
 const scope={worldId:'world:179',profileId:'feed-fixture',generation:'v1'};
 const actorId='civ-builder', {indexedDB}=nativeJournalDatabases();
 const initialState=JSON.stringify({settlement:'civ:surface-v1:179:0:0',
   inventory:applyPrivateInventoryDelta(emptyStarterInventory,{itemId:livestockFeedItem.id,playerItemDelta:1},true)});
 const inspector=await openGameplayTransactions({indexedDB,scope,initialState,canInitialize:()=>true,
  readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),validateState:validPrivateCivilizationState,plan:()=>null});
 assert((await inspector.initialize()).ok);
 let pending=false, active=true;
 const request={actorId,source:'livestock:feed-v1',sourceRevision:'roster-7',attemptId:'feed-1',expectedRevision:0,
  evidence:JSON.stringify([Object.values(scope),'cow-1'])};
 const open=()=>openStockLivestockFeedJournal({indexedDB,scope,seed:179,isCurrent:()=>active,
  verifyPending:candidate=>pending&&JSON.stringify(candidate)===JSON.stringify(request),verifyTarget:i=>i.animalId==='cow-1'});
 const owner=await open();
 assert.equal((await owner.commit(request)).reason,'owner-denied');
 assert.equal((await owner.commit({...request,source:'merchant:fake'})).reason,'foreign-feed-request');
 pending=true;
 assert((await owner.commit(request)).ok);
 owner.close();
 const recovered=await open();
 assert.equal((await recovered.recover(request)).receipt.revision,1);
 assert.equal((await recovered.commit(request)).replayed,true);
 const state=JSON.parse((await inspector.read()).state);
 assert.equal(state.inventory.stock[livestockFeedItem.id],undefined);
 assert.equal(state.inventory.revision,2);
 active=false;
 assert.equal(await open(),null);
 recovered.close();inspector.close();
});

test('site-scoped merchant inventory feeds only under the same authenticated site and survives journal reopen',async()=>{
 const merchantSite='civ:surface-v1:179:1:3';
 const scope={worldId:'world:179:'+merchantSite,profileId:'mythwrought-world-ascension-v120',generation:'combined-civ-placement-v1'};
 const actorId='civ-builder',{indexedDB}=nativeJournalDatabases();
 const bought=applyPrivateInventoryDelta(emptyStarterInventory,{itemId:livestockFeedItem.id,playerItemDelta:1},true);
 const initialState=JSON.stringify({settlement:merchantSite,inventory:bought});
 const inspector=await openGameplayTransactions({indexedDB,scope,initialState,canInitialize:()=>true,
  readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),validateState:validPrivateCivilizationState,plan:()=>null});
 assert((await inspector.initialize()).ok);
 let authorized=false;
 const request={actorId,source:'livestock:feed-v1',sourceRevision:'roster-7',attemptId:'site-feed-1',expectedRevision:0,
  evidence:JSON.stringify([Object.values(scope),'cow-1'])};
 const input={indexedDB,scope,seed:179,merchantSite,isCurrent:()=>true,verifyMerchantSite:s=>authorized&&s===merchantSite,
  verifyPending:r=>JSON.stringify(r)===JSON.stringify(request),verifyTarget:i=>i.animalId==='cow-1'};
 assert.equal(await openStockLivestockFeedJournal(input),null);
 authorized=true;
 assert.equal(await openStockLivestockFeedJournal({...input,merchantSite:'civ:surface-v1:179:1:4'}),null);
 const owner=await openStockLivestockFeedJournal(input);
 assert(owner);
 assert((await owner.commit(request)).ok);
 owner.close();
 const cold=await openStockLivestockFeedJournal(input);
 assert.equal((await cold.recover(request)).receipt.revision,1);
 assert((await cold.commit(request)).replayed);
 assert.equal(JSON.parse((await inspector.read()).state).inventory.stock[livestockFeedItem.id],undefined);
 authorized=false;
 assert.equal((await cold.commit({...request,attemptId:'later',expectedRevision:1})).ok,false);
 cold.close();inspector.close();
});

import {rimecroftFeedTerms} from '../src/civilization/rimecroft-feed-commerce.mjs';
import {replayRimecroftFeedInventory} from '../src/age-of-integration/livestock-feed-intent.mjs';
import {openSiteLivestockFeed,rimecroftPendingSites} from '../src/civilization/rimecroft-feed-live.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster,restoreRoster} from '../src/mobs/roster-persistence.mjs';

test('stock venue journal and owned roster apply one real input, refuse outside site and recover a failed primary across reopen',async()=>{
 const site='civ:surface-v1:179:1:3',seed=179;
 const scope={worldId:'world:'+seed+':'+site,profileId:'mythwrought-world-ascension-v120',generation:'combined-civ-placement-v1'};
 const {indexedDB}=nativeJournalDatabases();
 const inventory=applyPrivateInventoryDelta(emptyStarterInventory,{itemId:livestockFeedItem.id,playerItemDelta:1},true);
 const owner=await openGameplayTransactions({indexedDB,scope,initialState:JSON.stringify({settlement:site,inventory,merchantOffer:{terms:rimecroftFeedTerms,placementReference:"controlled-site-registration"}}),
  canInitialize:()=>true,readContext:()=>({...scope,actorId:'civ-builder',mode:'survival',active:true,writable:true}),
  validateState:validPrivateCivilizationState,plan:()=>null});
 assert.equal((await owner.initialize()).ok,true);
 const world={volume:()=> 'clear',grounded:()=>true,lineOfSight:()=>true};
 const engine=new MobEngine(world,seed),cow=engine.spawn('cow',[900,10,2400]);
 assert(cow);
 const initial=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},
  animals:{checkpoint:()=>[[cow,'player']]}});
 const rows=new Map([['primary',initial]]);
 let blockPrimary=false;
 const storage={get length(){return rows.size;},key:i=>[...rows.keys()][i]??null,getItem:k=>rows.get(k)??null,
  setItem(k,v){if(k==='primary'&&blockPrimary)throw Error('blocked');rows.set(k,v);},removeItem:k=>rows.delete(k)};
 const locks={request:(name,{mode},execute)=>execute({name,mode})};
 const validateRoster=raw=>{const m=restoreRoster(raw,world);m.engine.dispose();return true;};
 const args={indexedDB,scope,site,seed,siteCurrent:()=>true,storage,locks,primaryKey:'primary',isCurrent:()=>true,validateRoster};
 const target={animalId:cow,ownerId:'player',position:[900,10,2400],sourceRevision:'actual-world-source'};
 const bound=await openSiteLivestockFeed(args);
 assert.equal(await bound.recover(),'none');
 assert.equal(await bound.feed({...target,position:[0,10,0]},()=>target),'foreign-target');
 assert.equal(await bound.feed(target,()=>null),'stale-feed-target');
 assert.equal((await owner.read()).revision,0);
 blockPrimary=true;
 assert.equal(await bound.feed(target,()=>target),'pending-roster');
 assert.deepEqual(rimecroftPendingSites(storage,seed),[site]);
 assert.equal((await owner.read()).revision,1);
 bound.close();
 blockPrimary=false;
 const cold=await openSiteLivestockFeed(args);
 assert.equal(await cold.recover(),'applied');
 assert.equal(await cold.recover(),'none');
 assert.equal((await owner.read()).revision,1);
 assert.equal(JSON.parse((await owner.read()).state).inventory.stock[livestockFeedItem.id],undefined);
 const m=restoreRoster(storage.getItem('primary'),world);
 assert.equal(m.animals.careState(cow).graze,120000);
 m.engine.dispose();engine.dispose();cold.close();owner.close();
});
