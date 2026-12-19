import {BLOCK,worldKey} from '../voxel.mjs';
import {createM7MobCollisionReader} from '../mobs/ecosystem-world-geometry.mjs';
import {createMobHostView} from '../mobs/host-view.mjs';
import {runtimeSectionForY} from '../world-height.mjs';
import {model} from '../../mob-preview/models.mjs';
import {archipelagoWildlife,findArchipelagoWildlifeSite} from './frontier-archipelago-wildlife.mjs';
import {FRONTIER_FAUNA_SEED,frontierFaunaLayoutForGenerator} from './frontier-archipelago-catalog.mjs';
import {worldGeneratorForArchipelagoBotany} from './frontier-botany-catalog.mjs';
import {frontierScenarioForGenerator,worldGeneratorForFrontierScenario} from './frontier-scenario-profiles.mjs';
import {worldGeneratorForStructure} from './frontier-structure-catalog.mjs';

const cloudwell='cloudwell-ring';
const cloudwellGenerator=worldGeneratorForArchipelagoBotany(cloudwell);
const halflightGenerator=worldGeneratorForStructure('halflight-cairns');
const lanternConfluence='lantern-confluence';
export const BELLFLOAT_SPECIES='frontier-astral-bellfloat';
export const SPRINGHARE_SPECIES='frontier-skyroot-springhare';
const springhareGenerator=worldGeneratorForFrontierScenario('springhare-dusk');
const halflightResidents=[
  {id:BELLFLOAT_SPECIES,island:'lantern-basin',perch:[634.5,142,594.5],phase:'night',territorial:true},
];
export const WALLRUNNER_SPECIES='frontier-frostcrown-wallrunner';
const wallrunnerRetreat=Object.freeze({
  foot:[576.5,152,521.5],lip:[576.5,155,522.5],
  face:[[576,152,522],[576,153,522],[576,154,522]],
});
const layouts=new Map([
  ['windfold-chain',[
    {id:'frontier-cloudveil-needlebeak',island:'windfold-verge',perch:[499.5,142,521.5]},
    {id:'frontier-cloudveil-split-jay',island:'windfold-verge',perch:[501.5,143,521.5]},
  ]],
  ['storm-outworks',[
    {id:'frontier-storm-gale-glider',island:'storm-northwest-turn',perch:[555.5,157,454.5]},
    {id:'frontier-storm-bristleclamp',island:'storm-northwest-turn',perch:[558.5,165,465.5]},
  ]],
  ['bell-ravine',[
    {id:'frontier-hollowstone-ringbat',island:'bell-ledge',perch:[600.5,152,587.5],phase:'dusk'},
  ]],
  ['skyroot-fork',[
    {id:SPRINGHARE_SPECIES,island:'skyroot-saddle',perch:[546.5,156,527.5],phase:'dusk'},
  ]],
  [cloudwell,[
    {id:WALLRUNNER_SPECIES,island:'cloudwell-terraces',perch:[577.5,152,521.5],retreat:wallrunnerRetreat},
  ]],
]);
const catalog=new Map(archipelagoWildlife.map(row=>[row.species.id,row]));
const samePoint=(a,b)=>Boolean(a?.length===3&&b?.length===3&&a.every((value,axis)=>value===b[axis]));
const isFlyer=profile=>profile.species.movement.capabilities.includes('fly');
export const NEEDLEBEAK_MOLT_SPECIES='frontier-cloudveil-needlebeak';
export const surveyedFrontierObservationLayout=generator=>
  generator===cloudwellGenerator?cloudwell:generator===halflightGenerator?lanternConfluence:frontierFaunaLayoutForGenerator(generator);

export function needlebeakMoltPerch(world){
  const base=world.base??world;
  if(base.seed!==FRONTIER_FAUNA_SEED||base.celestialFrontierArchipelago?.id!=='windfold-chain'||
     frontierFaunaLayoutForGenerator(base.generationProfile?.generator)!=='windfold-chain')return null;
  return layouts.get('windfold-chain').find(row=>row.id===NEEDLEBEAK_MOLT_SPECIES).perch;
}

export function bellfloatShedPerch(world){
  const base=world.base??world;
  return base.seed===FRONTIER_FAUNA_SEED&&base.generationProfile?.generator===halflightGenerator&&
    base.celestialFrontierArchipelago?.id===lanternConfluence?halflightResidents[0].perch:null;
}

