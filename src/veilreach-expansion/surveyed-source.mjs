import {waterImmersion} from '../physics.mjs';
import {collides} from '../voxel.mjs';
import {createSkylands,VEILREACH_SOURCE_V2} from '../veilreach/generation.mjs';
import {gleamstepSites,placeGleamstepRavine} from './gleamstep-ravine.mjs';
import {openCelestialFrontierSource} from './source.mjs';
import {placeNeedlewalk,placeWindcutGate,windcutSites} from './windcut-gate.mjs';
import {gleamstepVent,isFrontierLaunchGround,windcutVent} from './windcut-lift.mjs';

// Bound startup work to the same central region and prioritize historical sites.
function* surveyPoints(sites){
  yield* sites;
  const grid=[];
  for(let x=224;x<=544;x+=16)for(let z=224;z<=544;z+=16)
    grid.push([x,z,Math.min(...sites.map(([sx,sz])=>(sx-x)**2+(sz-z)**2))]);
  grid.sort((a,b)=>a[2]-b[2]);
  for(const [x,z] of grid)yield [x,z];
}

function drySupport(world,x,feet,z,gleamstep){
  return isFrontierLaunchGround(world.get(Math.floor(x),feet-1,Math.floor(z)),gleamstep)&&
    !collides(world,x,feet,z)&&waterImmersion(world,{x,z,feet})===0;
}

export function surveyFrontierLaunch(world,{x,z,upper},gleamstep){
  if(collides(world,x,upper,z))return null;
  // The first solid body overlap below the vent must be its landing surface.
  // A ceiling, tree, or upper shelf must never admit a floor underneath it.
  for(let y=Math.ceil(upper);y>=0;y--){
    if(!collides(world,x,y,z))continue;
    const feet=y+1;
    if(feet>Math.min(100,Math.floor(upper)-36)||
       !drySupport(world,x,feet,z,gleamstep))return null;
    const walkOff=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>
      drySupport(world,x+dx,feet,z+dz,gleamstep)&&!collides(world,x+dx/2,feet,z+dz/2));
    return walkOff?feet:null;
  }
  return null;
}

function* surveyedSites(sites,place,launches,allowSite){
  for(const point of surveyPoints(sites)){
    const site=place(point);
    if(!site)continue;
    const supports=launches(site);
    if(supports.every(feet=>feet!==null)&&allowSite(site))yield {site,supports};
  }
}

function tryNeedlewalkPair(terrain,gatePlans,ravinePlans,allowSite){
  let ravines;
  for(const gate of gatePlans){
    const spur=placeNeedlewalk(terrain,gate.site,null);
    if(!spur||!allowSite(spur))continue;
    ravines??=[...ravinePlans];
    for(const ravine of ravines){
      const point=[ravine.site.x,ravine.site.z];
      if(!placeGleamstepRavine(terrain,gate.site,[point]))continue;
      if(placeNeedlewalk(terrain,gate.site,ravine.site))return {gate,ravine,spur};
    }
  }
  return null;
}

// Pass the original world before installation of this provider (native terrain,
// canonical liquid state, no player edits). The selected layout is seed-derived.
export function openSurveyedCelestialFrontierSource(seed,natural,options={}){
  const {allowSite=()=>true,windcutHollow=false,needlewalk=false}=typeof options==='function'?{allowSite:options}:options;
  const inherited=createSkylands(seed,VEILREACH_SOURCE_V2);
  const surveyGates=()=>surveyedSites(windcutSites,point=>placeWindcutGate(inherited,[point]),
    site=>[surveyFrontierLaunch(natural,windcutVent(site),false)],allowSite);
  const surveyRavines=gate=>surveyedSites(gleamstepSites,point=>placeGleamstepRavine(inherited,gate,[point]),
    site=>[-1,1].map(side=>surveyFrontierLaunch(natural,gleamstepVent(site,side),true)),allowSite);
  let gatePlan=surveyGates().next().value??null;
  let ravinePlan=surveyRavines(gatePlan?.site).next().value??null;
  let spur=needlewalk?placeNeedlewalk(inherited,gatePlan?.site,ravinePlan?.site):null;
  if(spur&&!allowSite(spur))spur=null;
  // Retain the previously admitted pair. Search the same surveyed sites only
  // when the advanced route cannot mount its original Needlewalk beside them.
  if(needlewalk&&(!ravinePlan||!spur)){
    const paired=tryNeedlewalkPair(inherited,surveyGates(),surveyRavines(null),allowSite);
    if(paired){gatePlan=paired.gate;ravinePlan=paired.ravine;spur=paired.spur;}
  }
  const gate=gatePlan&&Object.freeze({...gatePlan.site,launch:gatePlan.supports[0]});
  const ravine=ravinePlan&&Object.freeze({...ravinePlan.site,launches:Object.freeze(ravinePlan.supports)});
  return openCelestialFrontierSource(seed,{rushes:true,
    surveyedSites:{gate,ravine,needlewalk:spur},windcutHollow,needlewalk});
}
