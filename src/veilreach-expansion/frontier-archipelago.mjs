import {BLOCK} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';
import {runtimeSectionForY,UPPER_MIN_Y,PHYSICAL_MAX_Y} from '../world-height.mjs';
import {createUpperNaturalRegistry} from '../world-height-natural-contract.mjs';
import {createSkylands,VEILREACH_SOURCE_V2,veilreachSeedRoll} from '../veilreach/generation.mjs';
import {surveyFrontierLaunch} from './surveyed-source.mjs';

import {archipelagoLayouts,island,layout} from './frontier-archipelago-catalog.mjs';
import {originalLandform} from './frontier-landform-catalog.mjs';
import {sculptedColumn} from './frontier-sculpted-columns.mjs';
export {archipelagoLayouts} from './frontier-archipelago-catalog.mjs';

// Ring shoulders, skewed shelves, and tiered relief are separate geological
// surfaces. Their natural saddles leave continuous approaches to the spurs.
function islandColumn(site,x,z){
  const dx=x-site.x,dz=z-site.z;
  const u=dx/site.radius,v=dz/site.radiusZ;
  const norm=Math.hypot(u,v);
  if(norm>1)return null;
  const offPath=Math.min(Math.abs(dx),Math.abs(dz));
  if(site.sculpted)return sculptedColumn(site,u,v,offPath,norm);
  let rise=0,underside=6;
  switch(site.relief){
    case 'meadow':
      rise=6*(1-norm)*(1+.3*u);
      underside=5+6*(1-norm);
      break;
    case 'twin-ridge':
      rise=19*Math.max(0,1-Math.min(Math.hypot((u-.35)*2,v-.45),Math.hypot((u+.28)*2,v+.42)));
      underside=7+20*(1-norm);
      break;
    case 'cliff':
      rise=15*Math.max(0,1-Math.abs(v-.55)*1.9)*(1-.45*Math.abs(u));
      underside=5+23*(1-norm)*(1+.4*u);
      break;
    case 'stair':
      rise=4*Math.floor(3*Math.max(0,1-norm))+.75*Math.abs(dz);
      underside=5+12*(1-norm);
      break;
    case 'caldera':
      rise=26*Math.max(0,1-4*Math.abs(norm-.66));
      underside=9+38*(1-norm);
      break;
    case 'hook':
      if(offPath>3&&v>0&&Math.hypot(u-.34,v-.57)<.37)return null;
      rise=12*Math.max(0,1-Math.abs(u+v)*.65)*norm;
      underside=4+14*(1-norm);
      break;
    case 'overhang':
      rise=14*Math.max(0,1-Math.hypot((u+.25)*1.25,(v-.38)*1.8));
      underside=4+26*Math.max(0,1-Math.hypot((u+.34)*1.3,v*1.15));
      break;
    case 'slot-canyon':
      if(offPath>4&&u>0&&v<0&&Math.abs(u+v-.13)<.11)return null;
      rise=18*Math.max(0,1-Math.abs(Math.abs(u+v-.13)-.35)*3);
      underside=5+25*(1-norm);
      break;
    case 'scree-fan':
      rise=17*Math.max(0,1-Math.abs(u-.18+.6*v))*Math.max(0,.65-v);
      underside=4+15*(1-norm)*(1-.6*v);
      break;
    case 'split-plateau':
      rise=norm<.78&&u*v>.08?16:norm<.92?7:0;
      underside=8+27*(1-norm);
      break;
    case 'pinnacle':
      rise=29*Math.max(0,1-2.2*Math.hypot(u-.39,v+.39));
      underside=5+29*Math.max(0,1-1.1*Math.hypot(u-.19,v+.12));
      break;
    case 'bastion':
      rise=norm<.82&&Math.abs(u-v*.38)<.62?18:3*(1-norm);
      underside=6+23*(1-norm)*(1+.5*u);
      break;
    case 'long-shelf': {
      const ledges=Math.floor(Math.max(0,1-Math.abs(v+.25)*1.3)*4);
      rise=3*ledges*(1-.35*Math.abs(u));
      underside=4+15*Math.max(0,1-Math.hypot(u,(v-.31)*1.8));
      break;
    }
    case 'talus-ramp':
      rise=20*Math.max(0,1-Math.abs(v-.45)*1.65)*Math.max(0,1+u)*.65;
      underside=5+15*(1-norm)*(1+.65*u);
      break;
    case 'cloven-spire': {
      const stem=Math.max(0,1-1.7*Math.hypot(u-.23,v+.25));
      const notch=Math.max(0,1-Math.abs(u+v+.02)*13);
      rise=34*stem*(1-.62*notch);
      underside=5+24*Math.max(0,1-Math.hypot(u-.23,v+.25));
      break;
    }
    case 'karst-bowl': {
      const bowl=Math.hypot((u-.25)*1.3,(v+.15)*1.4);
      rise=22*Math.max(0,1-Math.abs(bowl-.65)*3.2)*(1-.45*u);
      underside=7+24*(1-norm);
      break;
    }
    case 'vaulted-rib': {
      const rib=Math.max(0,1-Math.abs(u-.38)*3);
      const vault=Math.max(0,1-Math.abs(v+.23)*3);
      rise=10*rib*(1-.6*Math.abs(v));
      underside=6+23*(1-norm)-26*rib*vault*Math.min(1,Math.max(0,(offPath-2)/4));
      break;
    }
    case 'braided-ridge': {
      const channel=Math.abs(Math.abs(v+.18*Math.sin(u*5))-.35);
      rise=23*Math.max(0,1-channel*4)*Math.max(0,1-Math.abs(u));
      underside=5+22*(1-norm)*(1+.3*Math.cos(v*8));
      break;
    }
  }
  const top=site.floor+Math.floor(rise*Math.min(1,Math.max(0,(offPath-2)/4)));
  return [site.floor-Math.floor(underside),top,site.relief==='meadow'?BLOCK.GRASS:rock.scree];
}

