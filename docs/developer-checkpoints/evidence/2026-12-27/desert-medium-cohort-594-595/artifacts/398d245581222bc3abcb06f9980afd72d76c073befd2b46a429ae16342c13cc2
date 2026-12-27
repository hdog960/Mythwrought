import { buildAdventureJournal } from '../age-of-discovery/discovery-journal.mjs';
import { applyQuestReceipt, confirmQuestCompletion, questCompletionPlan, startQuest, validateQuestRun } from '../age-of-discovery/quest-engine.mjs';
import { HOLLOW_LANTERNCAP_ID } from '../veilreach/flora.mjs';
import { raycast, worldKey } from '../voxel.mjs';
import { openGameplayTransactions } from './gameplay-transactions.mjs';
import { createGleamstepCrossingWitness } from '../veilreach-expansion/gleamstep-crossing.mjs';
import { observeMountedFrontierCavern } from '../veilreach-expansion/frontier-caverns.mjs';
import { frontierSurveyQuests, needlewatchMysteryQuests, windcutSurveyorLore } from '../veilreach-expansion/frontier-quests.mjs';
import { observeNeedlewatchRelay } from '../veilreach-expansion/needlewatch-source.mjs';
import { observeWindcutGate, observeWindcutHollow } from '../veilreach-expansion/windcut-gate.mjs';
import { observeFrontierUpdraft, windcutVent } from '../veilreach-expansion/windcut-lift.mjs';

const [ascentDefinition,hollowDefinition,returnDefinition]=frontierSurveyQuests;
const [returnMarkDefinition,readingDefinition,sealedDefinition,levelDefinition]=needlewatchMysteryQuests;
const actorId='player:veilreach';
const initial = JSON.stringify({ run:null });
const accepted = 'adventure:quest:accept';
const completed = 'adventure:quest:complete';
const comparable = value=>JSON.stringify(value);

export const firstAscentQuest=Object.freeze({id:ascentDefinition.id,name:ascentDefinition.name});
export const underCrownQuest=Object.freeze({id:hollowDefinition.id,name:hollowDefinition.name});
export const returnRouteQuest=Object.freeze({id:returnDefinition.id,name:returnDefinition.name});
export const missingReturnMarkQuest=Object.freeze({id:returnMarkDefinition.id,name:returnMarkDefinition.name});
export const readingNeedleQuest=Object.freeze({id:readingDefinition.id,name:readingDefinition.name});
export const sealedRegisterQuest=Object.freeze({id:sealedDefinition.id,name:sealedDefinition.name});
export const settlesNeedleQuest=Object.freeze({id:levelDefinition.id,name:levelDefinition.name});

export function readWindcutSurveyorLore(firstAscent,underCrown,returnRoute){
  const completed=[firstAscent,underCrown,returnRoute].flatMap((owner,index)=>
    owner?.status()==='completed'?[frontierSurveyQuests[index].id]:[]);
  const entries=windcutSurveyorLore.entries.filter(entry=>completed.includes(entry.unlockedBy));
  return entries.length?{name:windcutSurveyorLore.name,entries}:null;
}

export function openFirstAscent(ports){
  return openWindcutChapter(ports,ascentDefinition,'adventure:windcut-first-ascent');
}

export function openUnderCrown(ports,hasCompletedAscent){
  const isCurrent=()=>ports.isCurrent()&&hasCompletedAscent();
  if(!(ports.world.base??ports.world).celestialFrontierLanterncaps?.length||!isCurrent())return null;
  return openWindcutChapter({...ports,isCurrent},hollowDefinition,'adventure:windcut-under-crown');
}

export function openReturnRoute(ports,hasCompletedHollow){
  const isCurrent=()=>ports.isCurrent()&&hasCompletedHollow();
  if(!isCurrent())return null;
  return openWindcutChapter({...ports,isCurrent},returnDefinition,'adventure:gleamstep-return-route');
}

