import {SKY_DAY_MS} from '../world-clock.mjs';
import {proposeFrontierScenarioOutcome} from '../veilreach-expansion/frontier-events.mjs';
import {FRONTIER_SCENARIO_SEED,frontierScenarioForGenerator} from '../veilreach-expansion/frontier-scenario-profiles.mjs';
import {observeExpeditionIsland,observeExpeditionRoom} from '../veilreach-expansion/frontier-expedition-quests.mjs';
import {observeMountedFrontierCavern} from '../veilreach-expansion/frontier-caverns.mjs';
import {mountedArchipelagoStructure,observeArchipelagoStructure} from '../veilreach-expansion/frontier-archipelago-structures.mjs';
import {createFrontierSpanWitness} from './frontier-route-owner.mjs';
import {openGameplayTransactions} from './gameplay-transactions.mjs';

export const frontierScenarioGeneration='adventure:frontier-scenarios';
const actorId='player:veilreach';
const openingKind='frontier-scenario-opened',endingKind='frontier-scenario-completed',expiryKind='frontier-scenario-expired';
const visit='frontier-site-visited',structureKind='frontier-structure-observed',wildlifeKind='frontier-wildlife-observed';
const cavernKind='frontier-cavern-observed',roomKind='dungeon-room-visited-verified';
const puzzleKind='dungeon-puzzle-inspected-verified',relicKind='dungeon-reward-inspected-verified';
const initial={opening:null,completed:null};
const text=JSON.stringify;
const validMoment=({committedMs,phaseMs})=>Number.isSafeInteger(committedMs)&&committedMs>=0&&
  Number.isFinite(phaseMs)&&phaseMs>=0&&phaseMs<SKY_DAY_MS;

