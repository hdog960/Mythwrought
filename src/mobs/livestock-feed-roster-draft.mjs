import {saveFingerprint} from '../persistence.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(x);

// Pure draft, isolated until the live roster owner can carry the marker
// through every Save. Its host must exclusively own the primary and validate
// these bytes through restoreRoster before replacing it.
export function draftLivestockFeedRoster(raw,{intent,receiptRevision},scope,ownerId){
  try{
    if(typeof raw!=='string'||raw.length>256000||!id(ownerId)||!Array.isArray(scope)||scope.length!==3||
       !scope.every(id)||!same(scope,intent?.scope)||!id(intent.attemptId)||!id(intent.animalId)||
       !Number.isSafeInteger(receiptRevision)||receiptRevision<1)return null;
    const envelope=JSON.parse(raw);
    if(envelope.schema!==1||typeof envelope.payload!=='string'||saveFingerprint(envelope.payload)!==envelope.checksum)return null;
    const state=JSON.parse(envelope.payload), marker=state.livestockFeedReceipt;
    if(marker!==undefined&&(!Array.isArray(marker.scope)||marker.scope.length!==3||!marker.scope.every(id)||
       !Number.isSafeInteger(marker.revision)||marker.revision<1||!id(marker.attemptId)))return null;
    // Each site journal numbers its own receipts, so revisions compare only within one site. A marker from another
    // site is replaced: the host settles every pending site serially before any new feed can start.
    const own=marker!==undefined&&same(marker.scope,scope);
    if(own&&marker.revision===receiptRevision)
      return marker.attemptId===intent.attemptId?{alreadyApplied:true,raw}:null;
    if(own&&marker.revision>receiptRevision)return null;
    const creature=state.engine.entities.find(m=>m.id===intent.animalId);
    if(!creature||!['cow','horse'].includes(creature.species)||creature.health<=0||
       !state.tamed.some(([id,owner])=>id===intent.animalId&&owner===ownerId)||
       state.creativeSpawnIds?.includes(intent.animalId))return null;
    const rows=state.livestockCare??[], before=rows.find(([id])=>id===intent.animalId);
    // Feed satisfies the existing nourishment timer, without changing hydration or growth.
    if(before?.[1]>0)return null;
    state.livestockCare=[...rows.filter(([id])=>id!==intent.animalId),[intent.animalId,120000,before?.[2]??0,...(before?.[3]?[before[3]]:[])]];
    state.livestockFeedReceipt={scope,revision:receiptRevision,attemptId:intent.attemptId};
    const payload=JSON.stringify(state), next=JSON.stringify({...envelope,payload,checksum:saveFingerprint(payload)});
    return next.length<=256000?{alreadyApplied:false,raw:next}:null;
  }catch{return null;}
}
