import { buildAdventureJournal } from '../age-of-discovery/discovery-journal.mjs';
import { applyQuestReceipt, confirmQuestCompletion, questCompletionPlan, startQuest, validateQuestRun }
  from '../age-of-discovery/quest-engine.mjs';
import { openGameplayTransactions } from '../age-of-integration/gameplay-transactions.mjs';
import { frontierSurveyQuests } from './frontier-quests.mjs';

const definition=frontierSurveyQuests[3];
const actorId='player:veilreach';
const generation='adventure:gleamstep-crew-cordage';
const start='adventure:quest:accept';
const finish='adventure:quest:complete';
const completed=definition.id+':complete';
const empty=JSON.stringify({run:null,lastObserved:0});
const receiptLimit=2+definition.stages.flat().reduce((sum,objective)=>sum+objective.target,0);
const same=(actual,expected)=>JSON.stringify(actual)===JSON.stringify(expected);
const naturalRevision=value=>Number.isSafeInteger(value)&&value>=0;
export const crewCordageQuest=Object.freeze({id:definition.id,name:definition.name});

export async function openCrewCordageQuest({indexedDB,world,readHarvest,isCurrent,temporalCapture}){
  const base=world.base??world;
  const scope={worldId:'world:'+base.seed,profileId:base.generationProfile.generator,generation};
  const actorScope={...scope,actorId};
  const context=()=>({...actorScope,mode:'survival',active:isCurrent(),writable:isCurrent()});
  let projected=JSON.parse(empty),revision=0,busy=false;

  function validate(raw){
    if(raw===empty)return true;
    const state=JSON.parse(raw);
    return Object.keys(state).length===2&&naturalRevision(state.lastObserved)&&state.run?.attempt===1&&
      same(state.run.scope,actorScope)&&validateQuestRun(definition,state.run);
  }

  function settle(request,state,atRevision,live){
    const harvest=readHarvest();
    if(!harvest||request.actorId!==actorId||request.expectedRevision!==atRevision)return null;
    const evidence=JSON.parse(request.evidence);
    let run=state.run,lastObserved=state.lastObserved,claim,sourceRevision;
    if(!run){
      const {before}=evidence;
      if(atRevision!==0||request.source!==start||!naturalRevision(before)||
         !same(evidence,{quest:definition.id,before})||!same(state,JSON.parse(empty))||
         (live?harvest.revision!==before:harvest.revision<before))return null;
      const history={completed:definition.prerequisites,acceptedAfterRevision:1};
      run=startQuest(definition,actorScope,1,history,proof=>proof===history);
      lastObserved=before;
      claim=definition.id;
      sourceRevision=before;
    }else if(request.source===finish){
      if(run.status!=='ready'||!same(evidence,questCompletionPlan(definition,run)))return null;
      claim=completed;
      sourceRevision=lastObserved;
      const proof={claim,receiptRevision:atRevision+1};
      run=confirmQuestCompletion(definition,run,proof,provided=>provided===proof).run;
    }else{
      if(run.status!=='active')return null;
      const [objective]=definition.stages[run.stage];
      const event=harvest.events.find(row=>row.revision>lastObserved&&row.kind===objective.kind&&row.sourceRef===objective.sourceRef);
      if(!event||request.source!==objective.kind||!same(event,evidence))return null;
      claim=event.claim;
      sourceRevision=lastObserved=event.revision;
      const observation={scope:actorScope,id:claim,kind:event.kind,sourceRef:event.sourceRef,quantity:1,revision:atRevision+1};
      const result=applyQuestReceipt(definition,run,observation,proof=>proof===observation);
      if(!result.ok)return null;
      run=result.run;
    }
    if(claim!==request.attemptId||request.sourceRevision!==String(sourceRevision))return null;
    return {claim,state:JSON.stringify({run,lastObserved}),outcome:JSON.stringify(evidence)};
  }

  const owner=await openGameplayTransactions({indexedDB,scope,readContext:context,canInitialize:isCurrent,
    initialState:empty,validateState:validate,plan:(request,raw)=>
      settle(request,JSON.parse(raw),request.expectedRevision,true)});
  const temporalChapter=temporalCapture&&{
    owner,ledger:'gi2:'+generation,
    map(evidence,_receipt,ownerState){
      if(!validate(ownerState)||ownerState===empty)throw Error('Gleamstep crew receipt has invalid quest progress');
      const {run:{status,stage,completionClaim}}=JSON.parse(ownerState);
      return {domain:'quest',operation:'quest-progress',outcome:{questId:definition.id,
        progress:{status,stage,...(completionClaim&&{completionClaim})},evidence}};
    },
  };
  async function refresh(){
    const snapshot=await owner.snapshot();
    if(!snapshot.ok)return false;
    const {receipts,state}=JSON.parse(snapshot.raw);
    if(receipts.length>receiptLimit)return false;
    let replayed=JSON.parse(empty);
    for(const [index,receipt] of receipts.entries()){
      const result=settle(receipt.request,replayed,index,false);
      if(!result||receipt.revision!==index+1||receipt.claim!==result.claim||receipt.outcome!==result.outcome)return false;
      replayed=JSON.parse(result.state);
    }
    if(!same(replayed,JSON.parse(state))||temporalChapter&&
        temporalCapture.session.canonicalRevision(temporalChapter.ledger)!==receipts.length)return false;
    projected=replayed;
    revision=receipts.length;
    return true;
  }
  try{
    const prior=await owner.read();
    if(!prior.ok&&prior.reason==='missing-profile')await owner.initialize();
    if(temporalChapter)await temporalCapture.recoverOwner(temporalChapter);
    if(!await refresh())throw Error('Gleamstep crew records could not be recovered');
  }catch(error){owner.close();throw error;}

  async function commit(source,claim,sourceRevision,evidence){
    if(busy||!isCurrent()||temporalCapture?.inputBlocked)return false;
    busy=true;
    try{
      const request={actorId,source,attemptId:claim,sourceRevision:String(sourceRevision),expectedRevision:revision,
        evidence:JSON.stringify(evidence)};
      const result=temporalChapter?await temporalCapture.commitOwner(temporalChapter,request):
        await owner.commit(request).catch(()=>owner.recover(request));
      return await refresh()&&result.ok;
    }finally{busy=false;}
  }

  return Object.freeze({
    status:()=>projected.run?.status??'available',
    nextLandmark:()=> 'gleamstep-ravine',
    accept(){
      const harvest=readHarvest();
      return !projected.run&&harvest?commit(start,definition.id,harvest.revision,{quest:definition.id,before:harvest.revision}):false;
    },
    advance(){
      if(projected.run?.status!=='active')return false;
      const [objective]=definition.stages[projected.run.stage];
      const observation=readHarvest()?.events.find(row=>row.revision>projected.lastObserved&&
        row.kind===objective.kind&&row.sourceRef===objective.sourceRef);
      return observation?commit(observation.kind,observation.claim,observation.revision,observation):false;
    },
    complete(){
      return projected.run?.status==='ready'?commit(finish,completed,projected.lastObserved,
        questCompletionPlan(definition,projected.run)):false;
    },
    readJournal(filter){
      const rows=projected.run?[{definition,run:projected.run}]:[];
      return buildAdventureJournal(actorScope,rows,row=>row===rows[0],filter);
    },
    dispose:owner.close,
  });
}