function spanBetween(a,b){
  const axis=a.x===b.x?'z':'x',across=axis==='x'?'z':'x';
  const [low,high]=a[axis]<b[axis]?[a,b]:[b,a];
  const end=axis==='x'?'radius':'radiusZ';
  const start=low[axis]+low[end]-2,stop=high[axis]-high[end]+2;
  const constant=low[across],floor=low.floor;
  // Steep ramps must reach the island floor at the exposed joint. The
  // two buried overlap cells each side still brace the stone span.
  const inset=Math.round(Math.abs(high.floor-floor)*3/(stop-start))>1?2:0;
  return Object.freeze({from:a.id,to:b.id,axis,across,start,stop,constant,floor,endFloor:high.floor,gradeStart:start+inset,gradeStop:stop-inset,
    x:axis==='x'?Math.floor((start+stop)/2):constant,
    z:axis==='z'?Math.floor((start+stop)/2):constant,
    radius:Math.max(2,Math.ceil((stop-start)/2)+1)});
}

function spanColumn(span,x,z){
  const along=span.axis==='x'?x:z,across=span.axis==='x'?z:x;
  if(along<span.start||along>span.stop||Math.abs(across-span.constant)>1)return null;
  const t=(along-span.start)/(span.stop-span.start);
  const grade=Math.max(0,Math.min(1,(along-span.gradeStart)/(span.gradeStop-span.gradeStart)));
  const top=span.floor+Math.round(grade*(span.endFloor-span.floor));
  const depth=2+Math.floor(7*Math.abs(t-.5));
  return [top-depth,top,rock.slate];
}

function findArchipelago(prior,natural,layout,allowSite,inherited){
  const reserved=[prior.gate,prior.ravine,prior.needlewalk].filter(Boolean);
  const candidates=[];
  for(let x=208;x<=640;x+=36)for(let z=192;z<=624;z+=36)
    candidates.push([x,z,veilreachSeedRoll(prior.profile.seed,x,z,730)]);
  candidates.sort((a,b)=>a[2]-b[2]);
  for(const [x0,z0] of candidates){
    const islands=layout.nodes.map(row=>row.sculpted?Object.freeze({...row,x:x0+row.x,z:z0+row.z}):
      island(row.id,x0+row.x,z0+row.z,row.floor,row.radius,row.radiusZ,row.relief,row.size));
    const spans=layout.links.map(([a,b])=>spanBetween(islands[a],islands[b]));
    const unavailable=piece=>[...reserved,...inherited.nearby(piece.x,piece.z,piece.radius+205)]
      .some(other=>Math.max(Math.abs(piece.x-other.x),Math.abs(piece.z-other.z))<=
        piece.radius+(other.radius??other.reach+13));
    const pieces=[...islands.map(row=>({...row,radius:Math.max(row.radius,row.radiusZ)})),...spans];
    if(pieces.some(unavailable))continue;
    const entry=islands[0];
    const vent={x:entry.x-entry.radius-.30,z:entry.z+.5,upper:entry.floor+1.12,name:'Archipelago Updraft'};
    if(!pieces.every(allowSite))continue;
    const lower=surveyFrontierLaunch({
      get:(...point)=>prior.get(...point)||natural.get(...point),
      getPack2State:(...point)=>natural.getPack2State?.(...point)
    },vent,true);
    if(lower===null)continue;
    return Object.freeze({id:layout.id,islands:Object.freeze(islands),spans:Object.freeze(spans),
      approach:Object.freeze({...vent,lower})});
  }
  return null;
}