export function springhareShedPerch(world){
  const base=world.base??world;
  return base.seed===FRONTIER_FAUNA_SEED&&base.generationProfile?.generator===springhareGenerator&&
    base.celestialFrontierArchipelago?.id==='skyroot-fork'?layouts.get('skyroot-fork')[0].perch:null;
}

export function wallrunnerEncounterPerch(world){
  const base=world.base??world;
  return base.seed===FRONTIER_FAUNA_SEED&&base.generationProfile?.generator===cloudwellGenerator&&
    base.celestialFrontierArchipelago?.id===cloudwell?layouts.get(cloudwell)[0].perch:null;
}

export function surveyedFrontierFauna(world,{readTime=Date.now}={}){
  const base=world.base??world,archipelago=base.celestialFrontierArchipelago;
  const generator=base.generationProfile?.generator;
  const layout=surveyedFrontierObservationLayout(generator)??frontierScenarioForGenerator(generator)?.layout;
  const rows=base.seed===FRONTIER_FAUNA_SEED?(generator===halflightGenerator?halflightResidents:layouts.get(layout)):null;
  if(!rows||layout!==archipelago?.id)return [];
  const source={archipelago,profile:base.upperSourceProfile,get:(...cell)=>base.naturalAndLandmarkBlock(...cell)};
  const nativeWorld={get:source.get,generationProfile:base.generationProfile};
  const physical=createMobHostView(createM7MobCollisionReader(nativeWorld),
    {sectionAt:runtimeSectionForY,resident:()=>true,revision:()=>0});
  const originalSupport=(x,y,z)=>{
    const cell=[x,y,z],block=source.get(...cell);
    return block!==BLOCK.AIR&&world.get(...cell)===block&&!world.edits?.has(worldKey(...cell))&&
      !world.getPack2State?.(...cell)&&!world.pack3Runtime?.get?.(cell)&&
      !world.manual14Layer?.get?.(cell)&&!world.pack5Layer?.cell?.(cell);
  };
  return rows.flatMap(row=>{
    const profile=catalog.get(row.id),island=archipelago.islands.find(({id})=>id===row.island);
    if(!island)return [];
    const allowedSupport=(x,y,z)=>row.perch[0]===x+.5&&row.perch[2]===z+.5&&source.get(x,y,z)!==BLOCK.AIR;
    const selected=findArchipelagoWildlifeSite({...source,archipelago:{...archipelago,islands:[island]}},row.id,
      physical,row.phase??'day',allowedSupport);
    if(!samePoint(selected?.point,row.perch))return [];
    return [openResident(profile,selected.point,originalSupport,readTime,row,generator===springhareGenerator)];
  });
}
const models=new Map();
function openResident(profile,perch,originalSupport,readTime,{retreat:retreatPlan,territorial=false},springhareShed){
  const {species}=profile,flyer=isFlyer(profile);
  if(!models.has(species.id))models.set(species.id,model(profile.shape));
  const [px,py,pz]=perch;
  const canPerch=query=>query.residentAt(perch)&&query.grounded(perch,species.body)&&
    originalSupport(Math.floor(px),py-1,Math.floor(pz));
  const molt=species.id===NEEDLEBEAK_MOLT_SPECIES||species.id===BELLFLOAT_SPECIES?
    trackAirborneYield(species.id,perch,canPerch,readTime):null;
  const groundedShed=springhareShed&&species.id===SPRINGHARE_SPECIES?
    trackGroundedShed(species,perch,originalSupport,canPerch,readTime):null;
  const yieldOwner=molt??groundedShed;
  const retreat=retreatPlan&&openCliffRetreat(retreatPlan,species,originalSupport);
  return Object.freeze({
    species,perch,flyer,count:1,mesh:models.get(species.id),
    active:phase=>profile.active.includes(phase),
    observe(query,observer){
      const distance=Math.hypot(observer[0]-px,observer[1]-py,observer[2]-pz);
      return distance>=2&&distance<=19&&canPerch(query)?perch:null;
    },
    ...(flyer?{resumeAtPerch(){molt?.clearAirborne();}}:{}),
    ...(yieldOwner?{afterMovement:yieldOwner.afterMovement,nearbyMolt:yieldOwner.nearbyMolt}:{}),
    ...(territorial||retreat?{territorialCombat:true}:{}),
    ...(retreat?{
      climbableAt:retreat.climbableAt,
      readEncounterPoint(mob,query){
        if(mob.species!==species||!samePoint(mob.origin,perch)||!canPerch(query)||
          !query.grounded(mob.position,species.body))return null;
        const [x,y,z]=mob.position,support=[Math.floor(x),Math.floor(y-.035),Math.floor(z)];
        return originalSupport(...support)?mob.position:null;
      },
    }:{}),
    readObservation(mob,query,observer,eye,forward){
      if(!samePoint(mob.origin,perch)||!canPerch(query)||mob.health<=0||
        flyer&&(mob.grounded||mob.motionMode!=='fly'||mob.position[1]<py+1))return null;
      const [x,y,z]=mob.position,center=[x,y+species.body.height*.6,z];
      const delta=center.map((value,axis)=>value-eye[axis]),range=Math.hypot(...delta);
      if(range<1||range>16||Math.hypot(observer[0]-px,observer[2]-pz)>20||
        delta.reduce((dot,value,axis)=>dot+value*forward[axis],0)<.9*range||
        query.volume(mob.position,species.body)!=='clear'||!query.lineOfSight(eye,center))return null;
      return {source:species.id,actorId:mob.id,perch,airborne:flyer,
        ...(flyer?{}:{grounded:mob.grounded,position:mob.position})};
    },
    directive(mob,query,age,observer){
      if(retreat)return retreat.directive(mob,query,observer);
      const [x,y,z]=mob.position;
      const distance=Math.hypot(x-observer[0],y-observer[1],z-observer[2]);
      if(territorial&&distance<=species.perception.sight&&
         Math.hypot(observer[0]-px,observer[1]-py,observer[2]-pz)<=species.behavior.territory)return null;
      if(!flyer){
        if(distance<2.5){
          groundedShed?.recordIntent(mob,'warn');
          return {state:'warn',heading:[0,0]};
        }
        const angle=age*.52,dx=px+Math.sin(angle)*1.55-x,dz=pz+Math.cos(angle)*1.55-z;
        const range=Math.hypot(dx,dz);
        if(range<.12||!query.grounded([x+dx/range*.38,y,z+dz/range*.38],species.body)){
          groundedShed?.recordIntent(mob,'forage');
          return {state:'forage',heading:[0,0]};
        }
        groundedShed?.recordIntent(mob,'roam');
        return {state:'roam',heading:{direction:[dx/range,dz/range],mode:'walk',pace:.55}};
      }
      const cycle=age%20;
      if(mob.grounded&&cycle<3&&distance>=2.5)return {state:'perch',heading:[0,0]};
      let target=perch;
      if(cycle<13){
        const angle=Math.max(0,cycle-5)*.52;
        target=[px+1.35*Math.sin(angle),py+2.2,pz+1.35*(Math.cos(angle)-1)];
      }
      const dx=target[0]-x,dy=target[1]-y,dz=target[2]-z,range=Math.hypot(dx,dy,dz);
      if(range<.04)return {state:'perch',heading:[0,0]};
      const step=Math.min(.3/range,1);
      const next=[x+dx*step,y+dy*step,z+dz*step];
      if(query.volume(next,species.body)!=='clear')return {state:'hold-flight',heading:{direction:[0,0],mode:'fly'}};
      return {state:target===perch?'return-to-perch':'circle-updraft',
        heading:{direction:[dx/range,dz/range],vertical:dy/range,mode:'fly',pace:Math.min(1,range*1.6)}};
    },
  });
}

