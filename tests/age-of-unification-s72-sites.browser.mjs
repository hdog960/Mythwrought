import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {loadExploration,mapStorageKey} from '../src/exploration-map.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {createContinuityCodec} from '../src/age-of-ancients/portable-continuity.mjs';
import {knownLifecycle,blessingPolicy} from '../src/age-of-ancients/blessing-policy.mjs';
import {createCanonicalAncientsRoutes} from '../src/age-of-integration/canonical-ancients-routes.mjs';
import {composeNaturalSiteAdmission,openCommittedNaturalSite,SITE_SOURCE} from '../src/age-of-integration/durable-natural-sites.mjs';
import {inspectCanonicalAncientStatues} from '../src/age-of-integration/canonical-ancients-physical-projection.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1000));};
 let scope={worldId:'s72-site-'+crypto.randomUUID(),profileId:'fixture',generation:'g1'},actorId='actor',worldKey='seed179-fixture',sourceCommit='e68d0655c81c164b7517988c965d2802b85d9c6c',ps={worldKey,actorId},codec=createContinuityCodec();
 const terrain=new VoxelWorld(179),epoch=createMobSourceRevision(terrain),key=mapStorageKey(179),saved=JSON.stringify(terrain.save()),initialHistory=JSON.stringify({version:1,seed:179,cellSize:4,cells:['0,0']});
 if(localStorage.getItem(key)!==null)throw Error('fixture map exists');localStorage.setItem(key,initialHistory);
 const request={slug:'warrior',x:2176,z:1216,turn:1},second={slug:'scholar',x:6592,z:9952,turn:2},identity=knownLifecycle.create(worldKey,'warrior',[2176,9,1216]).identity;
 let w,projection,rev=0,policy={},protectedClear=true,history=true,obs,prior,allowCarry=false,aborts=0;
 const initial=JSON.stringify({ancientsEncoded:codec.encode({version:1,...ps,records:[],blessings:blessingPolicy.initial(worldKey)},ps),naturalSites:[],inventory:{stock:{clay:3}},health:19});
 const ports=()=>{
  const anc=createCanonicalAncientsRoutes({scope,worldKey,actorId,readObservation:()=>obs,verifyObservation:x=>x.identity===identity&&projection?.isCurrent()===true,verifyDelivery:()=>false,verifyRemoval:()=>true});
  return composeNaturalSiteAdmission({ports:{base:{scope,initialState:initial,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:anc.validate},routes:anc.routes,lease:()=>true,verifyAllWriters:()=>true,health:{authorizeReserve:()=>false,authorizeClear:()=>false},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}},lineage:{keyRange:IDBKeyRange,authorize:f=>f.previousGeneration===null?f.expectedRevision===0:allowCarry===true&&f.prior===prior&&f.expectedRevision===rev&&f.scope.generation==='g2'}},terrain,worldKey,actorId,sourceCommit,storage:localStorage,isCurrent:()=>true,verifyExploration:f=>f.raw===localStorage.getItem(key),verifyProtectedClearance:()=>protectedClear,authorizeAdmission:()=>policy});
 };
 const open=()=>openExclusiveGameplayWorld({locks:navigator.locks,indexedDB,ports:ports()});
 const snap=async()=>{const s=await w.transactions.snapshot();eq(s.ok,true);eq(s.revision,rev);return s;};
 const inspect=()=>openCommittedNaturalSite({world:w,terrain,worldKey,actorId,sourceCommit,storage:localStorage,identity,isCurrent:()=>true,verifyHistory:f=>history&&f.receipt.request.evidence.includes('warrior'),verifyProtectedClearance:()=>protectedClear,verifyCommittedRevision:f=>f.revision===rev});
 const make=(r,id)=>({actorId,source:SITE_SOURCE,sourceRevision:'terrain:'+epoch(),attemptId:id,expectedRevision:rev,evidence:JSON.stringify({request:r,history:localStorage.getItem(key)})});
 const state=s=>JSON.parse(JSON.parse(s.raw).state);
 try{
 w=await open();eq((await w.transactions.activateLineage({expectedRevision:0})).ok,true);eq((await w.transactions.initialize()).ok,true);
 const baseline=await snap(),q=make(request,'admission');eq((await w.transactions.commit(q)).ok,false);eq((await snap()).raw,baseline.raw);
 policy=true;protectedClear=false;eq((await w.transactions.commit(q)).ok,false);protectedClear=true;eq((await snap()).raw,baseline.raw);
 const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const r=put.apply(this,args);if(this.name===GAMEPLAY_STORE){aborts++;this.transaction.abort();}return r;};
 try{let denied=false;try{await w.transactions.commit(q);}catch{denied=true;}eq(denied,true);}finally{IDBObjectStore.prototype.put=put;}
 eq(aborts,1);eq((await snap()).raw,baseline.raw);eq((await w.transactions.recover(q)).reason,'not-committed');
 const r=await w.transactions.commit(q);eq(r.ok,true);rev++;const admitted=await snap();eq(state(admitted).naturalSites.length,1);eq(state(admitted).naturalSites[0].identity,identity);eq(codec.decode(state(admitted).ancientsEncoded,ps).records,[]);
 projection=await inspect();eq(!!projection,true);const cell=projection.site.cell;eq(projection.terrain.get(cell[0],cell[1]-1,cell[2]),BLOCK.STONE);eq(terrain.get(cell[0],cell[1]-1,cell[2]),BLOCK.AIR);
 const map=loadExploration(localStorage,179);eq(map.admitCell(Math.floor(cell[0]/4),Math.floor(cell[2]/4)),true);eq(map.admitCell(Math.floor(second.x/4),Math.floor(second.z/4)),true);eq(map.flush(),true);const grown=localStorage.getItem(key);
 eq(projection.isCurrent(),false);projection.close();projection=await inspect();eq(!!projection,true);eq(projection.site,state(admitted).naturalSites[0]);eq((await w.transactions.commit(make(second,'explored'))).ok,false);eq((await w.transactions.commit(make(request,'duplicate'))).ok,false);
 // Real discovery and tombstone are separate from placement admission.
 async function action(kind,recordRevision){const q={actorId,source:'ancients:'+kind,sourceRevision:'terrain:'+epoch(),attemptId:kind,expectedRevision:rev,evidence:''};obs={...scope,...ps,kind,identity,attemptId:q.attemptId,sourceRevision:q.sourceRevision,shrineRevision:recordRevision,physicalVisit:true,naturalObservation:true};const r=await w.transactions.commit(q);eq(r.ok,true);rev++;return r;}
 await action('discover',0);projection.close();projection=await inspect();eq(!!projection,true);await action('destroy',1);projection.close();projection=await inspect();eq(!!projection,true);
 const old=await snap();prior=old.raw;eq(state(old).naturalSites.length,1);eq(codec.decode(state(old).ancientsEncoded,ps).records[0].destroyed,true);eq(JSON.stringify(terrain.save()),saved);
 projection.close();await w.close();scope={...scope,generation:'g2'};w=await open();eq((await w.transactions.activateLineage({previousGeneration:'g1',expectedRevision:rev})).reason,'lineage-denied');allowCarry=true;
 eq((await w.transactions.activateLineage({previousGeneration:'g1',expectedRevision:rev})).ok,true);
 const carried=await snap();eq(state(carried),state(old));eq(JSON.parse(carried.raw).receipts,JSON.parse(old.raw).receipts);eq((await w.transactions.recover(q)).receipt,r.receipt);
 projection=await inspect();eq(!!projection,true);eq(projection.site.admissionGeneration,'g1');const tomb=await inspectCanonicalAncientStatues({world:w,worldKey,actorId,identities:[identity],isCurrent:()=>true});eq(tomb.statues[0].suppressStatue,true);
 history=false;eq(projection.isCurrent(),false);eq(await inspect(),null);history=true;projection.close();
 localStorage.setItem(key,JSON.stringify({version:1,seed:179,cellSize:4,cells:[]}));eq(await inspect(),null);localStorage.setItem(key,grown);projection=await inspect();eq(!!projection,true);
 const original=terrain.get(...cell);eq(terrain.set(...cell,BLOCK.STONE),true);eq(projection.isCurrent(),false);eq(await inspect(),null);eq(terrain.set(...cell,original),true);eq(JSON.stringify(terrain.save()),saved);
 projection.close();await w.close();scope={...scope,generation:'g1'};w=await open();eq((await w.transactions.snapshot()).reason,'lineage-inactive');await w.close();
 return {assertions:n,actualAdmissionReceipts:1,actualAborts:aborts,actualGenerationCarry:true,oldWriterDenied:true,exactHistoryReceipt:true,exploredHistoryGrowth:true,historyRollbackDenied:true,permanentTombstone:true,terrainEditDenied:true,terrainSaveUnchanged:true,revision:rev};
 }finally{projection?.close();await w?.close();localStorage.removeItem(key);}
}