export function openMissingReturnMark(ports,hasCompletedCrew,readHarvest){
  const base=ports.world.base??ports.world,relay=base.celestialFrontierNeedlewatchRelay;
  const isCurrent=()=>ports.isCurrent()&&hasCompletedCrew()&&Boolean(readHarvest());
  if(!relay||!isCurrent())return null;
  const relayId=returnMarkDefinition.stages[0][0].sourceRef;
  const recipeId=returnMarkDefinition.stages[1][0].sourceRef;
  const proofs={
    landmark:'needlewatch-relay',
    evidence(step,receipts,live,saved){
      const harvest=readHarvest();
      if(!harvest)return null;
      if(step===1){
        if(live){
          const player=ports.readPlayer();
          if(!player||!observeNeedlewatchRelay(ports.world,player,ports.resident))return null;
        }
        const before=live?harvest.revision:saved?.before;
        if(!Number.isSafeInteger(before)||before<0||before>harvest.revision)return null;
        return {id:relayId,point:relay.sightingLine,before};
      }
      const {before}=JSON.parse(receipts[1].outcome);
      const event=harvest.events.find(row=>row.revision>before&&row.kind==='artifice-crafted'&&row.sourceRef===recipeId);
      return event?{id:recipeId,claim:event.claim,revision:event.revision}:null;
    },
  };
  return openWindcutChapter({...ports,isCurrent},returnMarkDefinition,'adventure:needlewatch-return-mark',proofs);
}

export function openReadingNeedle(ports,hasCompletedReturnMark,readHarvest){
  const base=ports.world.base??ports.world,vault=base.celestialFrontierNeedlewalkVault;
  const isCurrent=()=>ports.isCurrent()&&hasCompletedReturnMark()&&Boolean(readHarvest());
  if(!vault||!base.celestialFrontierBotany||!isCurrent())return null;
  const recipeId=readingDefinition.stages[0][0].sourceRef;
  const vaultId=readingDefinition.stages[1][0].sourceRef;
  if(vault.id!==vaultId)return null;
  const proofs={
    landmark:vault.landmark.id,
    evidence(step,_receipts,live){
      if(step===1){
        const event=readHarvest()?.events.find(row=>row.kind==='artifice-crafted'&&row.sourceRef===recipeId);
        return event?{id:recipeId,claim:event.claim,revision:event.revision}:null;
      }
      if(live){
        const player=ports.readPlayer();
        const visit=player&&observeMountedFrontierCavern(ports.world,player,ports.resident);
        if(!visit||visit.id!==vault.landmark.id)return null;
      }
      return {id:vaultId,point:vault.landmark.point};
    },
  };
  return openWindcutChapter({...ports,isCurrent},readingDefinition,'adventure:needlewatch-reading',proofs);
}

export function openSealedRegister(ports,hasCompletedReading,readRegister,observeConcealed){
  const base=ports.world.base??ports.world,vault=base.celestialFrontierNeedlewalkVault;
  const isCurrent=()=>ports.isCurrent()&&hasCompletedReading()&&Boolean(readRegister());
  if(!vault||!base.celestialFrontierBotany||!isCurrent())return null;
  const inspection=sealedDefinition.stages[0][0];
  const chamberId=sealedDefinition.stages[1][0].sourceRef;
  if(vault.puzzle.id!==inspection.sourceRef||vault.reward.source!==chamberId)return null;
  const proofs={
    landmark:vault.landmark.id,
    evidence(step,_receipts,live,_saved,request){
      const source=readRegister();
      if(!source)return null;
      if(step===1){
        const event=source.events.find(row=>row.kind===inspection.kind&&row.sourceRef===inspection.sourceRef);
        return event?{id:inspection.sourceRef,claim:event.claim,revision:event.revision}:null;
      }
      const door=source.events.find(row=>row.kind==='dungeon-concealed-door-revealed'&&row.sourceRef==='concealed-stone');
      if(!door)return null;
      if(live){
        const found=observeConcealed(request);
        if(found?.id!==chamberId||comparable(found.point)!==comparable(source.concealedPoint))return null;
      }
      return {id:chamberId,point:source.concealedPoint,claim:door.claim,revision:door.revision};
    },
  };
  return openWindcutChapter({...ports,isCurrent},sealedDefinition,'adventure:needlewatch-register',proofs);
}