export async function openFrontierTimedScenario({indexedDB,world,isCurrent,readPlayer,resident,
  readPhase,readTime=Date.now,readSightings,readGathering,readDungeon,fauna}){
  const base=world.base??world,archipelago=base.celestialFrontierArchipelago,profile=base.upperSourceProfile;
  const profileId=base.generationProfile?.generator,edition=frontierScenarioForGenerator(profileId);
  if(base.seed!==FRONTIER_SCENARIO_SEED||!edition||archipelago?.id!==edition.layout||!profile||!isCurrent())return null;
  const {scenario}=edition;
  const {kind:goalKind,sourceRef:goal}=scenario.complete;
  const dungeon=base.celestialFrontierDungeon;
  const source={archipelago,profile,dungeon,get:(...cell)=>base.naturalAndLandmarkBlock(...cell)};
  const islandPoint=id=>{
    const island=archipelago.islands.find(row=>'veilreach:island:'+row.id===id);
    return island?[island.x,island.floor+1,island.z]:null;
  };
  const start=islandPoint(scenario.anchor);
  const destination=goalKind===visit?islandPoint(goal):null;
  const route=goalKind===visit?edition.route??[scenario.anchor,goal].map(id=>id.replace('veilreach:island:','')):null;
  const spans=route?.slice(1).map((next,index)=>createFrontierSpanWitness(world,route[index]+':'+next,resident));
  const masonry=goalKind===structureKind?mountedArchipelagoStructure(world):null;
  const creature=goalKind===wildlifeKind?fauna.find(owner=>owner.species.id===goal):null;
  const cavern=goalKind===cavernKind?base.celestialFrontierCavern?.landmark:null;
  const room=goalKind===roomKind?dungeon?.rooms.find(({id})=>dungeon.id+':'+id===goal):null;
  const needsDungeon=goalKind===puzzleKind||goalKind===relicKind;
  if(!start||(goalKind===visit&&(!destination||!spans?.length||spans.some(witness=>!witness)))||
     (goalKind===structureKind&&masonry?.structure.id!==goal)||(goalKind===wildlifeKind&&!creature)||
     (goalKind===cavernKind&&cavern?.id!==goal)||(goalKind===roomKind&&!room)||
     (goalKind===puzzleKind&&dungeon?.puzzle.id!==goal)||(goalKind===relicKind&&dungeon?.reward.item!==goal)||
     (needsDungeon&&typeof readDungeon!=='function')||
     (edition.gathering&&typeof readGathering!=='function'))return null;
  const scope={worldId:'world:'+base.seed,profileId,generation:frontierScenarioGeneration};
  const actorScope={...scope,actorId};
  const observedScope={...actorScope,generation:profile.sourceVersion};
  const actorPrefix='mob-'+(base.seed>>>0).toString(36)+'-';
  const visitProof=spans?.length===1?{point:destination,span:spans[0].proof}:
    spans?{point:destination,spans:spans.map(({proof})=>proof)}:null;
  let latest={...initial},revision=0,pending=null,crossed=0,lastRoutePose=null;

  function resetRoute(){
    crossed=0;
    lastRoutePose=null;
    spans?.forEach(witness=>witness.reset());
  }

  function canonicalGoal(proof){
    if(goalKind===visit)return text(proof)===text(visitProof)?proof:null;
    if(goalKind===structureKind){
      const {point,signature}=masonry.structure;
      return text(proof)===text({point,signature})?proof:null;
    }
    if(edition.gathering){
      if(proof?.resourceId!==goal||!Number.isSafeInteger(proof.revision)||proof.revision<1||
         typeof proof.claim!=='string'||!proof.claim||!Number.isSafeInteger(proof.takenAt)||proof.takenAt<0)return null;
      const {resourceId,revision,claim,takenAt}=proof;
      return {resourceId,revision,claim,takenAt};
    }
    if(cavern)return text(proof)===text({id:goal,point:cavern.point})?proof:null;
    if(room)return text(proof)===text({id:goal,point:room.point})?proof:null;
    if(needsDungeon){
      if(!Number.isSafeInteger(proof?.revision)||proof.revision<1||typeof proof.claim!=='string')return null;
      const {revision,claim}=proof;
      if(goalKind===puzzleKind){
        const prefix=dungeon.puzzle.id+'/';
        if(claim!==prefix+revision&&(dungeon.id!=='veilreach:cradle-refuge'||revision<2||claim!==prefix+(revision-1)))
          return null;
      }else if(claim!==dungeon.id+':'+dungeon.reward.room)return null;
      return {id:goal,revision,claim};
    }
    const id=proof?.actorId;
    if(typeof id!=='string'||!id.startsWith(actorPrefix)||!/^[1-9a-z][0-9a-z]*$/.test(id.slice(actorPrefix.length))||
       text(proof.perch)!==text(creature.perch)||proof.airborne!==creature.flyer)return null;
    if(creature.flyer)return {actorId:id,perch:creature.perch,airborne:true};
    const position=proof.position;
    if(proof.grounded!==true||position?.length!==3||!position.every(Number.isFinite))return null;
    const distance=Math.hypot(...position.map((value,axis)=>value-creature.perch[axis]));
    return distance>=.28&&distance<2.5?{actorId:id,perch:creature.perch,airborne:false,grounded:true,position}:null;
  }
  function observation(input,revision,kind,sourceRef){
    return {mode:'survival',id:scenario.id+':'+revision,scope:observedScope,revision,kind,sourceRef,
      committedMs:input.committedMs,phaseMs:input.phaseMs};
  }
  function transition(state,input,nextRevision){
    if(state.completed||!input||!validMoment(input))return null;
    const {action,committedMs,phaseMs,proof}=input;
    const expected={action,committedMs,phaseMs,proof};
    if(text(input)!==text(expected))return null;
    const hour=phaseMs*24/SKY_DAY_MS;
    if(action===openingKind){
      if(state.opening||hour<scenario.opensAt||hour>=scenario.closesAt)return null;
      const opening=observation(input,nextRevision,visit,scenario.anchor);
      if(needsDungeon){
        const dungeonRevision=proof?.dungeonRevision;
        if(!Number.isSafeInteger(dungeonRevision)||dungeonRevision<0||
           text(proof)!==text({point:start,dungeonRevision}))return null;
        return {opening:{...opening,dungeonRevision},completed:null};
      }
      return text(proof)===text(start)?{opening,completed:null}:null;
    }
    const open=state.opening;
    if(!open)return null;
    if(action===expiryKind)return proof===null&&committedMs-open.committedMs>scenario.durationMs?initial:null;
    if(action!==endingKind||text(proof)!==text(canonicalGoal(proof))||proof===null)return null;
    if(edition.gathering&&(proof.takenAt<=open.committedMs||proof.takenAt>committedMs))return null;
    if(needsDungeon&&proof.revision<=open.dungeonRevision)return null;
    const finish=observation(input,nextRevision,goalKind,goal);
    const result=proposeFrontierScenarioOutcome({source,id:scenario.id,open,finish,
      verifyObservation:witness=>witness===open||witness===finish});
    return result?{opening:null,completed:{open,finish,recognition:result.recognition}}:null;
  }
  const requestFor=(input,revision)=>({actorId,source:input.action,sourceRevision:profile.sourceVersion,
    attemptId:scenario.id+':'+(revision+1),expectedRevision:revision,evidence:text(input)});
  const matches=(request,expected)=>Object.keys(expected).every(key=>request[key]===expected[key]);
  const owner=await openGameplayTransactions({indexedDB,scope,initialState:text(initial),canInitialize:isCurrent,
    readContext:()=>({...actorScope,mode:'survival',active:isCurrent(),writable:isCurrent()}),
    validateState:raw=>{
      const state=JSON.parse(raw);
      return Boolean(state&&Object.keys(state).length===2&&Object.hasOwn(state,'opening')&&Object.hasOwn(state,'completed'));
    },
    plan(request,before){
      if(!pending||!matches(request,requestFor(pending,revision)))return null;
      const after=transition(JSON.parse(before),pending,revision+1);
      return after?{claim:request.attemptId,state:text(after),outcome:text(after)}:null;
    },
  });
  async function refresh(){
    const snapshot=await owner.snapshot();
    if(!snapshot.ok)return false;
    const {state,receipts}=JSON.parse(snapshot.raw);
    let replay=initial;
    for(const [index,receipt] of receipts.entries()){
      const input=JSON.parse(receipt.request.evidence),request=requestFor(input,index);
      replay=transition(replay,input,index+1);
      if(!replay||receipt.claim!==request.attemptId||receipt.revision!==index+1||receipt.outcome!==text(replay)||
         !matches(receipt.request,request))return false;
    }
    if(text(replay)!==state)return false;
    latest=replay;
    revision=receipts.length;
    return true;
  }
  try{
    const loaded=await owner.read();
    if(!loaded.ok&&loaded.reason==='missing-profile')await owner.initialize();
    if(!await refresh())throw Error('Frontier scenario records could not be recovered');
  }catch(error){
    owner.close();
    throw error;
  }

  function record(action,proof,moment){
    const input={action,...moment,proof};
    if(!transition(latest,input,revision+1))return null;
    const request=requestFor(input,revision);
    pending=input;
    return owner.commit(request).catch(()=>owner.recover(request)).then(async result=>{
      if(!await refresh()||!result.ok||result.replayed)return null;
      resetRoute();
      return action===openingKind?scenario.name+' · '+scenario.briefing:
        action===expiryKind?'The Frontier watch interval has ended':latest.completed.recognition;
    }).finally(()=>{pending=null;});
  }

  function mountedGoal(player,inspecting){
    if(!player)return null;
    if(goalKind===visit){
      const observed=observeExpeditionIsland(source,world,player,resident);
      return crossed===spans.length&&observed?.id===goal?visitProof:null;
    }
    if(goalKind===structureKind){
      const observed=inspecting&&observeArchipelagoStructure(masonry,world,player,resident);
      return observed?.id===goal?{point:masonry.structure.point,signature:masonry.structure.signature}:null;
    }
    if(edition.gathering)return canonicalGoal(readGathering(goal));
    if(cavern)return canonicalGoal(observeMountedFrontierCavern(world,player,resident));
    if(room)return canonicalGoal(observeExpeditionRoom(source,world,player,resident));
    if(needsDungeon){
      const evidence=readDungeon()?.evidence;
      if(evidence?.dungeonId!==dungeon.id||evidence.scope.profileId!==profileId||
         evidence.scope.worldId!==scope.worldId||evidence.scope.generation!==profile.sourceVersion)return null;
      return canonicalGoal(goalKind===puzzleKind?evidence.puzzle:evidence.reward);
    }
    const live=readSightings?.().find(row=>row.source===goal);
    return canonicalGoal(live);
  }

  function advance(inspecting=false){
    if(pending||latest.completed||!isCurrent())return null;
    const player=readPlayer(),moment={committedMs:readTime(),phaseMs:readPhase()};
    if(!validMoment(moment))return null;
    if(!latest.opening){
      if(inspecting)return null;
      const at=observeExpeditionIsland(source,world,player,resident);
      if(at?.id!==scenario.anchor)return null;
      if(!needsDungeon)return record(openingKind,start,moment);
      const progress=readDungeon();
      return progress?record(openingKind,{point:start,dungeonRevision:progress.revision},moment):null;
    }
    if(moment.committedMs-latest.opening.committedMs>scenario.durationMs)return record(expiryKind,null,moment);
    const proof=mountedGoal(player,inspecting);
    return proof?record(endingKind,proof,moment):null;
  }

  return Object.freeze({
    advance:()=>advance(),
    inspect:()=>advance(true),
    sampleMovement:spans?(before,after,result,dt)=>{
      if(!latest.opening){resetRoute();return;}
      if(!readPlayer()){spans[crossed]?.reset();return;}
      if(lastRoutePose&&['x','feet','z'].some(axis=>lastRoutePose[axis]!==before[axis]))resetRoute();
      if(spans[crossed]?.sample(before,after,result,dt))crossed++;
      lastRoutePose={x:after.x,feet:after.feet,z:after.z};
    }:null,
    resetMovement:resetRoute,
    readLore:()=>isCurrent()&&(latest.opening||latest.completed)?{name:'Frontier watches',entries:[
      {name:scenario.name,text:latest.completed?.recognition??scenario.briefing},
    ]}:null,
    readEvidence:()=>isCurrent()&&latest.completed?{scope:actorScope,sourceVersion:profile.sourceVersion,
      source:scenario.id,revision:latest.completed.finish.revision}:null,
    dispose:owner.close,
  });
}
