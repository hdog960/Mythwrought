import { settlementEarthworksDigest as sha } from './settlement-earthworks.mjs';
import { createMobSourceRevision } from '../mobs/source-edit-epoch.mjs';
import { BLOCK, collides, worldKey } from '../voxel.mjs';
import { isCandidateGeologyMaterial } from '../living-underworld/protected-entrance-envelope.mjs';
import { mountainV8Material } from '../manual-biomes/mountain-v8-materials.mjs';
import { inSettlementSiteRegion } from './settlement-entrance-cuts.mjs';
import { readVillagePlacementSave } from './placement-save-repair.mjs';
import { readSettlementPlotBearing, settlementBiomeAt, settlementCellProtected } from './site-discovery.mjs';
import { inspectTerrainPreparationCell } from './terrain-preparation-protection.mjs';
import { settlementFootingContacts } from './settlement-footing-fills.mjs';

const issued = new WeakMap(), json = JSON.stringify;
const same = (a,b) => json(a)===json(b);
const options = {includePack3:true};
const solid = id => id!==BLOCK.AIR && (isCandidateGeologyMaterial(id) || mountainV8Material(id)?.terrain===true);
const key = (x,z) => x+','+z;
const hex = /^[a-f0-9]{64}$/;
const openOriginal=(s,w) => w?.seed===s?.seed && w?.base?.generationProfile?.generator===s?.generator && !w?.base?.authoredTerrain;
const readBanks=(storage,scope) => readVillagePlacementSave(storage,scope.seed,options);
const edits = bank => new Map(JSON.parse(bank.base[0]).edits.map(r=>[worldKey(...r.slice(0,3)),r[3]]));

/** DEV host only: call after independent painter+reservation approval, before
 * any fill. Neither serialized proof nor caller-supplied bearing is accepted.
 * This intentionally issues no road, file, world, lease, or admission power. */
export async function openReviewedHillFooting({stampBytes,expectedStampSha256,world,storage,site,scope,original,pose,
  contract,reservedAt,reviewStamp}={}) {
  try {
    if (typeof stampBytes!=='string'||!hex.test(expectedStampSha256??'')||(await sha(stampBytes))!==expectedStampSha256||
      !openOriginal(scope,world)||site?.id!==scope.site||typeof reservedAt!=='function'||typeof reviewStamp!=='function') return null;
    const stamp=JSON.parse(stampBytes), before=readBanks(storage,scope);
    if(stamp.kind!=='mythwrought.dev-hill-stamp.v1'||!same([stamp.scope,stamp.original,stamp.pose],[scope,original,pose])||
      stamp.beforeSha256!==(await sha(json(before)))||stamp.contractSha256!==(await sha(json(contract)))||
      before.base[0]!==json(world.save())||!Array.isArray(stamp.rows)||!stamp.rows.length||stamp.rows.length>262144||
      reviewStamp({stamp:JSON.parse(stampBytes),readCell:(...at)=>world.get(...at)})!==true) return null;
    const knownEmptyOwners=['manual14','pack3','pack5'].filter(k=>before[k].every(value=>value===null));
    const columns=new Map(), all=new Map();
    for(const {at,before:was,after} of stamp.rows) {
      if(!Array.isArray(at)||at.length!==3||!at.every(Number.isSafeInteger)||was!==BLOCK.AIR||!solid(after)||
        !inSettlementSiteRegion(site,at[0],at[2])||settlementBiomeAt(at[0],at[2],scope.seed)!==site.biome||
        all.has(worldKey(...at))||!inspectTerrainPreparationCell(world,at,'fill',{reservedAt,knownEmptyOwners}).ok) return null;
      const [x,y,z]=at,k=key(x,z); all.set(worldKey(...at),after);
      if(!columns.has(k)) columns.set(k,{x,z,rows:[]});
      columns.get(k).rows.push([y,after]);
    }
    const contacts=new Set(settlementFootingContacts(contract,pose).map(([x,z])=>key(x,z)));
    for(const [k,col] of columns) {
      if(!contacts.has(k)){columns.delete(k);continue;}
      const b=readSettlementPlotBearing(world,col.x,col.z,site.biome);
      col.rows.sort((a,b)=>a[0]-b[0]);
      if(!b||b.water||col.rows.length>10||!col.rows.every(([y],i)=>y===b.topY+i+1)) return null;
      col.oldTop=b.topY;
      col.oldId=b.id;
    }
    if(!columns.size||!same(before,readBanks(storage,scope))) return null;
    const proof=Object.freeze({});
    issued.set(proof,{scope:structuredClone(scope),site:[site.id,site.biome,site.classification],original:structuredClone(original),
      pose:structuredClone(pose),contractBytes:json(contract),before,all,columns,stampSha256:expectedStampSha256});
    return proof;
  } catch {return null;}
}

