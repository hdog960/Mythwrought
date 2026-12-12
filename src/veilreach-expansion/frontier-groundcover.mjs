import {BLOCK,worldKey} from '../voxel.mjs';
import {veilreachSeedRoll} from '../veilreach/generation.mjs';
import {archipelagoEcosystemFor,archipelagoSiteDistance,readArchipelagoEcosystem} from './frontier-ecosystems.mjs';
import {planArchipelagoFlora} from './frontier-archipelago-flora.mjs';
import {archipelagoGroundcover} from './frontier-groundcover-catalog.mjs';

const speciesByEcosystem=new Map();
for(const kind of archipelagoGroundcover){
  if(!speciesByEcosystem.has(kind.ecosystem))speciesByEcosystem.set(kind.ecosystem,[]);
  speciesByEcosystem.get(kind.ecosystem).push(kind);
}

function eligible(source,island,plant,x,z){
  const distance=archipelagoSiteDistance(island,x,z),[inner,outer]=plant.band;
  const dx=x-island.x,dz=z-island.z;
  if(distance<inner||distance>outer||Math.min(Math.abs(dx),Math.abs(dz))<3||
     plant.aspect==='lee'&&dx>1||plant.aspect==='windward'&&dz>1)return false;
  return veilreachSeedRoll(source.profile.seed,x,z,plant.salt)<.29;
}

export function sampleArchipelagoGroundcover(source,x,y,z){
  const profile=readArchipelagoEcosystem(source,x,y,z);
  if(!profile)return null;
  const island=source.archipelago.islands.find(row=>archipelagoSiteDistance(row,x,z)<=1);
  return speciesByEcosystem.get(profile.id)?.find(plant=>eligible(source,island,plant,x,z))??null;
}

export function planArchipelagoGroundcover(source){
  const rows=[],occupied=new Set(planArchipelagoFlora(source).map(row=>worldKey(...row.cell)));
  for(const island of source.archipelago?.islands??[]){
    const habitat=archipelagoEcosystemFor(island);
    for(const plant of speciesByEcosystem.get(habitat?.id)??[]){
      const [,outer]=plant.band,choices=[];
      for(let x=island.x-Math.floor(island.radius*outer);x<=island.x+island.radius*outer;x++)
        for(let z=island.z-Math.floor(island.radiusZ*outer);z<=island.z+island.radiusZ*outer;z++)
          if(eligible(source,island,plant,x,z))choices.push([x,z,veilreachSeedRoll(source.profile.seed,x,z,plant.salt+3)]);
      choices.sort((a,b)=>a[2]-b[2]);
      let planted=0;
      for(const [x,z] of choices){
        let y=island.floor+35;
        while(y>island.floor+1&&source.get(x,y-1,z)===BLOCK.AIR)y--;
        const key=worldKey(x,y,z);
        if(occupied.has(key)||sampleArchipelagoGroundcover(source,x,y,z)!==plant)continue;
        rows.push(Object.freeze({plant,cell:Object.freeze([x,y,z])}));
        occupied.add(key);
        if(++planted===4)break;
      }
    }
  }
  return Object.freeze(rows);
}