function openCliffRetreat({foot,lip,face},species,originalSupport){
  const [x,y,z]=foot;
  const nativeCells=[[Math.floor(x),y-1,Math.floor(z)],...face];
  const ready=query=>nativeCells.every(cell=>originalSupport(...cell)&&
    query.residentAt(cell.map(value=>value+.5)))&&query.grounded(foot,species.body)&&query.grounded(lip,species.body);
  let actor=null,retreating=false,landed=false;
  return {
    climbableAt(point,query){
      const [px,py,pz]=point;
      return Math.abs(px-x)<=.19&&py>=y-.035&&py<lip[1]&&pz>=z&&pz<z+.65&&ready(query);
    },
    directive(mob,query,observer){
      if(actor!==mob.id){actor=mob.id;retreating=false;landed=false;}
      const [px,py,pz]=mob.position;
      if(landed){
        if(mob.grounded&&ready(query))return {state:'ledge-guard',heading:[0,0]};
        landed=false;retreating=false;
      }
      if(!retreating&&(mob.health===species.combat.health||Math.hypot(px-observer[0],py-observer[1],pz-observer[2])>3||
          Math.abs(py-y)>.04||Math.hypot(px-x,pz-z)>3))return null;
      if(!ready(query)){retreating=false;return null;}
      retreating=true;
      if(mob.grounded&&py>=lip[1]-.035&&pz>=lip[2]-.07&&Math.abs(px-lip[0])<=.19){
        landed=true;
        return {state:'ledge-guard',heading:[0,0]};
      }
      if(Math.abs(py-y)<=.04&&Math.abs(pz-z)<=.09&&Math.abs(px-x)>.04)
        return {state:'retreat-approach',heading:{direction:[Math.sign(x-px),0],pace:.6}};
      if(Math.abs(px-x)<=.19&&pz>=z-.09&&pz<lip[2]-.07)
        return {state:'retreat-climb',heading:{direction:[0,1],climb:true,pace:.72}};
      return {state:'retreat-approach',destination:foot};
    }
  };
}

