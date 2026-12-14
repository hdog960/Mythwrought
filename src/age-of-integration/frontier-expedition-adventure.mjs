import {buildAdventureJournal} from '../age-of-discovery/discovery-journal.mjs';
import {applyQuestReceipt,confirmQuestCompletion,questCompletionPlan,startQuest,validateQuestRun} from '../age-of-discovery/quest-engine.mjs';
import {frontierNativeMaterial} from '../veilreach-expansion/frontier-material-sources.mjs';
import {frontierExpeditionChains,frontierExpeditionLore,observeExpeditionIsland,observeExpeditionRoom} from '../veilreach-expansion/frontier-expedition-quests.mjs';
import {GLEAMSTEP_EXPEDITION_GENERATOR} from '../veilreach-expansion/frontier-botany-catalog.mjs';
import {createGleamstepCrossingWitness} from '../veilreach-expansion/gleamstep-crossing.mjs';
import {observeGleamstepRavine} from '../veilreach-expansion/gleamstep-ravine.mjs';
import {observeMountedGleamstepLens} from '../veilreach-expansion/needlewatch-source.mjs';
import {bellfloatCommission,cloudwellRimCircuit,windfoldReturnLine,windfoldShouldersCommission,FRONTIER_DEFENSE_KIND,FRONTIER_SPAN_KIND,
  hasCloudwellRimCircuit,hasHalflightCommission,hasWindfoldCommission} from '../veilreach-expansion/frontier-commissions.mjs';
import {createFrontierSpanWitness} from './frontier-route-owner.mjs';
import {createHalflightDefenseWitness} from './halflight-defense-witness.mjs';
import {worldKey} from '../voxel.mjs';
import {openGameplayTransactions} from './gameplay-transactions.mjs';
import {privateCivilizationActor} from './private-inventory-ports.mjs';

const actorId='player:veilreach';
const acceptSource='adventure:quest:accept',completeSource='adventure:quest:complete';
const survivalSource='frontier-survival-v1';
const initial='{}';
const text=JSON.stringify;
const scopeMatches=(scope,expected)=>scope?.worldId===expected.worldId&&scope.profileId===expected.profileId;
const revisionNumber=value=>Number.isSafeInteger(value)&&value>0;
const islandKind='frontier-site-visited',roomKind='dungeon-room-visited-verified';
const oreKind='frontier-mineral-acquired',plantKind='frontier-plant-harvest-verified';
const puzzleKind='dungeon-puzzle-inspected-verified',relicKind='dungeon-reward-inspected-verified';
const crossingKind='frontier-crossing-completed';

