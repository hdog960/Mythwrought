import assert from 'node:assert/strict';
import test from 'node:test';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {applyPrivateInventoryDelta,emptyStarterInventory} from '../src/age-of-integration/private-inventory-ports.mjs';
import {livestockFeedSource,planLivestockFeedDebit,reconcileLivestockFeed} from '../src/age-of-integration/livestock-feed-intent.mjs';
import {hasLivestockFeedPending,livestockFeedPendingPrefix,openLivestockFeedPending} from '../src/age-of-integration/livestock-feed-pending.mjs';
import {adoptOrdinaryCreatureRoster} from '../src/age-of-integration/ordinary-roster-adoption.mjs';
import {recoverRimecroftSiteFeeds,rimecroftFeedSiteAt,rimecroftVenueFor} from '../src/civilization/rimecroft-feed-receiving.mjs';
import {livestockFeedItem} from '../src/civilization/rimecroft-feed-stock.mjs';
import {mountainV8Storage} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {openLeasedFeedRosterRecovery} from '../src/mobs/leased-feed-roster-recovery.mjs';
import {draftLivestockFeedRoster} from '../src/mobs/livestock-feed-roster-draft.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {restoreRoster,serializeRoster} from '../src/mobs/roster-persistence.mjs';

const seed=1417612859, owner='player';
const siteScope=site=>({worldId:'world:'+seed+':'+site,profileId:'mythwrought-world-ascension-v120',generation:'combined-civ-placement-v1'});

test('target position picks the one loaded venue that owns its region, never another site',()=>{
  assert.equal(rimecroftFeedSiteAt(seed,[-4140.5,10,-393.5]),'civ:surface-v1:'+seed+':-6:-1');
  assert.equal(rimecroftFeedSiteAt(seed,[-4100,18,-840]),'civ:surface-v1:'+seed+':-6:-2');
  assert.equal(rimecroftFeedSiteAt(seed,[1,2]),null);
  const a={site:'civ:surface-v1:'+seed+':-6:-1'},b={site:'civ:surface-v1:'+seed+':3:4'};
  assert.equal(rimecroftVenueFor([b,a],seed,[-4140,10,-393]),a);
  assert.equal(rimecroftVenueFor([b,a],seed,[3*768+5,10,4*768+5]),b);
  assert.equal(rimecroftVenueFor([a,b],seed,[-4100,18,-840]),null,'no venue in the animal region');
  assert.equal(rimecroftVenueFor([a,{...a}],seed,[-4140,10,-393]),null,'two owners for one site refuse');
});

test('pending sites settle one at a time in a fixed order and stop at the first that does not settle',async()=>{
  const calls=[];
  const feeds={s1:'applied',s2:'pending-roster',s3:'none'};
  const open=site=>({recover:async()=>{calls.push('recover:'+site);return feeds[site];},close:()=>calls.push('close:'+site)});
  const r=await recoverRimecroftSiteFeeds({sites:['s3','s1','s2','s1'],open,isCurrent:()=>true});
  assert.deepEqual(r,{ok:false,reason:'pending-roster',site:'s2',results:[{site:'s1',result:'applied'},{site:'s2',result:'pending-roster'}]});
  assert.deepEqual(calls,['recover:s1','close:s1','recover:s2','close:s2'],'s3 is never opened after s2 fails');
  assert.deepEqual(await recoverRimecroftSiteFeeds({sites:[],open,isCurrent:()=>true}),{ok:true,results:[]});
  assert.equal((await recoverRimecroftSiteFeeds({sites:['s1'],open:()=>null,isCurrent:()=>true})).reason,'site-feed-unavailable');
  assert.equal((await recoverRimecroftSiteFeeds({sites:['s1'],open:()=>{throw Error('x');},isCurrent:()=>true})).reason,'feed-recovery-needed');
  let held=true;
  const lose=site=>({recover:async()=>{held=false;return 'applied';},close(){}});
  assert.equal((await recoverRimecroftSiteFeeds({sites:['s1','s3'],open:lose,isCurrent:()=>held})).reason,'stale-feed-owner');
});

