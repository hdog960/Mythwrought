import {createRosterOwner,fenceCanonicalRosterHost} from '../src/age-of-integration/canonical-roster-owner.mjs';
import {saveFingerprint} from '../src/persistence.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createGuardedGameplayHost} from '../src/age-of-integration/guarded-gameplay-host.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player',id1='mob-1-1',id2='mob-1-2';
const original={engine:{seed:1,next:2,entities:[{id:id1,species:'goblin',origin:[1,1,1],health:8},{id:id2,species:'zombie',origin:[2,1,1],health:8}]},companions:{capacity:2,slots:[]},tamed:[]};
const encode=data=>{const payload=JSON.stringify(data);return JSON.stringify({schema:1,payload,checksum:saveFingerprint(payload)});};
const bytes=encode(original);
const mutate=fn=>{const data=JSON.parse(JSON.stringify(original));fn(data);return encode(data);};
function fixture({legacy=bytes,authorized=true,lease=true,all=true,validate=true}={}){
 let currentLegacy=legacy,enabled=lease;
 const owner=createRosterOwner({scope,validateRestored:()=>validate,readLegacy:()=>currentLegacy,verifyLegacy:()=>authorized,lease:()=>enabled,verifyAllWriters:()=>all});
 const base={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({health:{healthRevision:'initial'},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,roster:null,protected:7}),validateState:raw=>JSON.parse(raw).protected===7};
 let proposed=null;
 const host=fenceCanonicalRosterHost(createGuardedGameplayHost({base,lease:()=>true,verifyAllWriters:()=>true,routes:[{source:'mob:adopt-legacy-roster',plan:owner.migrationPlan},{source:'mob:fixture-successor',plan:(q,raw)=>({claim:'fixture:'+q.attemptId,state:owner.replaceRoster(raw,proposed),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}}).host,owner);
 let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
 const act=(source,attemptId,expectedRevision)=>{const step=gameplayTransition(raw,{kind:'commit',request:{actorId,source,sourceRevision:'legacy-r1',attemptId,expectedRevision,evidence:'controlled-owner'}},host);if(Object.hasOwn(step,'next'))raw=step.next;return step.result;};
 return {owner,raw:()=>raw,act,adopt:()=>act('mob:adopt-legacy-roster','adopt',0),update:(bytes,attemptId,rev)=>{proposed=bytes;return act('mob:fixture-successor',attemptId,rev);},revoke:()=>enabled=false,setLegacy:x=>currentLegacy=x};
}
const f=fixture();eq(f.owner.validateRoster(bytes),true);eq(f.adopt().ok,true);eq(f.owner.readRoster(JSON.parse(f.raw()).state),bytes);eq(f.adopt().replayed,true);eq(f.act('mob:adopt-legacy-roster','again',1).reason,'owner-denied');
const removed=mutate(x=>x.engine.entities=x.engine.entities.filter(e=>e.id!==id1));eq(f.update(removed,'remove',1).ok,true);const saved=f.raw();eq(f.update(bytes,'resurrect',2).reason,'commit-guard-denied');eq(f.raw(),saved);
eq(f.update(mutate(x=>{x.engine.entities=x.engine.entities.filter(e=>e.id!==id1);x.engine.next=1;}),'counter',2).ok,false);eq(f.update(mutate(x=>{x.engine.entities=x.engine.entities.filter(e=>e.id!==id1);x.engine.entities[0].origin=[9,1,1];}),'origin',2).reason,'commit-guard-denied');
eq(f.update(null,'erase',2).reason,'commit-guard-denied');eq(f.raw(),saved);
const next=mutate(x=>{x.engine.entities=x.engine.entities.filter(e=>e.id!==id1);x.engine.next=3;x.engine.entities.push({id:'mob-1-3',species:'goblin',origin:[3,1,1],health:8});});eq(f.update(next,'new',2).ok,true);
for(const legacy of [null,'broken',JSON.stringify({...JSON.parse(bytes),checksum:'bad'}),mutate(x=>x.engine.entities.push(x.engine.entities[0])),mutate(x=>x.engine.next=-1),mutate(x=>x.engine.seed=1.5),'x'.repeat(64001)]){const a=fixture({legacy}),prior=a.raw();eq(a.adopt().reason,'owner-denied');eq(a.raw(),prior);}
for(const opt of [{authorized:false},{lease:false},{all:false},{validate:false}]){const a=fixture(opt);eq(a.adopt().ok,false);}
const a=fixture();eq(a.update(bytes,'unauthorized-adoption',0).reason,'commit-guard-denied');eq(a.adopt().ok,true);
const final=f.raw();f.revoke();eq(f.owner.isCurrent(),false);eq(f.update(removed,'lost',3).ok,false);eq(f.raw(),final);
console.log('AU2 canonical roster assertions:',n);
