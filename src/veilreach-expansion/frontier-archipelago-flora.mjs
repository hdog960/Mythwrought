import {BLOCK,worldKey} from '../voxel.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {archipelagoEcosystemFor,archipelagoSiteDistance,readArchipelagoEcosystem} from './frontier-ecosystems.mjs';

import {archipelagoFlora} from './frontier-archipelago-flora-catalog.mjs';
export {archipelagoFlora} from './frontier-archipelago-flora-catalog.mjs';

const distributions=new Map();
for(const kind of archipelagoFlora){
  if(!distributions.has(kind.ecosystem))distributions.set(kind.ecosystem,[]);
  distributions.get(kind.ecosystem).push(kind);
}

function allowsPlant(kind,seed,x,z,distance){
  const [inner,outer]=kind.band;
  return distance>=inner&&distance<=outer&&
    veilreachSeedRoll(seed,x,z,kind.rare?783:781)<(kind.rare?.065:.26);
}

export function sampleArchipelagoFlora(source,x,y,z){
  const profile=readArchipelagoEcosystem(source,x,y,z);
  if(!profile)return null;
  const island=source.archipelago.islands.find(site=>archipelagoSiteDistance(site,x,z)<=1);
  if(Math.min(Math.abs(x-island.x),Math.abs(z-island.z))<3)return null;
  const distance=archipelagoSiteDistance(island,x,z);
  for(const kind of distributions.get(profile.id)??[]){
    if(allowsPlant(kind,source.profile.seed,x,z,distance))return kind;
  }
  return null;
}

export function planArchipelagoFlora(source){
  const rows=[];
  for(const island of source.archipelago?.islands??[]){
    const profile=archipelagoEcosystemFor(island);
    for(const plant of distributions.get(profile?.id)??[]){
      const [,outer]=plant.band;
      const candidates=[];
      for(let dx=-Math.floor(island.radius*outer);dx<=island.radius*outer;dx++)
        for(let dz=-Math.floor(island.radiusZ*outer);dz<=island.radiusZ*outer;dz++){
          if(Math.min(Math.abs(dx),Math.abs(dz))<3)continue;
          const x=island.x+dx,z=island.z+dz,distance=archipelagoSiteDistance(island,x,z);
          if(allowsPlant(plant,source.profile.seed,x,z,distance))candidates.push([x,z,veilreachSeedRoll(source.profile.seed,x,z,789)]);
        }
      candidates.sort((a,b)=>a[2]-b[2]);
      let patches=0;
      for(const [x,z] of candidates){
        let y=island.floor+35;
        while(y>island.floor+1&&source.get(x,y-1,z)===BLOCK.AIR)y--;
        if(sampleArchipelagoFlora(source,x,y,z)!==plant)continue;
        rows.push(Object.freeze({plant,cell:Object.freeze([x,y,z])}));
        if(++patches===(plant.rare?2:8))break;
      }
    }
  }
  return Object.freeze(rows);
}

export function planArchipelagoPlantRenewal({source,world,receipt,now,verifyHarvest,canPlace}){
  if(!Array.isArray(receipt?.cell)||receipt.cell.length!==3||
     !Number.isSafeInteger(receipt.harvestedAt)||receipt.harvestedAt<0||!Number.isSafeInteger(now)||
     !['generator','sourceVersion','seed'].every(key=>receipt.profile?.[key]===source.profile[key]))return null;
  const [x,y,z]=receipt.cell,cell=[x,y,z],key=worldKey(x,y,z),root=[x,y-1,z];
  const plant=sampleArchipelagoFlora(source,x,y,z);
  if(!plant||plant.id!==receipt.id||!verifyHarvest(receipt))return null;
  const due=receipt.harvestedAt+plant.harvest.renewAfter;
  if(!Number.isSafeInteger(due)||now<due||world.edits?.get(key)!==BLOCK.AIR||
     world.get(...cell)!==BLOCK.AIR||world.edits?.has(worldKey(...root))||
     world.get(...root)!==source.get(...root)||world.getPack2State?.(...cell)||
     world.pack3Runtime?.get?.(cell)||world.manual14Layer?.get?.(cell)||
     world.pack5Layer?.cell?.(cell)||!canPlace(cell))return null;
  return Object.freeze({id:plant.id,cell:Object.freeze(cell),due});
}