export function openNeedleSettles(ports,hasCompletedSealed,readRegister,readHarvest){
  const base=ports.world.base??ports.world,relay=base.celestialFrontierNeedlewatchRelay,vault=base.celestialFrontierNeedlewalkVault;
  const isCurrent=()=>ports.isCurrent()&&hasCompletedSealed()&&Boolean(readRegister())&&Boolean(readHarvest());
  if(!relay||!vault||!base.celestialFrontierBotany||!isCurrent())return null;
  const [level,bearing,returnVisit]=levelDefinition.stages.map(([objective])=>objective);
  if(level.sourceRef!==vault.reward.item||returnVisit.sourceRef!==relay.id)return null;
  const proofs={
    landmark:'needlewatch-relay',
    evidence(step,_receipts,live){
      if(step===3){
        if(live){
          const player=ports.readPlayer();
          if(!player||!observeNeedlewatchRelay(ports.world,player,ports.resident))return null;
        }
        return {id:returnVisit.sourceRef,point:relay.sightingLine};
      }
      const objective=step===1?level:bearing,source=step===1?readRegister():readHarvest();
      const event=source?.events.find(row=>row.kind===objective.kind&&row.sourceRef===objective.sourceRef);
      return event?{id:objective.sourceRef,claim:event.claim,revision:event.revision}:null;
    },
  };
  return openWindcutChapter({...ports,isCurrent},levelDefinition,'adventure:needlewatch-level',proofs);
}

