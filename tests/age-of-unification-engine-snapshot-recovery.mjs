// Actual MobEngine checkpoint recovery and GI2 snapshot transition; controlled progression/storage ports.
import {MobEngine} from '../src/mobs/engine.mjs';
import {getSpecies} from '../src/mobs/species.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createDungeonDefeatSettlement,DUNGEON_DEFEAT_SOURCE} from '../src/age-of-integration/dungeon-defeat-settlement.mjs';
import {restoreDungeonEngine} from '../src/age-of-integration/dungeon-engine-recovery.mjs';
let checks=0;const eq=(a,b)=>{checks++;if(!Object.is(a,b))throw Error(JSON.stringify({checks,a,b}));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player',encounterId='encounter:r5.21',id='fd:v1:-4:-3:2/fd1:f294c6d352b9acb6/'+encounterId+':boss',modelId='shattered-oracle';
const base=getSpecies('troll'),profile={...base,id:modelId,displayName:'Controlled Oracle',render:{...base.render,model:modelId},bonding:{eligible:false},breeding:{eligible:false},riding:{eligible:false},taming:{eligible:false},lifecycle:{replenishes:false,persistence:'transient'}};
const world={volume:()=> 'clear',grounded:()=>true,residentAt:()=>true,revision:()=> 'r1'};
const op='fixture:original-operation',row={id:encounterId,kind:'boss',actorIds:[id]};
const progression={rows:[row],operationId:()=>op,reflect:(s,e,rec,verify)=>({changed:!s.defeatedBosses.includes(e)&&verify(rec),state:{...s,defeatedBosses:[e]}}),restore:(s,lookup,verify)=>{if(s.defeatedBosses.length&&!verify(lookup(op)))throw Error('receipt');return s;}};
let raw,engine;
const settlement=createDungeonDefeatSettlement({scope,progression,resolveDefeat:q=>({...scope,actorId,attemptId:q.attemptId,sourceRevision:'r1',authorized:true,active:true,creative:false,tick:10,encounterId,actors:[engine.get(id)]})});
const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({dungeon:{defeatedBosses:[]}}),validateState:bytes=>!!JSON.parse(bytes).dungeon,plan:settlement.plan};
const run=(kind,request)=>{const t=gameplayTransition(raw,{kind,request},host);if(Object.hasOwn(t,'next'))raw=t.next;return t.result;};
const makeAuthority=view=>({profile:(i,m)=>i===id&&m===modelId?profile:null,authorize:q=>q.id===id&&view.terminal(id,encounterId)===false,restore:row=>row.id===id&&view.terminal(id,encounterId)===false,lifecycle:(_m,next)=>next==='removed'&&view.terminal(id,encounterId)===true});
eq(run('initialize').ok,true);
engine=new MobEngine(world,179,{encounterAuthority:makeAuthority(settlement.recover(raw,host,actorId))});
const cow=engine.spawn('cow',[0,0,0]);eq(typeof cow,'string');const req={id,modelId,center:[-9883.5,-108,10530.5],revision:'r1'};eq(engine.admitEncounter(req),id);
const old=JSON.parse(JSON.stringify(engine.checkpoint()));
eq(engine.damage(id,999),true);eq(engine.get(id).state,'downed');
const q={actorId,source:DUNGEON_DEFEAT_SOURCE,sourceRevision:'r1',attemptId:'boss',expectedRevision:0,evidence:'controlled'};
eq(run('commit',q).ok,true);let count=0,race=false;
const transactions={snapshot:async()=>{count++;const result=run('snapshot');return race&&count===2?{...result,raw:result.raw+' '}:result;}};
const args={world,checkpoint:old,settlement,transactions,host,actorId,makeAuthority};
async function suite(){
 const result=await restoreDungeonEngine(args);eq(result.removed[0],id);eq(result.engine.get(id),undefined);eq(result.engine.get(cow).species.id,'cow');eq(result.engine.checkpoint().next,old.next);eq(result.engine.admitEncounter(req),null);eq(result.revision,1);eq(count,2);eq(old.entities.length,2);
 race=true;count=0;let denied=false;try{await restoreDungeonEngine(args)}catch{denied=true}eq(denied,true);eq(count,2);
 race=false;count=0;const bad={...old,entities:[...old.entities,old.entities[0]]};denied=false;try{await restoreDungeonEngine({...args,checkpoint:bad})}catch{denied=true}eq(denied,true);
 console.log('AU9 actual engine snapshot recovery assertions:',checks);
}
await suite();
