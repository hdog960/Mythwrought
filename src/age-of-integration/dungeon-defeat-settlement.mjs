// AU9/GI2: original FD boss/miniboss reflection in the single canonical Gameplay aggregate.
// The plan builds prospective bytes only. A receipt is authoritative only after GI2 commits.
import {gameplayTransition} from './gameplay-transactions.mjs';
export const DUNGEON_DEFEAT_SOURCE='fd:defeat';
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const hash=s=>{let a=14695981039346656037n,b=7809847782465536322n;for(const c of s){const v=BigInt(c.charCodeAt(0));a=BigInt.asUintN(64,(a^v)*1099511628211n);b=BigInt.asUintN(64,(b^v)*14029467366897019727n);}return a.toString(16).padStart(16,'0')+b.toString(16).padStart(16,'0');};
const claim=operationId=>'fd-defeat:'+hash(operationId);
const scopeKeys=['worldId','profileId','generation'];
export function createDungeonDefeatSettlement({scope,progression,encounters=null,resolveDefeat}={}){
 if(!scope||!scopeKeys.every(k=>typeof scope[k]==='string'&&scope[k])||!Array.isArray(progression?.rows)||typeof progression.reflect!=='function'||typeof progression.restore!=='function'||typeof resolveDefeat!=='function')throw Error('Missing defeat owner');
 const rows=new Map(progression.rows.map(r=>[r.id,r])),operations=new Map(),ordinary=new Map();
 const operation=r=>r.kind==='ordinary'?JSON.stringify([...progression.scope,'member-defeat',r.actorIds[0]]):progression.operationId(r.id);
 if(encounters!==null){
  if(!Array.isArray(encounters.rows)||!Array.isArray(progression.scope)||progression.scope.length!==6)throw Error('Invalid ordinary roster');
  const prefix=progression.scope[3]+'/'+progression.scope[5]+'/';
  for(const row of encounters.rows.filter(r=>r.kind==='ordinary'))for(const m of row.members){
   const actorId=prefix+m.id;if(ordinary.has(actorId)||!m.id.startsWith(row.id+':member:'))throw Error('Duplicate ordinary actor');
   ordinary.set(actorId,Object.freeze({id:row.id,roomId:row.roomId,kind:'ordinary',actorIds:[actorId]}));
  }
 }
 for(const r of [...rows.values(),...ordinary.values()]){const op=operation(r),key=claim(op);if(operations.has(key))throw Error('Defeat claim collision');operations.set(key,r);}
 const plan=(q,raw)=>{
  try{
   if(q.source!==DUNGEON_DEFEAT_SOURCE)return null;
   const b=JSON.parse(raw),v=resolveDefeat(q,raw),r=rows.get(v?.encounterId)??ordinary.get(v?.actors?.[0]?.id);
   if(!r||r.id!==v?.encounterId||!scopeKeys.every(k=>v[k]===scope[k])||v.authorized!==true||v.active!==true||v.creative!==false||v.actorId!==q.actorId||v.attemptId!==q.attemptId||v.sourceRevision!==q.sourceRevision||!Number.isSafeInteger(v.tick)||v.tick<0||
      !Array.isArray(v.actors)||!same(v.actors.map(a=>a.id),r.actorIds)||v.actors.some(a=>a.encounter!==true||a.state!=='downed'||a.health!==0))return null;
   const operationId=operation(r),key=claim(operationId);
   const rec={operationId,encounterId:r.id,status:'committed',outcome:'defeated',actorIds:[...r.actorIds],tick:v.tick,receiptId:'gi2:'+String(q.expectedRevision+1)};
   // The original reflector is pure. This witness is scoped to this prospective plan.
   const change=r.kind==='ordinary'?{changed:b.dungeon?.discovered?.includes(r.roomId)===true,state:b.dungeon}:progression.reflect(b.dungeon,r.id,rec,x=>x===rec);
   if(!change.changed)return null;
   return {claim:key,state:JSON.stringify({...b,dungeon:change.state}),outcome:JSON.stringify({kind:'dungeon-defeat',receipt:rec})};
  }catch{return null;}
 };
 // Read through the existing validated GI2 receipt interface, not caller-supplied flags.
 // Build a read-only terminal view from one immutable committed aggregate snapshot.
 const recover=(raw,host,actorId)=>{
  try{
   if(!scopeKeys.every(k=>host.scope[k]===scope[k]))return null;
   const current=gameplayTransition(raw,{kind:'read'},host).result;
   if(!current.ok)return null;
   const state=JSON.parse(current.state).dungeon,byOperation=new Map(),byActor=new Set(),verifiedRows=new Map();
   let cursor=0;
   do{
    const page=gameplayTransition(raw,{kind:'receiptPage',actorId,afterRevision:cursor,limit:64},host).result;
    if(!page.ok||page.highWater!==current.revision)return null;
    for(const e of page.receipts){
     if(e.request.source!==DUNGEON_DEFEAT_SOURCE)continue;
     const o=JSON.parse(e.outcome),rec=o.receipt,r=operations.get(e.claim);
     // A profile can contain unrelated Dungeon layouts. Ignore their claims.
     if(!r)continue;
     if(o.kind!=='dungeon-defeat'||!rec||rec.operationId!==operation(r)||rec.encounterId!==r.id||
        rec.status!=='committed'||rec.outcome!=='defeated'||!Number.isSafeInteger(rec.tick)||rec.tick<0||rec.receiptId!=='gi2:'+String(e.revision)||!same(rec.actorIds,r.actorIds)||byOperation.has(rec.operationId))return null;
     byOperation.set(rec.operationId,rec);
     verifiedRows.set(e.revision,JSON.stringify(e));
     for(const id of rec.actorIds)byActor.add(id);
    }
    cursor=page.nextRevision;
    if(!page.hasMore)break;
   }while(cursor<current.revision);
   const verified=progression.restore(state,id=>byOperation.get(id),rec=>byOperation.get(rec.operationId)===rec);
   if(verified.defeatedBosses.length!==[...rows.values()].filter(r=>byOperation.has(operation(r))).length)return null;
   for(const r of ordinary.values())if(byOperation.has(operation(r))&&!verified.discovered.includes(r.roomId))return null;
   // Only verified terminal identities may be excluded from an old roster.
   // Keep all ordinary and unrelated encounter rows, serials and capacity intact.
   const reconcileCheckpoint=checkpoint=>{
    if(!checkpoint||!Array.isArray(checkpoint.entities)||checkpoint.entities.length>128)return null;
    const seen=new Set(),removed=[],entities=[];
    for(const row of checkpoint.entities){
     if(!row||typeof row.id!=='string'||seen.has(row.id))return null;
     seen.add(row.id);
     if(byActor.has(row.id)){
      if(row.encounter!==true)return null;
      removed.push(row.id);
     }else entities.push(row);
    }
    return Object.freeze({checkpoint:{...checkpoint,entities},removed:Object.freeze(removed)});
   };
   return Object.freeze({revision:current.revision,state:verified,terminal:(id,encounterId)=>{const r=rows.get(encounterId)??ordinary.get(id);return r?.id===encounterId&&r.actorIds.includes(id)?byActor.has(id):null;},reconcileCheckpoint,verifyReceipt:e=>typeof e?.revision==='number'&&verifiedRows.get(e.revision)===JSON.stringify(e)});
  }catch{return null;}
 };
 return Object.freeze({plan,recover});
}
