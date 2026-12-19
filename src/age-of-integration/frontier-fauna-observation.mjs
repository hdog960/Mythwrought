import {frontierProgressAchievements} from '../veilreach-expansion/frontier-progress-achievements.mjs';
import {openGameplayTransactions} from './gameplay-transactions.mjs';

export const frontierFaunaGeneration='adventure:frontier-fauna';
const actorId='player:veilreach';
const sightKind='frontier-wildlife-observed';
const awardIds=new Set(frontierProgressAchievements.filter(({requires})=>requires.every(({kind})=>
  kind===sightKind)).map(({id})=>id));
export const isFrontierFaunaAward=id=>awardIds.has(id);
const text=JSON.stringify;

export async function openFrontierFaunaObservation({indexedDB,world,isCurrent,fauna,readSightings}){
  const base=world.base??world,sourceVersion=base.upperSourceProfile?.sourceVersion;
  const profileId=base.generationProfile?.generator;
  const specimens=new Map(fauna.filter(owner=>typeof owner.readObservation==='function')
    .map(({species,perch,flyer})=>[species.id,{perch,flyer}]));
  if(!specimens.size||!sourceVersion||!profileId||!isCurrent())return null;
  const scope={worldId:'world:'+base.seed,profileId,generation:frontierFaunaGeneration};
  const actorScope={...scope,actorId};
  const prefix='mob-'+(base.seed>>>0).toString(36)+'-';
  let pending=null,received=new Map();

  function decodeState(raw){
    const ids=JSON.parse(raw);
    return Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(id=>specimens.has(id))?ids:null;
  }
  function proofFor(sighting){
    const specimen=specimens.get(sighting?.source);
    const actor=sighting?.actorId;
    if(!specimen||typeof actor!=='string'||!actor.startsWith(prefix)||
       !/^[1-9a-z][0-9a-z]*$/.test(actor.slice(prefix.length))||
       text(sighting.perch)!==text(specimen.perch)||sighting.airborne!==specimen.flyer)return null;
    return {source:sighting.source,actorId:actor,perch:specimen.perch,airborne:specimen.flyer};
  }
  const requestFor=(proof,revision)=>({actorId,source:sightKind,sourceRevision:sourceVersion,attemptId:proof.source,
    expectedRevision:revision,evidence:text(proof)});
  const matches=(request,expected)=>Object.keys(expected).every(key=>request[key]===expected[key]);
  const store=await openGameplayTransactions({indexedDB,scope,initialState:'[]',canInitialize:isCurrent,
    readContext:()=>({...actorScope,mode:'survival',active:isCurrent(),writable:isCurrent()}),
    validateState:raw=>Boolean(decodeState(raw)),
    plan(request,raw){
      const ids=decodeState(raw);
      if(!pending||ids.includes(pending.source)||!matches(request,requestFor(pending,ids.length)))return null;
      return {claim:pending.source,state:text([...ids,pending.source]),outcome:request.evidence};
    },
  });

  async function refresh(){
    const snapshot=await store.snapshot();
    if(!snapshot.ok)return false;
    const {state,receipts}=JSON.parse(snapshot.raw),ids=decodeState(state);
    if(!ids||ids.length!==receipts.length)return false;
    const next=new Map();
    for(const [index,receipt] of receipts.entries()){
      const proof=proofFor(JSON.parse(receipt.outcome));
      if(!proof||proof.source!==ids[index]||receipt.claim!==proof.source||receipt.revision!==index+1||
         receipt.outcome!==text(proof)||!matches(receipt.request,requestFor(proof,index)))return false;
      next.set(proof.source,Object.freeze({source:proof.source,revision:receipt.revision}));
    }
    received=next;
    return true;
  }
  try{
    const loaded=await store.read();
    if(!loaded.ok&&loaded.reason==='missing-profile')await store.initialize();
    if(!await refresh())throw Error('Frontier wildlife sightings could not be recovered');
  }catch(error){
    store.close();
    throw error;
  }

  return Object.freeze({
    readEvidence:()=>isCurrent()?{scope:actorScope,sourceVersion,receipts:[...received.values()]}:null,
    advance(){
      if(pending||!isCurrent()||received.size===specimens.size)return null;
      for(const sight of readSightings()){
        const proof=proofFor(sight);
        if(!proof||received.has(proof.source))continue;
        const request=requestFor(proof,received.size);
        pending=proof;
        return store.commit(request).catch(()=>store.recover(request)).then(async result=>
          await refresh()&&result.ok&&!result.replayed?proof.source:null).finally(()=>{pending=null;});
      }
      return null;
    },
    dispose:store.close,
  });
}