/** Rebind on each fresh native draft before mounting. Exact raised owner-bank
 * bytes are checked anew, then only the selected candidate contacts are read. */
export function bindReviewedHillFooting({proof,world,storage,scope,site,original,pose,contract,reservedAt}={}) {
  try {
    const p=issued.get(proof);
    if(!p||!openOriginal(scope,world)||typeof storage?.getItem!=='function'||typeof reservedAt!=='function'||!same(p.scope,scope)||
       !same(p.site,[site?.id,site?.biome,site?.classification])||!same(p.original,original)||!same(p.pose,pose)||
       p.contractBytes!==json(contract)) return null;
    const raised=readBanks(storage,scope);
    if(!p.raisedBytes||p.raisedBytes!==json(raised)) return null;
    for (const [bank,reader] of [['manual14',world.manual14Layer?.get],['pack3',world.pack3Runtime?.get],['pack5',world.pack5Layer?.cell]])
      if(typeof reader!=='function'&&!raised[bank].every(v=>v===null))return null;
    if(raised.base[0]!==json(world.save())||['profile','pack2','manual14','pack5','pack3'].some(k=>!same(raised[k],p.before[k])))
      return null;
    const a=edits(p.before), b=edits(raised), keys=new Set([...a.keys(),...b.keys()]);
    const diff=[...keys].filter(k=>a.get(k)!==b.get(k));
    if(diff.length!==p.all.size||diff.some(k=>a.has(k)||!p.all.has(k)||b.get(k)!==p.all.get(k))) return null;
    const revision=createMobSourceRevision(world), atRevision=revision();
    return Object.freeze({ surfaceAt(view,x,z) {
      const col=p.columns.get(key(x,z));
      if(!col||view?.base!==world.base||view?.seed!==world.seed||revision()!==atRevision)return null;
      const [topY,id]=col.rows.at(-1);
      // Do not just treat a same-material cell or a caller view as proof. Read
      // exact native occupancy plus unchanged source and local owners again.
      if(world.get(x,col.oldTop,z)!==col.oldId||view.get(x,col.oldTop,z)!==col.oldId||
        col.rows.some(([y,value])=>world.base.edits.get(worldKey(x,y,z))!==value||world.get(x,y,z)!==value||view.get(x,y,z)!==value))
        return null;
      for(let y=topY-2;y<=topY+2;y++) {
        const at=[x,y,z],k=worldKey(...at), stamp=p.all.has(k);
        if(reservedAt(...at)!==false||world.pack2Cells.has(k)||world.getPack2State(...at)!==null||
          world.manual14Layer?.get?.(at)||world.pack3Runtime?.get?.(at)||world.pack5Layer?.cell?.(at)||
          (!stamp&&settlementCellProtected(world,...at))) return null;
      }
      if(!solid(view.get(x,topY-1,z))||!collides(view,x+.5,topY+.99,z+.5)||collides(view,x+.5,topY+1,z+.5))return null;
      return {topY,id,bearing:true,kind:site.biome==='enchanted-forest'?'enchanted':site.biome};
    }});
  } catch {return null;}
}

/** Separately owner-pin every raised bank, including base backups/journals.
 * Requires a reviewed native output digest, never a save-supplied field. */
export async function confirmReviewedHillFootingRaised({proof,world,storage,expectedRaisedSha256}={}) {
  const p=issued.get(proof);
  if(!p||!hex.test(expectedRaisedSha256??'')||!openOriginal(p.scope,world)||typeof storage?.getItem!=='function')
    return false;
  try {
    const banks=readBanks(storage,p.scope),raw=json(banks);
    if((await sha(raw))!==expectedRaisedSha256||json(readBanks(storage,p.scope))!==raw||banks.base[0]!==json(world.save())||
       p.raisedBytes&&p.raisedBytes!==raw)return false;
    p.raisedBytes=raw;
    return true;
  } catch {return false;}
}
export const isReviewedHillFooting = proof => typeof issued.get(proof)?.raisedBytes==='string';

export const reviewedHillFootingStamp = proof => issued.get(proof)?.stampSha256;

// First-road binding may read the exact typed stamp, never from proposal rows.
export function readReviewedRaisedHill(proof,{scope,original,pose,before,raised}={}) {
  const p=issued.get(proof);
  if(!p?.raisedBytes||!same(p.scope,scope)||!same(p.original,original)||!same(p.pose,pose)||
    !same(p.before,before)||p.raisedBytes!==json(raised))return null;
  return {stamp:p.stampSha256, additions:new Map(p.all)};
}