async function openWindcutChapter({ indexedDB, world, readPlayer, readSight, resident, isCurrent, temporalCapture }, definition,generation,proofs=null) {
  const hollow=definition===hollowDefinition, crossing=definition===returnDefinition;
  const orderedSources=[accepted,...definition.stages.map(([objective])=>objective.kind),completed];
  const claims=[definition.id,...definition.stages.map(([objective])=>objective.sourceRef),definition.id+':complete'];
  const base=world.base??world;
  const profile=base.generationProfile, gate=base.celestialFrontierGate;
  const terrainVersion=base.upperSourceProfile?.sourceVersion;
  if(!gate||!Number.isSafeInteger(gate.launch)||!profile?.generator||!terrainVersion||!isCurrent())return null;
  const vent=windcutVent(gate);
  const scope={worldId:'world:'+base.seed,profileId:profile.generator,generation};
  const actorScope={...scope,actorId};
  const sites=hollow?[{id:claims[1],point:[gate.x+15,gate.floor+1,gate.z]}]:
    [{id:claims[1],point:[Math.floor(vent.x),gate.launch,Math.floor(vent.z)]},
     {id:claims[2],point:[gate.x,gate.floor+1,gate.z]}];
  const plants=base.celestialFrontierLanterncaps??[];
  const materializedColumn=crossing&&temporalCapture?.session.view().hasColumn;
  // A Duplicative crossing witnesses the physical stencil. The renderer can
  // still be building the launch mesh when the grounded player starts moving.
  const crossingResident=materializedColumn?(x,_y,z)=>materializedColumn(x,z):resident;
  const nativeResident=(x,y,z)=>{
    const cell=[x,y,z],key=worldKey(...cell);
    return crossingResident(...cell)&&!world.edits?.has(key)&&!world.pack2Cells?.has(key)&&
      !world.pack3Runtime?.get?.(cell)&&!world.manual14Layer?.get?.(cell)&&!world.pack5Layer?.cell?.(cell);
  };

  const survey=crossing?createGleamstepCrossingWitness(world,nativeResident,
    materializedColumn?{materializedColumn}:undefined):null;
  if(crossing&&!survey)return null;
  let crossingProof=null;

  function nativePlant(evidence){
    return evidence?.id===claims[2]&&plants.find(plant=>comparable(evidence)===comparable({id:claims[2],point:plant.cell}));
  }

  function inspectLanterncap(pose){
    if(!pose.onGround)return null;
    const sight=readSight?.();
    if(!sight)return null;
    const hit=raycast(world,sight.eye,sight.direction,4);
    if(!hit?.hit)return null;
    const evidence={id:claims[2],point:hit.hit}, native=nativePlant(evidence);
    if(!native)return null;
    const [x,y,z]=native.cell;
    return nativeResident(x,y,z)&&nativeResident(x,y-1,z)&&world.get(x,y-1,z)===native.root&&
      world.get(x,y,z)===HOLLOW_LANTERNCAP_ID?evidence:null;
  }

  function witnessed(step){
    if(crossing)return crossingProof?.id===claims[step]?crossingProof:null;
    const pose=isCurrent()?readPlayer():null;
    if(!pose)return null;
    if(hollow)return step===1?observeWindcutHollow(world,pose,nativeResident):inspectLanterncap(pose);
    if(step===1)return observeFrontierUpdraft(world,pose,resident);
    const point=observeWindcutGate(world,pose,nativeResident);
    return point?{id:sites[1].id,point}:null;
  }

  function sourceRevision(step){
    return step>0&&step<orderedSources.length-1?terrainVersion+':'+claims[step]:String(definition.version);
  }

  function validateState(raw){
    const state=JSON.parse(raw);
    if(raw===initial)return true;
    const run=state.run;
    return Object.keys(state).length===1&&run?.attempt===1&&
      Object.entries(actorScope).every(([key,value])=>run.scope?.[key]===value)&&
      validateQuestRun(definition,run);
  }

  function evidenceFor(step, run, live, saved, receipts, request) {
    if(step===0)return {quest:definition.id};
    if(step===orderedSources.length-1)return run?.status==='ready'?questCompletionPlan(definition,run):null;
    if(run?.status!=='active'||run.stage!==step-1)return null;
    if(proofs)return proofs.evidence(step,receipts,live,saved,request);
    if(hollow&&step===2)return live?witnessed(step):nativePlant(saved)?saved:null;
    return live?witnessed(step):(survey?.expected??sites)[step-1];
  }

  function settle(step, request, before, live, receipts) {
    const evidence=evidenceFor(step,before,live,live?null:JSON.parse(request.evidence),receipts,live?request:undefined);
    if(!evidence||request.actorId!==actorId||request.source!==orderedSources[step]||
      request.attemptId!==claims[step]||request.expectedRevision!==step||
      request.sourceRevision!==sourceRevision(step)||request.evidence!==comparable(evidence))return null;
    let run;
    if(step===0){
      if(before)return null;
      const history={completed:definition.prerequisites,acceptedAfterRevision:1};
      run=startQuest(definition,actorScope,1,history,proof=>proof===history);
    }else if(step===orderedSources.length-1){
      const receipt={claim:claims[step],receiptRevision:step+1};
      run=confirmQuestCompletion(definition,before,receipt,proof=>proof===receipt).run;
    }else{
      if(!proofs&&(hollow&&step===2?!nativePlant(evidence):comparable(evidence)!==comparable((survey?.expected??sites)[step-1])))return null;
      const objective=definition.stages[step-1][0];
      const event={scope:actorScope,id:evidence.id,kind:objective.kind,sourceRef:evidence.id,quantity:1,revision:step+1};
      const result=applyQuestReceipt(definition,before,event,proof=>proof===event);
      if(!result.ok)return null;
      run=result.run;
    }
    return { claim:claims[step],state:comparable({run}),outcome:comparable(evidence) };
  }

  let projected=null, revision=0, busy=false, receiptTrail=[];
  const context=()=>({...actorScope,mode:'survival',active:isCurrent(),writable:isCurrent()});
  const owner=await openGameplayTransactions({indexedDB,scope,readContext:context,
    canInitialize:isCurrent,initialState:initial,validateState,
    plan:(request,before,raw)=>settle(request.expectedRevision,request,JSON.parse(before).run,true,
      proofs?JSON.parse(raw).receipts:null)});
  const temporalChapter=temporalCapture&&{
    owner,ledger:'gi2:'+generation,
    map(evidence,_receipt,ownerState){
      const {run}=JSON.parse(ownerState);
      if(!validateState(ownerState))throw Error('Windcut survey receipt has invalid quest progress');
      const {status,stage,completionClaim}=run;
      return {domain:'quest',operation:'quest-progress',outcome:{questId:definition.id,
        progress:{status,stage,...(completionClaim&&{completionClaim})},evidence}};
    },
  };
  async function refresh(){
    const snapshot=await owner.snapshot();
    if(!snapshot.ok)return false;
    const {state,receipts}=JSON.parse(snapshot.raw);
    if(receipts.length>orderedSources.length)return false;
    let run=null;
    for(const [step,receipt] of receipts.entries()){
      const resolution=settle(step,receipt.request,run,false,receipts);
      if(!resolution||receipt.revision!==step+1||receipt.claim!==resolution.claim||receipt.outcome!==resolution.outcome)return false;
      run=JSON.parse(resolution.state).run;
    }
    if(state!==comparable({run})||temporalChapter&&
        temporalCapture.session.canonicalRevision(temporalChapter.ledger)!==receipts.length)return false;
    projected=run;
    revision=receipts.length;
    receiptTrail=receipts;
    return true;
  }
  try{
    const read=await owner.read();
    if(!read.ok&&read.reason==='missing-profile')await owner.initialize();
    if(temporalChapter)await temporalCapture.recoverOwner(temporalChapter);
    if(!await refresh())throw Error('Windcut survey records could not be recovered');
  }catch(error){owner.close();throw error;}

  async function commit(step){
    if(busy||step!==revision||!isCurrent()||temporalCapture?.inputBlocked)return false;
    busy=true;
    try{
      const evidence=evidenceFor(step,projected,true,null,receiptTrail);
      if(!evidence)return false;
      const request={actorId,source:orderedSources[step],sourceRevision:sourceRevision(step),
        attemptId:claims[step],expectedRevision:step,evidence:comparable(evidence)};
      let result;
      if(temporalChapter)result=await temporalCapture.commitOwner(temporalChapter,request);
      else try{result=await owner.commit(request);}catch{result=await owner.recover(request);}
      return await refresh()&&result.ok;
    }finally{busy=false;}
  }

  return Object.freeze({
    status:()=>projected?.status??'available',
    nextLandmark:()=>proofs?.landmark??(crossing?['gleamstep-north-updraft','gleamstep-south-updraft'][projected?.stage??0]:
      sites[projected?.stage??0]?.id??sites[0].id),
    accept:()=>commit(0),
    advance:()=>projected?.status==='active'&&!(hollow&&revision===2)?commit(revision):false,
    canInspect:()=>hollow&&projected?.status==='active'&&revision===2&&Boolean(witnessed(2)),
    inspect:()=>hollow&&revision===2?commit(2):false,
    resetMovement(){survey?.reset();crossingProof=null;},
    sampleMovement(before,after,result){
      if(!survey)return;
      if(!isCurrent()||projected?.status!=='active'){survey.reset();return;}
      const proof=survey.sample(before,after,result);
      if(proof?.id===claims[revision])crossingProof=proof;
    },
    complete:()=>commit(orderedSources.length-1),
    settlementEvidence(){
      if(!isCurrent()||projected?.status!=='completed')return null;
      const {claim,revision}=receiptTrail.at(-1);
      return {questId:definition.id,scope:actorScope,claim,revision};
    },
    readJournal(filter){
      const rows=projected?[{definition,run:projected}]:[];
      return buildAdventureJournal(actorScope,rows,row=>row===rows[0],filter);
    },
    dispose:owner.close,
  });
}