export {readArchipelagoLift} from './windcut-lift.mjs';

export function openFrontierArchipelago(prior,natural,id,allowSite){
  const edition=archipelagoLayouts.find(row=>row.id===id);
  if(!edition)throw Error('Unknown Frontier archipelago');
  return openLayout(prior,natural,edition,allowSite);
}

export function openFrontierLandform(prior,natural,id,allowSite){
  const form=originalLandform(id);
  if(!form)throw Error('Unknown Frontier landform');
  const node=Object.freeze({...island(id,0,0,form.floor,form.radius,form.radiusZ,'sculpted',form.size),sculpted:form});
  return openLayout(prior,natural,layout('landform-'+id,[node],[]),allowSite);
}

function openLayout(prior,natural,edition,allowSite){
  const seed=prior.profile.seed, {id}=edition;
  const archipelago=findArchipelago(prior,natural,edition,allowSite,createSkylands(seed,VEILREACH_SOURCE_V2));
  if(!archipelago)return null;
  const chunks=new Map(),masks=new Map();
  function index(piece,column,rx,rz){
    for(let cx=Math.floor((piece.x-rx)/16);cx<=Math.floor((piece.x+rx)/16);cx++)
      for(let cz=Math.floor((piece.z-rz)/16);cz<=Math.floor((piece.z+rz)/16);cz++){
        const key=cx+','+cz;
        if(!chunks.has(key))chunks.set(key,[]);
        chunks.get(key).push((x,z)=>column(piece,x,z));
      }
  }
  for(const node of archipelago.islands)index(node,islandColumn,node.radius,node.radiusZ);
  for(const span of archipelago.spans)index(span,spanColumn,span.axis==='x'?span.radius:1,span.axis==='z'?span.radius:1);
  const plansAt=(x,z)=>chunks.get(Math.floor(x/16)+','+Math.floor(z/16));
  function get(x,y,z){
    for(const pick of plansAt(x,z)??[]){
      const column=pick(x,z);
      if(column&&y>=column[0]&&y<=column[1])return y===column[1]?column[2]:y<column[0]+3?BLOCK.DEEPSTONE:rock.gneiss;
    }
    return prior.get(x,y,z);
  }
  function sectionMask(cx,cz,cachedOnly=false){
    const key=cx+','+cz,plans=chunks.get(key);
    if(!plans)return prior.sectionMask(cx,cz,cachedOnly);
    if(masks.has(key))return masks.get(key);
    if(cachedOnly)return undefined;
    let mask=prior.sectionMask(cx,cz);
    for(let x=cx*16;x<cx*16+16;x++)for(let z=cz*16;z<cz*16+16;z++)
      for(const pick of plans){
        const column=pick(x,z);
        if(!column)continue;
        const low=runtimeSectionForY(Math.max(UPPER_MIN_Y,column[0])),high=runtimeSectionForY(Math.min(PHYSICAL_MAX_Y,column[1]));
        for(let section=low;section<=high;section++)mask|=1<<(section-1);
      }
    masks.set(key,mask);
    return mask;
  }
  const generator='mythwrought-upper-veilreach-frontier-'+id+'-v1',sourceVersion='celestial-frontier-'+id+'-v1';
  const registry=createUpperNaturalRegistry();
  registry.register(generator,sourceVersion,profile=>({
    ...profile,get,revision:()=>1,occupied(key){
      const [cx,cz,section]=key.slice(4).split(',').map(Number);
      return Boolean(sectionMask(cx,cz)&1<<section);
    }
  }));
  const source=registry.open({kind:'mythwrought-upper-source-profile',version:1,generator,sourceVersion,seed});
  return Object.freeze({...prior,...source,archipelago,sectionMask});
}