export async function openFrontierExpedition({indexedDB,world,readPlayer,resident,isCurrent,readResources,readDungeon}) {
  const base=world.base??world,plan=base.celestialFrontierDungeon,archipelago=base.celestialFrontierArchipelago;
  const sourceVersion=base.upperSourceProfile?.sourceVersion,profileId=base.generationProfile?.generator;
  const readings=profileId===GLEAMSTEP_EXPEDITION_GENERATOR;
  const halflight=hasHalflightCommission(base);
  const windfold=hasWindfoldCommission(base);
  const cloudwell=hasCloudwellRimCircuit(base);
  const chain=halflight?{id:'frontier-commission-let-bellfloat-settle',quests:[bellfloatCommission]}:
    windfold?{id:'frontier-commission-windfold-shoulders',quests:[windfoldShouldersCommission,windfoldReturnLine]}:
    cloudwell?{id:'frontier-challenge-cloudwell-complete-ring',quests:[cloudwellRimCircuit]}:
    frontierExpeditionChains.find(row=>readings?row.id==='gleamstep-two-readings':
    row.profile===sourceVersion&&row.dungeonId===plan?.id&&row.layout===archipelago?.id);
  if(!chain||!profileId||!sourceVersion||(!halflight&&!windfold&&!cloudwell&&!base.celestialFrontierBotany)||!isCurrent())return null;
  const ravine=base.celestialFrontierRavine,lens=base.celestialFrontierLens;
  const naturalResident=(x,y,z)=>{
    const point=[x,y,z],key=worldKey(...point);
    return resident(x,y,z)&&!world.edits?.has(key)&&!world.getPack2State?.(...point)&&
      !world.pack3Runtime?.get?.(point)&&!world.manual14Layer?.get?.(point)&&!world.pack5Layer?.cell?.(point);
  };
  const crossing=readings?createGleamstepCrossingWitness(world,naturalResident):null;
  if(readings&&(!crossing||!ravine||!lens))return null;
  const defense=halflight?createHalflightDefenseWitness(world,naturalResident):null;
  if(halflight&&!defense)return null;
  const spans=windfold||cloudwell?new Map(chain.quests.flatMap(definition=>definition.stages.flat())
    .filter(({kind})=>kind===FRONTIER_SPAN_KIND)
    .map(({id,sourceRef})=>[id,createFrontierSpanWitness(world,sourceRef,naturalResident)])):null;
  if(spans&&[...spans.values()].some(witness=>!witness))return null;
  const completedSpans=new Set();
  let crossingProof=null;
  const definitions=new Map(chain.quests.map(row=>[row.id,row]));
  const scope={worldId:'world:'+base.seed,profileId,generation:'adventure:'+chain.id};
  const actorScope={...scope,actorId};
  const geography={archipelago,dungeon:plan,get:(...cell)=>base.naturalAndLandmarkBlock(...cell)};
  const knownSites=new Map([
    ...(archipelago?.islands??[]).map(({id,x,floor,z})=>['veilreach:island:'+id,[x,floor+1,z]]),
    ...(plan?.rooms??[]).map(room=>[plan.id+':'+room.id,room.point]),
  ]);
  if(readings){
    knownSites.set('gleamstep-ravine',[ravine.x,ravine.floor+1,ravine.z]);
    knownSites.set('gleamstep-lens',lens.chamber);
  }
  const prerequisitesMet=(definition,runs)=>definition.prerequisites.every(id=>runs[id]?.status==='completed');

  function resourceReference(objective,row) {
    if(!revisionNumber(row?.revision)||typeof row.claim!=='string')return null;
    const prefix=objective.sourceRef.replace(/^veilreach:(?:flora|resource):/,'')+':';
    const place=row.claim.slice(prefix.length);
    if(!row.claim.startsWith(prefix)||!/^-?\d+:-?\d+:-?\d+:1$/.test(place))return null;
    const cell=place.split(':').slice(0,3).map(Number);
    if(!cell.every(Number.isSafeInteger))return null;
    const native=objective.kind===oreKind?frontierNativeMaterial(world,cell)?.resourceId===objective.sourceRef:
      base.celestialFrontierBotany?.some(plant=>plant.plant.id===objective.sourceRef&&plant.cell.every((value,axis)=>value===cell[axis]));
    return native?{id:objective.sourceRef,revision:row.revision,claim:row.claim}:null;
  }

  function dungeonReference(objective,row) {
    if(!revisionNumber(row?.revision)||typeof row.claim!=='string')return null;
    if(objective.kind===puzzleKind){
      const key=plan.puzzle.id+'/';
      const puzzleRevision=Number(row.claim.slice(key.length));
      const precedingWarning=plan.id==='veilreach:cradle-refuge'&&puzzleRevision===row.revision-1;
      if(objective.sourceRef!==plan.puzzle.id||!row.claim.startsWith(key)||!revisionNumber(puzzleRevision)||
         row.claim!==key+puzzleRevision||puzzleRevision!==row.revision&&!precedingWarning)return null;
    }else if(objective.sourceRef!==plan.reward.item||row.claim!==plan.id+':'+plan.reward.room)return null;
    return {id:objective.sourceRef,revision:row.revision,claim:row.claim};
  }

  function objectiveEvidence(objective,saved=null) {
    const {kind,sourceRef}=objective;
    if(kind===FRONTIER_DEFENSE_KIND){
      const proof=saved?defense?.validate(saved):defense?.read();
      return proof?.id===sourceRef?proof:null;
    }
    if(kind===FRONTIER_SPAN_KIND){
      const proof=spans?.get(objective.id)?.proof;
      if(!proof)return null;
      return (saved?text(saved)===text(proof):completedSpans.has(objective.id))?proof:null;
    }
    if(kind===crossingKind){
      const proof=crossing?.expected.find(row=>row.id===sourceRef);
      if(!proof)return null;
      if(saved)return text(saved)===text(proof)?proof:null;
      return crossingProof?.objectiveId===objective.id?proof:null;
    }
    if(kind===islandKind||kind===roomKind){
      const point=knownSites.get(sourceRef);
      if(!point)return null;
      const canonical={id:sourceRef,point};
      if(saved)return text(saved)===text(canonical)?canonical:null;
      const player=readPlayer();
      if(readings){
        if(!player)return null;
        const witness=sourceRef==='gleamstep-ravine'?observeGleamstepRavine(world,player,naturalResident):
          observeMountedGleamstepLens(world,player,naturalResident)?.point;
        return witness&&text(witness)===text(point)?canonical:null;
      }
      const observe=kind===islandKind?observeExpeditionIsland:observeExpeditionRoom;
      return observe(geography,world,player,resident)?.id===sourceRef?canonical:null;
    }
    if(kind===oreKind||kind===plantKind){
      if(saved)return resourceReference(objective,saved);
      const evidence=readResources?.();
      if(!scopeMatches(evidence?.scope,scope)||evidence.scope.generation!==survivalSource||
         evidence.scope.actorId!==privateCivilizationActor)return null;
      return resourceReference(objective,evidence.events.find(row=>row.resourceId===sourceRef));
    }
    if(kind!==puzzleKind&&kind!==relicKind)return null;
    if(saved)return dungeonReference(objective,saved);
    const evidence=readDungeon?.();
    if(!scopeMatches(evidence?.scope,scope)||evidence.scope.generation!==sourceVersion||
       evidence.scope.actorId!=='player:forgotten-depths'||evidence.dungeonId!==plan.id)return null;
    return dungeonReference(objective,kind===puzzleKind?evidence.puzzle:evidence.reward);
  }

  function validateState(raw) {
    try {
      const runs=JSON.parse(raw);
      return runs&&typeof runs==='object'&&!Array.isArray(runs)&&Object.entries(runs).every(([id,run])=>
        definitions.has(id)&&prerequisitesMet(definitions.get(id),runs)&&run.attempt===1&&
        Object.entries(actorScope).every(([key,value])=>run.scope?.[key]===value)&&validateQuestRun(definitions.get(id),run));
    } catch {return false;}
  }

  function planRequest(request,before,live) {
    const {quest,proof}=JSON.parse(request.evidence);
    const definition=definitions.get(quest),run=before[quest];
    if(!definition||request.actorId!==actorId||request.sourceRevision!==sourceVersion||
       !prerequisitesMet(definition,before))return null;
    const revision=request.expectedRevision+1;
    let next,canonical,claim;
    if(request.source===acceptSource&&!run){
      claim=quest;
      canonical={quest,proof:{quest}};
      const history={completed:definition.prerequisites,acceptedAfterRevision:revision};
      next=startQuest(definition,actorScope,1,history,observed=>observed===history);
    }else if(request.source===completeSource&&run?.status==='ready'){
      claim=quest+':complete';
      canonical={quest,proof:questCompletionPlan(definition,run)};
      const receipt={claim,receiptRevision:revision};
      next=confirmQuestCompletion(definition,run,receipt,observed=>observed===receipt).run;
    }else if(run?.status==='active'){
      const objective=definition.stages[run.stage].find(row=>row.id===request.attemptId&&row.kind===request.source&&
        run.counts[row.id]<row.target);
      if(!objective)return null;
      const observed=objectiveEvidence(objective,live?null:proof);
      if(!observed)return null;
      claim=objective.id;
      canonical={quest,proof:observed};
      const event={scope:actorScope,id:objective.id,kind:objective.kind,sourceRef:objective.sourceRef,quantity:1,revision};
      const applied=applyQuestReceipt(definition,run,event,witness=>witness===event);
      if(!applied.ok)return null;
      next=applied.run;
    }
    return claim&&request.attemptId===claim&&request.evidence===text(canonical)?
      {claim,state:text({...before,[quest]:next}),outcome:request.evidence}:null;
  }

  const owner=await openGameplayTransactions({indexedDB,scope,initialState:initial,
    readContext:()=>({...actorScope,mode:'survival',active:isCurrent(),writable:isCurrent()}),
    canInitialize:isCurrent,validateState,plan:(request,raw)=>planRequest(request,JSON.parse(raw),true)});
  let runs={},receipts=[],busy=false,activeSpans=new Set();
  async function refresh() {
    const snapshot=await owner.snapshot();
    if(!snapshot.ok)return false;
    const saved=JSON.parse(snapshot.raw);
    let replay=initial;
    for(const receipt of saved.receipts){
      const resolution=planRequest(receipt.request,JSON.parse(replay),false);
      if(!resolution||resolution.claim!==receipt.claim||resolution.outcome!==receipt.outcome)return false;
      replay=resolution.state;
    }
    if(replay!==saved.state)return false;
    runs=JSON.parse(replay);
    receipts=saved.receipts;
    if(spans){
      const next=new Set(chain.quests.flatMap(({id,stages})=>{
        const run=runs[id];
        return run?.status==='active'?
          stages[run.stage].filter(row=>row.kind===FRONTIER_SPAN_KIND&&run.counts[row.id]<row.target).map(row=>row.id):[];
      }));
      for(const id of activeSpans){
        if(next.has(id))continue;
        spans.get(id).reset();
        completedSpans.delete(id);
      }
      activeSpans=next;
    }
    return true;
  }
  try {
    const existing=await owner.read();
    if(!existing.ok&&existing.reason==='missing-profile')await owner.initialize();
    if(!await refresh())throw Error('Frontier expedition records could not be recovered');
  }catch(error){owner.close();throw error;}

  async function commit(quest,source,attemptId,proof) {
    if(busy||!isCurrent())return false;
    const request={actorId,source,attemptId,sourceRevision:sourceVersion,expectedRevision:receipts.length,
      evidence:text({quest,proof})};
    busy=true;
    try {
      const result=await owner.commit(request).catch(()=>owner.recover(request));
      return await refresh()&&result.ok;
    }finally{busy=false;}
  }

  function chapter(definition) {
    const quest=definition.id;
    const outstanding=()=>runs[quest]?.status==='active'?
      definition.stages[runs[quest].stage].filter(row=>runs[quest].counts[row.id]<row.target):[];
    return Object.freeze({
      status:()=>runs[quest]?.status??(prerequisitesMet(definition,runs)?'available':'locked'),
      accept:()=>commit(quest,acceptSource,quest,{quest}),
      complete:()=>runs[quest]?.status==='ready'?
        commit(quest,completeSource,quest+':complete',questCompletionPlan(definition,runs[quest])):false,
      nextLandmark:()=>{
        if(halflight)return 'lantern-basin';
        if(spans){
          const objective=outstanding()[0];
          return objective?.kind===FRONTIER_SPAN_KIND?objective.sourceRef.split(':')[0]:
            cloudwell?'cloudwell-shelf':'windfold-verge';
        }
        if(readings){
          const required=outstanding()[0]?.sourceRef;
          if(required==='gleamstep-north-to-south')return 'gleamstep-north-updraft';
          if(required==='gleamstep-south-to-north')return 'gleamstep-south-updraft';
          return knownSites.has(required)?required:'gleamstep-ravine';
        }
        const target=outstanding().find(row=>row.kind===islandKind)?.sourceRef;
        return target?.slice('veilreach:island:'.length)??plan.id.slice('veilreach:'.length);
      },
      readJournal(filter){
        const rows=runs[quest]?[{definition,run:runs[quest]}]:[];
        return buildAdventureJournal(actorScope,rows,row=>row===rows[0],filter);
      },
      settlementEvidence(){
        if(!isCurrent()||runs[quest]?.status!=='completed')return null;
        const receipt=receipts.find(row=>row.claim===quest+':complete');
        return receipt?{questId:quest,scope:actorScope,claim:receipt.claim,revision:receipt.revision}:null;
      },
      advance(){
        if(busy||!isCurrent())return null;
        for(const objective of outstanding()){
          const proof=objectiveEvidence(objective);
          if(proof)return commit(quest,objective.kind,objective.id,proof);
        }
        return null;
      },
    });
  }
  function resetMovement() {
    crossing?.reset();
    defense?.reset();
    spans?.forEach(witness=>witness.reset());
    completedSpans.clear();
    crossingProof=null;
  }
  function sampleMovement(before,after,result,dt) {
    if(spans){
      if(!isCurrent()){resetMovement();return;}
      for(const id of activeSpans)
        if(spans.get(id).sample(before,after,result,dt))completedSpans.add(id);
      return;
    }
    const definition=chain.quests.find(row=>runs[row.id]?.status==='active');
    const run=definition&&runs[definition.id];
    if(defense){
      if(isCurrent()&&run&&definition.stages[run.stage].some(row=>row.kind===FRONTIER_DEFENSE_KIND))
        defense.sample(before,after,result,dt);
      else defense.reset();
      return;
    }
    const objectives=run?definition.stages[run.stage].filter(row=>row.kind===crossingKind&&run.counts[row.id]<row.target):[];
    if(!isCurrent()||!objectives.length){resetMovement();return;}
    const proof=crossing.sample(before,after,result);
    const objective=proof&&objectives.find(row=>row.sourceRef===proof.id);
    if(objective)crossingProof={objectiveId:objective.id};
  }
  const chapters=Object.freeze(chain.quests.map(definition=>Object.freeze({definition,owner:chapter(definition)})));
  return Object.freeze({chapters,
    resetMovement,
    ...(crossing||defense||spans?{sampleMovement}:{}),
    ...(defense?{observeDefense:defense.observe}:{}),
    readLore:()=>frontierExpeditionLore.flatMap(book=>{
      const entries=book.entries.filter(row=>runs[row.unlockedBy]?.status==='completed');
      return entries.length?[{name:book.name,entries:entries.map(({title,text})=>({name:title,text}))}]:[];
    }),
    dispose:owner.close,
  });
}
