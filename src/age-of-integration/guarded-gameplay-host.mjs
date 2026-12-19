// AU2: one guarded GI2 port for an explicitly leased world. No new store or live mount.
import {openGameplayTransactions} from './gameplay-transactions.mjs';
import {createHealthReservationHost} from './health-reservation.mjs';
import {createUnifiedPendingGuard} from './unified-pending-guard.mjs';
import {religionPendingPlans} from '../age-of-divinity/pending-plans.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);
const pending=s=>[s.healthPending,s.adventure?.pendingTrade,s.divinityPending].filter(x=>x!=null).length;
export function createGuardedGameplayHost({base,lease,verifyAllWriters,routes,health,adventure,divinity,rosterOwner=null,rosterRoutes=[],lineage=undefined,additionalCommitGuard=undefined}={}){
 if(!base||!['worldId','profileId','generation'].every(k=>id(base.scope?.[k]))||Object.keys(base.scope).length!==3||
 ![base.readContext,base.canInitialize,base.validateState,lease,verifyAllWriters,health?.authorizeReserve,health?.authorizeClear,adventure?.authorize,adventure?.route,adventure?.headroom,divinity?.authorize,divinity?.headroom].every(f=>typeof f==='function')||!divinity.owner||!Array.isArray(routes)||!routes.length)throw Error('Missing canonical owner ports');
 if(additionalCommitGuard!==undefined&&typeof additionalCommitGuard!=='function')throw Error('Invalid additional commit guard');
 if(lineage!==undefined&&(!lineage||typeof lineage.keyRange?.bound!=='function'||typeof lineage.authorize!=='function'))throw Error('Missing lineage authority');
 const scope=Object.freeze({...base.scope}),routeMap=new Map();
 for(const entry of routes){if(!id(entry?.source)||typeof entry.plan!=='function'||routeMap.has(entry.source)||['health:reserve','health:clear'].includes(entry.source))throw Error('Invalid or duplicate route');routeMap.set(entry.source,entry.plan);}
 if(rosterOwner!==null&&(!['guard','isCurrent','readRoster','validateRoster','migrationPlan'].every(k=>typeof rosterOwner[k]==='function')||!Array.isArray(rosterRoutes)||new Set(rosterRoutes).size!==rosterRoutes.length||rosterRoutes.some(s=>!routeMap.has(s)||s==='mob:adopt-legacy-roster')||routeMap.has('mob:adopt-legacy-roster')))throw Error('Invalid roster owner routes');
 if(rosterOwner!==null)routeMap.set('mob:adopt-legacy-roster',rosterOwner.migrationPlan);
 const permittedRosterRoutes=new Set(['mob:adopt-legacy-roster',...rosterRoutes]);
 let retired=false;
 const current=()=>{if(retired)return false;try{if(lease(scope)===true&&verifyAllWriters(scope)===true&&(rosterOwner===null||rosterOwner.isCurrent()===true))return true;}catch{}retired=true;return false;};
 const readContext=()=>{if(!current())return null;const ctx=base.readContext();return current()?ctx:null;};
 const validateState=raw=>{try{return base.validateState(raw)===true&&pending(JSON.parse(raw))<=1&&(rosterOwner===null||Object.hasOwn(JSON.parse(raw),'roster')&&(rosterOwner.readRoster(raw)===null||rosterOwner.validateRoster(rosterOwner.readRoster(raw))===true));}catch{return false;}};
 const canInitialize=()=>{try{return current()&&base.canInitialize()===true&&validateState(base.initialState)&&pending(JSON.parse(base.initialState))===0&&(rosterOwner===null||rosterOwner.readRoster(base.initialState)===null)&&current();}catch{return false;}};
 const healthHost=createHealthReservationHost({plan:(q,raw)=>{if(!current())return null;const f=routeMap.get(q.source);const plan=f?f(q,raw):null;return current()?plan:null;},authorizeReserve:health.authorizeReserve,authorizeClear:health.authorizeClear});
 const guard=createUnifiedPendingGuard({healthGuard:healthHost.commitGuard,authorizeAdventure:adventure.authorize,adventureRoute:adventure.route,adventureHeadroom:adventure.headroom,authorizeDivinity:divinity.authorize,divinityHeadroom:divinity.headroom,divinityOwner:divinity.owner,pendingPlans:religionPendingPlans});
 const host=Object.freeze({scope,readContext,canInitialize,initialState:base.initialState,validateState,
 plan:(q,raw)=>{if(!current())return null;const p=healthHost.plan(q,raw);return current()?p:null;},
 commitGuard:(before,after,q)=>{try{return current()&&guard(before,after,q)===true&&(additionalCommitGuard===undefined||additionalCommitGuard(before,after,q)===true)&&(rosterOwner===null||((rosterOwner.readRoster(JSON.parse(before).state)===rosterOwner.readRoster(JSON.parse(after).state)||permittedRosterRoutes.has(q?.source))&&rosterOwner.guard(before,after,q)===true))&&current();}catch{return false;}},
 ...(base.receiptConsumers===undefined?{}:{receiptConsumers:Object.freeze([...base.receiptConsumers]),verifyAcknowledgment:(a,raw)=>current()&&base.verifyAcknowledgment?.(a,raw)===true&&current()})});
 return Object.freeze({host,isCurrent:current,retire(){retired=true;},async open(indexedDB){if(!current())throw Error('Owner lease unavailable');const tx=await openGameplayTransactions({...host,indexedDB,...(lineage===undefined?{}:{lineage:{keyRange:lineage.keyRange,authorize:facts=>current()&&lineage.authorize(facts)===true&&current()}})});if(!current()){tx.close();throw Error('Owner lease lost');}return tx;}});
}