test('two independently scoped site journals each debit once and both land on the same leased roster',async()=>{
  const world={volume:()=> 'clear',grounded:()=>true,lineOfSight:()=>true};
  const engine=new MobEngine(world,seed);
  const cowA=engine.get(engine.spawn('cow',[0,10,0])),cowB=engine.get(engine.spawn('horse',[4,10,0]));
  let roster=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},
    animals:{checkpoint:()=>[[cowA.id,owner],[cowB.id,owner]]}});
  engine.dispose();
  let backup=null;
  const native={getItem:k=>k==='roster'?roster:backup,setItem(k,v){if(k==='roster')roster=v;else backup=v;}};
  const rows=new Map();
  const storage={get length(){return rows.size;},key:i=>[...rows.keys()][i]??null,getItem:k=>rows.get(k)??null,
    setItem:(k,v)=>rows.set(k,v),removeItem:k=>rows.delete(k)};
  const locks={request:(_k,_o,fn)=>fn({name:'exclusive'})};
  const sites={};
  for(const [name,animal] of [['civ:surface-v1:'+seed+':-6:-1',cowA],['civ:surface-v1:'+seed+':3:4',cowB]]){
    const scope=siteScope(name),actorId='civ-builder';
    const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,
      initialState:JSON.stringify({inventory:applyPrivateInventoryDelta(emptyStarterInventory,{itemId:livestockFeedItem.id,playerItemDelta:1},true)}),
      validateState:raw=>typeof raw==='string',plan:(q,s)=>planLivestockFeedDebit(q,s,scope,i=>i.animalId===animal.id)};
    const site={scope,host,animal,aggregate:gameplayTransition(undefined,{kind:'initialize'},host).next};
    site.journal={recover:q=>gameplayTransition(site.aggregate,{kind:'recover',request:q},host).result,
      commit:q=>{site.aggregate=gameplayTransition(site.aggregate,{kind:'commit',request:q},host).next;throw Error('lost commit response');}};
    site.roster=openLeasedFeedRosterRecovery({storage:native,primaryKey:'roster',scope:Object.values(scope),ownerId:owner,isCurrent:()=>true,
      validateRoster:raw=>{const r=restoreRoster(raw,world);r.engine.dispose();return true;}});
    site.request={actorId,attemptId:'feed-'+name.split(':').slice(-2).join('_'),expectedRevision:0,source:livestockFeedSource,
      sourceRevision:'r1',evidence:JSON.stringify([Object.values(scope),animal.id])};
    site.open=()=>openLivestockFeedPending({scope,storage,locks,journal:site.journal,roster:site.roster,isCurrent:()=>true});
    site.stock=()=>JSON.parse(JSON.parse(site.aggregate).state).inventory.stock[livestockFeedItem.id];
    sites[name]=site;
    assert.equal(await site.open().feed(site.request),'feed-recovery-needed','debit committed, response lost');
  }
  assert(hasLivestockFeedPending(storage));
  const names=Object.keys(sites);
  const open=site=>{const pending=sites[site].open();return {recover:()=>pending.recover(),close(){}};};
  const r=await recoverRimecroftSiteFeeds({sites:names,open,isCurrent:()=>true});
  assert.equal(r.ok,true);assert.deepEqual(r.results.map(x=>x.result),['applied','applied']);
  assert.equal(hasLivestockFeedPending(storage),false);
  for(const site of Object.values(sites))assert.equal(site.stock(),undefined,'exactly one unit debited per site');
  const state=JSON.parse(JSON.parse(roster).payload);
  for(const site of Object.values(sites))assert(state.livestockCare.some(([id,g])=>id===site.animal.id&&g===120000));
  assert.deepEqual(state.livestockFeedReceipt.scope,Object.values(sites[names[1]].scope));
  const settled=roster;
  assert.deepEqual((await recoverRimecroftSiteFeeds({sites:names,open,isCurrent:()=>true})).results.map(x=>x.result),['none','none'],'nothing left to recover');
  assert.equal(roster,settled);
  // A stale replay of the first site after the second replaced the marker never re-applies care or debits again.
  const first=sites[names[0]];
  assert.notEqual(await reconcileLivestockFeed({request:first.request,scope:first.scope,journal:first.journal,roster:first.roster}),'applied');
  assert.equal(roster,settled);
  assert.equal(gameplayTransition(first.aggregate,{kind:'commit',request:first.request},first.host).result.replayed,true);
});

test('feed marker: same site compares revisions; another site is replaced; malformed refuses',()=>{
  const world={volume:()=> 'clear',grounded:()=>true,lineOfSight:()=>true};
  const engine=new MobEngine(world,seed);const cow=engine.get(engine.spawn('cow',[0,10,0]));
  const base=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[[cow.id,owner]]}});
  engine.dispose();
  const withMarker=marker=>{const env=JSON.parse(base),p=JSON.parse(env.payload);p.livestockFeedReceipt=marker;
    const payload=JSON.stringify(p);return JSON.stringify({...env,payload,checksum:restoreChecksum(payload)});};
  const here=Object.values(siteScope('civ:surface-v1:'+seed+':-6:-1')),there=Object.values(siteScope('civ:surface-v1:'+seed+':3:4'));
  const intent={scope:here,animalId:cow.id,attemptId:'feed-new'};
  const other=draftLivestockFeedRoster(withMarker({scope:there,revision:9,attemptId:'feed-old'}),{intent,receiptRevision:2},here,owner);
  assert(other&&!other.alreadyApplied);
  assert.deepEqual(JSON.parse(JSON.parse(other.raw).payload).livestockFeedReceipt,{scope:here,revision:2,attemptId:'feed-new'});
  assert.equal(draftLivestockFeedRoster(withMarker({scope:here,revision:3,attemptId:'feed-x'}),{intent,receiptRevision:2},here,owner),null);
  assert.equal(draftLivestockFeedRoster(withMarker({scope:here,revision:2,attemptId:'feed-new'}),{intent,receiptRevision:2},here,owner).alreadyApplied,true);
  assert.equal(draftLivestockFeedRoster(withMarker({scope:here,revision:2,attemptId:'feed-other'}),{intent,receiptRevision:2},here,owner),null);
  assert.equal(draftLivestockFeedRoster(withMarker({scope:['bad'],revision:1,attemptId:'a'}),{intent,receiptRevision:2},here,owner),null);
});

test('canonical roster adoption refuses while any site feed is pending, raw or isolated storage',async()=>{
  for(const isolated of [false,true]){
    const rows=new Map(),raw={get length(){return rows.size;},key:i=>[...rows.keys()][i]??null,getItem:k=>rows.get(k)??null,
      setItem:(k,v)=>rows.set(k,v),removeItem:k=>rows.delete(k)};
    (isolated?mountainV8Storage(raw):raw).setItem(livestockFeedPendingPrefix+'["w","p","g"]','{}');
    const world={seed,base:{generationProfile:{generator:'mythwrought-world-ascension-v120'}}};
    const result=await adoptOrdinaryCreatureRoster({indexedDB:null,world,storage:raw,isCurrent:()=>true,
      writer:{isCurrent:()=>true,get session(){throw Error('adoption must stop before touching the writer');}}});
    assert.deepEqual(result,{ok:false,state:'livestock-feed-pending'});
  }
});

import {saveFingerprint as restoreChecksum} from '../src/persistence.mjs';
