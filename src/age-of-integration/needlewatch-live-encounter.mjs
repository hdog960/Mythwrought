import { dungeonCreatureProfile, dungeonHazardHits } from '../forgotten-depths/dungeon-creature-combat.mjs';
import { normalizeSpecies } from '../mobs/species.mjs';
import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { planNeedlewatchWarden, readWardenHazard } from '../veilreach-expansion/needlewatch-warden.mjs';

export const needlewatchWardenIdentity=(sourceVersion,seed)=>
  'veilreach:'+sourceVersion+':'+seed+'/encounter:needlewatch-warden:boss';

export function createNeedlewatchLiveEncounter({world,readPlayer,readRegister,readEngine,resident,readRevision,notify}) {
  const base=world.base??world,vault=base.celestialFrontierNeedlewalkVault,relay=base.celestialFrontierNeedlewatchRelay;
  if(!vault||!relay)return null;
  const native=(...cell)=>base.naturalAndLandmarkBlock(...cell);
  const plan=planNeedlewatchWarden({needlewalk:base.celestialFrontierNeedlewalk,relay,vault,get:native});
  if(!plan)return null;

  const actorId=needlewatchWardenIdentity(vault.sourceVersion,base.seed);
  const modelId=plan.proposal.id;
  const baseline=dungeonCreatureProfile('fd-species:forgotten-knight');
  const species=normalizeSpecies({...baseline,id:modelId,displayName:plan.proposal.name,
    body:{...baseline.body,radius:plan.proposal.radius,height:plan.proposal.height},
    render:{...baseline.render,model:modelId}}, {dungeon:true});
  const [x,feet,z]=plan.anchor,center=[x+.5,feet,z+.5];
  const [minX,minY,minZ,maxX,maxY,maxZ]=plan.bounds;
  const inArena=([px,py,pz])=>px>=minX&&px<maxX+1&&py>=minY-.025&&py<maxY+1&&pz>=minZ&&pz<maxZ+1;
  const sourceCell=(...cell)=>{
    if(!resident(cell)||world.edits?.has(worldKey(...cell)))return null;
    const block=native(...cell);
    return world.get(...cell)===block?block:null;
  };
  const intact=()=>{const support=sourceCell(x,feet-1,z);return support!==null&&support!==BLOCK.AIR&&
    sourceCell(x,feet,z)===BLOCK.AIR&&sourceCell(x,feet+1,z)===BLOCK.AIR;};
  const occupied=point=>readEngine()?.all().some(mob=>mob.id!==actorId&&mob.state!=='dormant'&&
    Math.abs(mob.position[0]-point[0])<mob.species.body.radius+species.body.radius&&
    Math.abs(mob.position[2]-point[2])<mob.species.body.radius+species.body.radius&&
    mob.position[1]<point[1]+species.body.height&&mob.position[1]+mob.species.body.height>point[1]);
  const terminal=()=>Boolean(readRegister()?.wardenReward);
  const readActor=()=>readEngine()?.get(actorId);
  let nextMove=0,sequence=0,attack=null,lastStrike=null;

  function observer() {
    if(readRegister()?.relayInscription!==relay.inscription||!intact())return null;
    const player=readPlayer();
    if(!player)return null;
    const position=[player.x,player.feet,player.z];
    if(!position.every(Number.isFinite)||!inArena(position)||!resident(position.map(Math.floor))||
      collides(world,...position))return null;
    return {position,grounded:player.onGround===true&&collides(world,player.x,player.feet-.002,player.z)};
  }

  const authority=Object.freeze({
    profile:(id,type)=>id===actorId&&type===modelId?species:null,
    authorize(request){
      const live=observer();
      return request.id===actorId&&request.modelId===modelId&&request.revision===readRevision()&&
        request.center.every((coordinate,index)=>coordinate===center[index])&&!terminal()&&
        live?.grounded===true&&Math.hypot(...live.position.map((coordinate,index)=>coordinate-center[index]))>
          species.body.radius+.34&&!occupied(center);
    },
    restore:()=>false,
    lifecycle(mob,state){
      if(mob.id!==actorId||mob.encounter!==true||mob.species.id!==modelId)return false;
      if(state==='removed')return mob.state==='downed'&&mob.health===0&&terminal();
      return state==='idle'&&mob.state==='dormant'&&!terminal()&&observer()!==null;
    },
  });

  function reconcile() {
    const engine=readEngine(),mob=readActor();
    if(!engine)return;
    if(terminal()){
      if(mob?.state==='downed')engine.transition(actorId,'removed');
      attack=null;
      return;
    }
    if(!observer()){
      if(mob?.state==='idle'||mob?.state==='active')engine.transition(actorId,'dormant');
      attack=null;
      return;
    }
    if(!mob)engine.admitEncounter({id:actorId,modelId,center,revision:readRevision()});
    else if(mob.state==='dormant')engine.transition(actorId,'idle');
  }

  function step(elapsed,target) {
    const live=observer(),mob=readActor();
    if(!live||!mob||terminal()||mob.health<=0||mob.state==='dormant'||target?.alive!==true){
      attack=null;
      return null;
    }
    const tick=Math.floor(elapsed*30+1e-6),revision=String(readRevision());
    if(attack&&attack.revision!==revision){
      attack=null;
      return null;
    }
    if(attack?.mode==='recovering'&&tick>=attack.nextAt)attack=null;
    if(attack?.mode==='warning'&&tick>=attack.nextAt){
      const result=readWardenHazard(plan,{...attack.observation,tick},sourceCell,()=>String(readRevision()));
      attack={...attack,mode:'recovering',nextAt:tick+attack.move.recoveryTicks};
      const hit=dungeonHazardHits(result,target.position);
      lastStrike={ability:attack.move.ability,hit,cells:result?.cells.length??0,body:[...target.position]};
      return hit?actorId:null;
    }
    if(attack||!live.grounded||Math.hypot(...live.position.map((coordinate,index)=>coordinate-center[index]))>species.combat.reach)return null;

    const [tx,,tz]=live.position,dx=tx-center[0],dz=tz-center[2];
    const facing=Math.abs(dx)>=Math.abs(dz)?[Math.sign(dx),0]:[0,Math.sign(dz)];
    if(!facing.some(Boolean))return null;
    const move=plan.proposal.moves[nextMove];
    const observation={actorId,speciesId:modelId,ability:move.ability,actionId:actorId+'/'+sequence,
      revision,origin:plan.anchor,facing,phase:'strike',tick};
    const hazard=readWardenHazard(plan,observation,sourceCell,()=>String(readRevision()));
    if(!hazard)return null;
    attack={mode:'warning',move,observation,hazard,revision,nextAt:tick+move.warningTicks,yaw:Math.atan2(...facing)};
    nextMove=(nextMove+1)%plan.proposal.moves.length;
    sequence++;
    notify(move.cue);
    return null;
  }

  function draw() {
    const mob=readActor();
    if(!mob||mob.state==='dormant'||!observer()||terminal())return null;
    return {...mob,yaw:attack?.yaw??mob.yaw,visual:attack?.mode==='warning'?'prepare-attack':'arena'};
  }

  function downed(){
    const mob=readActor(),live=observer();
    if(!live?.grounded||terminal()||mob?.state!=='downed'||mob.health!==0||
       Math.hypot(...live.position.map((coordinate,index)=>coordinate-center[index]))>species.combat.reach)return null;
    return mob;
  }

  return Object.freeze({actorId,authority,reconcile,step,draw,downed,
    warning:()=>attack?.mode==='warning'&&attack.revision===String(readRevision())&&draw()?.health>0?attack.hazard:null,
    status:()=>attack?{ability:attack.move.ability,mode:attack.mode,cells:attack.hazard.cells.length,lastStrike}:null});
}