function nearOriginalYield(query,observer,perch,canPerch){
  return canPerch(query)&&Math.abs(perch[1]-observer[1])<.65&&
    Math.hypot(perch[0]-observer[0],perch[2]-observer[2])<1.65&&
    query.lineOfSight([observer[0],observer[1]+1.35,observer[2]],[perch[0],perch[1]+.09,perch[2]]);
}

function trackGroundedShed(species,perch,originalSupport,canPerch,readTime){
  const sourceCell=perch.map(Math.floor);
  let intent=null,walk=null,shed=null;
  return {
    recordIntent(mob,state){
      intent={creature:mob.id,state,position:mob.position};
    },
    afterMovement(mob,query){
      const [x,y,z]=mob.position;
      const cell=[Math.floor(x),Math.floor(y),Math.floor(z)];
      if(!samePoint(mob.origin,perch)||mob.health<=0||intent?.creature!==mob.id||!canPerch(query)||
         !mob.grounded||!query.grounded(mob.position,species.body)||
         !originalSupport(cell[0],Math.floor(y-.035),cell[2])){
        walk=null;
        return;
      }
      const time=readTime();
      if(!Number.isSafeInteger(time)||time<0)return;
      if(intent.state==='roam'&&Math.hypot(x-intent.position[0],z-intent.position[2])>.001){
        if(walk?.creature!==mob.id)walk={creature:mob.id,walkedAt:time};
      }
      if(intent.state!=='forage'||!samePoint(cell,sourceCell)||walk?.creature!==mob.id||time<=walk.walkedAt)return;
      shed=Object.freeze({origin:perch,species:species.id,creature:mob.id,walkedAt:walk.walkedAt,shedAt:time});
      walk=null;
    },
    nearbyMolt(query,observer){
      return shed&&nearOriginalYield(query,observer,perch,canPerch)?[shed]:[];
    },
  };
}

function trackAirborneYield(species,perch,canPerch,readTime){
  let airborne=null, molted=null;
  return {
    clearAirborne(){airborne=null;},
    afterMovement(mob,query){
      if(!samePoint(mob.origin,perch)||mob.health<=0||!canPerch(query)){
        airborne=null;
        return;
      }
      if(!mob.grounded&&mob.motionMode==='fly'&&mob.position[1]>=perch[1]+1.45&&
         query.volume(mob.position,mob.species.body)==='clear'){
        if(airborne?.bird!==mob.id)airborne={bird:mob.id,airborneAt:readTime()};
        return;
      }
      if(!mob.grounded||airborne?.bird!==mob.id||Math.hypot(...mob.position.map((n,axis)=>n-perch[axis]))>.16)return;
      const landedAt=readTime();
      if(Number.isSafeInteger(airborne.airborneAt)&&Number.isSafeInteger(landedAt)&&landedAt>airborne.airborneAt)
        molted=Object.freeze({origin:perch,species,bird:mob.id,airborneAt:airborne.airborneAt,landedAt});
      airborne=null;
    },
    nearbyMolt(query,observer){
      return molted&&nearOriginalYield(query,observer,perch,canPerch)?[molted]:[];
    },
  };
}
