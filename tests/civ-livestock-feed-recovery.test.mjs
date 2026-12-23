import {openLeasedFeedRosterRecovery} from '../src/mobs/leased-feed-roster-recovery.mjs';
import {openLeasedLiveMobSession} from '../src/mobs/leased-live-game.mjs';
import {openLivestockFeedPending} from '../src/age-of-integration/livestock-feed-pending.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {applyPrivateInventoryDelta,emptyStarterInventory} from '../src/age-of-integration/private-inventory-ports.mjs';
import {livestockFeedItem} from '../src/civilization/rimecroft-feed-stock.mjs';
import {livestockFeedSource,planLivestockFeedDebit,reconcileLivestockFeed} from '../src/age-of-integration/livestock-feed-intent.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster,restoreRoster} from '../src/mobs/roster-persistence.mjs';

test('real inventory debit and creature care survive either writer interruption without duplication',async()=>{
 const scope={worldId:'world:179',profileId:'fixture',generation:'test'};
 const actorId='civ-builder', owner='test-player';
 const stock=applyPrivateInventoryDelta(emptyStarterInventory,{itemId:livestockFeedItem.id,playerItemDelta:2},true);
 assert.equal(stock.stock[livestockFeedItem.id],2);
 const world={volume:()=> 'clear',grounded:()=>true,lineOfSight:()=>true};
 const engine=new MobEngine(world,179);
 const cow=engine.get(engine.spawn('cow',[0,10,0]));
 assert(cow);
 const before=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},
  animals:{checkpoint:()=>[[cow.id,owner]]}});
 let rosterRaw=before, failWrite=false;
 const request={actorId,attemptId:'fixture-1',expectedRevision:0,source:livestockFeedSource,sourceRevision:'test-roster',
   evidence:JSON.stringify([Object.values(scope),cow.id])};
 const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,
  initialState:JSON.stringify({inventory:stock}),validateState:raw=>typeof raw==='string',
  plan:(q,s)=>planLivestockFeedDebit(q,s,scope,intent=>intent.animalId===cow.id)};
 let aggregate=gameplayTransition(undefined,{kind:'initialize'},host).next;
 const journal={recover:q=>gameplayTransition(aggregate,{kind:'recover',request:q},host).result};
 const nativeStorage={getItem:k=>k==='roster'?rosterRaw:backup,setItem(k,v){if(k==='roster'){if(failWrite)throw Error('interrupted primary');rosterRaw=v;}else backup=v;}};
 let backup=null;
 const roster=openLeasedFeedRosterRecovery({storage:nativeStorage,primaryKey:'roster',scope:Object.values(scope),ownerId:owner,isCurrent:()=>true,validateRoster(raw) {
   const tested=restoreRoster(raw,world);
   assert.equal(tested.animals.careState(cow.id).graze,120000);
   assert.equal(serializeRoster(tested),raw);
   tested.engine.dispose();
   return true;
 }});
 const rows=new Map();
 const storage={getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v),removeItem:k=>rows.delete(k)};
 const locks={request:(_key,_opts,fn)=>fn({name:'test-exclusive-owner'})};
 const resume=(q=request)=>reconcileLivestockFeed({request:q,scope,journal,roster});
 assert.equal(await resume(),'not-debited');
 assert.equal(rosterRaw,before);
 assert.equal(gameplayTransition(aggregate,{kind:'commit',request:{...request,evidence:JSON.stringify([Object.values(scope),'wrong-animal'])}},host).result.reason,'owner-denied');
 const hostJournal={...journal,commit:q=>{
   const step=gameplayTransition(aggregate,{kind:'commit',request:q},host);
   aggregate=step.next;
   // Exact backend committed, but caller did not receive result.
   throw Error('lost commit response');
 }};
 const open=()=>openLivestockFeedPending({scope,storage,locks,journal:hostJournal,roster,isCurrent:()=>true});
 const pending=open();
 assert.equal(await pending.feed(request),'feed-recovery-needed');
 assert(pending.hasPending());
 assert.equal(JSON.parse(JSON.parse(aggregate).state).inventory.stock[livestockFeedItem.id],1);
 failWrite=true;
 assert.equal(await open().recover(),'pending-roster');
 assert(open().hasPending());
 assert.equal(rosterRaw,before);
 failWrite=false;
 assert.equal(await open().recover(),'applied');
 assert.equal(open().hasPending(),false);
 const saved=rosterRaw;
 assert.equal(await resume(),'already-applied');
 assert.equal(rosterRaw,saved);
 assert.equal(gameplayTransition(aggregate,{kind:'commit',request},host).result.replayed,true);
 assert.equal(JSON.parse(JSON.parse(aggregate).state).inventory.stock[livestockFeedItem.id],1);
 assert.equal(await resume({...request,evidence:'[["other","fixture","test"],"x"]'}),'foreign-intent');
});


test('leased creature startup refuses unresolved feed before protected actors or session are loaded',async()=>{
 const calls=[];
 const locks={request:(name,{mode},fn)=>fn({name,mode})};
 await assert.rejects(openLeasedLiveMobSession({locks,storage:{getItem:()=>null},isolated:false,seed:179,
  async loadCanonicalRoster(){calls.push('canonical');return undefined;},
  async recoverFeedBeforeOpen({isHeld,canonicalRoster}){assert(isHeld());assert.equal(canonicalRoster,undefined);calls.push('feed');return false;},
  async loadProtectedCitizens(){calls.push('actors');return [];}
 }),/recovery required/);
 assert.deepEqual(calls,['canonical','feed']);
});
