import {divinity} from './covenants.mjs';
import {covenantPolicies} from './policies.mjs';
import {religionSettlement} from './settlement.mjs';
import {voxelLandmarksForChunk} from '../voxel-landmarks.mjs';
import {terrainHeight,baseBlock,BLOCK,WORLD_MAX_Y} from '../voxel.mjs';
function makeObservation(divinity,landmarks,terrain){
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const int=v=>Number.isSafeInteger(v);
 const scopeKeys=["worldId","profileId","generation","actorId"];
 const scopeOk=s=>s&&scopeKeys.every(k=>token(s[k]));
 const same=(a,b)=>scopeOk(a)&&scopeOk(b)&&scopeKeys.every(k=>a[k]===b[k]);
 const known=new Set(divinity.religions.map(r=>r.id));
 const deny=reason=>({ok:false,reason});
 function observe(request,host){
  try{
   if(!request||!scopeOk(request.scope)||!int(request.seed)||request.seed!==(request.seed|0)||!int(request.cx)||!int(request.cz)||Math.abs(request.cx)>1000000||Math.abs(request.cz)>1000000)return deny("invalid-request");
   const frame=host.readContext();const stamp=f=>JSON.stringify([f.scope.worldId,f.scope.profileId,f.scope.generation,f.scope.actorId,f.seed,f.sourceRevision,f.mode,f.active,f.resident,f.legacySource,f.x,f.feet,f.z]);
   if(!same(frame?.scope,request.scope)||frame.seed!==request.seed||!token(frame.sourceRevision)||frame.mode!=="survival"||frame.active!==true||frame.resident!==true||frame.legacySource!==true||![frame.x,frame.feet,frame.z].every(Number.isFinite))return deny("unavailable-source");
   const before=stamp(frame);
   const {BLOCK:b,terrainHeight,baseBlock,WORLD_MAX_Y}=terrain;
   const generated=landmarks(request.cx,request.cz,request.seed,{heightAt:terrainHeight,baseAt:baseBlock,maxY:WORLD_MAX_Y,grass:b.GRASS,air:b.AIR,stone:b.STONE,wood:b.WOOD,crystal:b.CRYSTAL,ore:b.ORE});
   const site=generated.sites.find(x=>x.kind==="shrine");
   if(!site)return deny("no-generated-shrine");
   if(Math.hypot(frame.x-(site.x+.5),frame.z-(site.z+.5))>6||Math.abs(frame.feet-(site.groundY+1))>2)return deny("out-of-reach");
   const cells=[...generated.blocks].map(([key,id])=>({xyz:key.split(",").map(Number),id})).filter(({xyz:[x,y,z]})=>Math.abs(x-site.x)<=3&&Math.abs(z-site.z)<=3&&y>site.groundY&&y<=site.groundY+5);
   if(cells.length!==site.voxelCount||!cells.length)return deny("ambiguous-shrine-geometry");
   // Require all generated shrine cells to remain present through the owner's
   // authoritative effective-world reader and an independently approved interaction.
   if(cells.some(c=>host.readEffectiveCell(...c.xyz)!==c.id))return deny("changed-or-obstructed-shrine");
   const source={sourceType:"legacy-voxel-shrine",locationId:`legacy-shrine:${request.seed}:${request.cx}:${request.cz}`,sourceRevision:frame.sourceRevision,scope:{...request.scope},position:[site.x,site.groundY+1,site.z],voxelCount:cells.length};
   if(host.verifyReachable(source)!==true)return deny("unreachable");
   const mapping=host.readFaithMapping(source);
   if(!mapping||!known.has(mapping.covenant)||!token(mapping.mappingRevision)||host.verifyFaithMapping(source,mapping)!==true)return deny("unmapped-faith");
   const prior=host.readDiscovery(source);
   if(!prior||prior.known!==false||!int(prior.revision)||prior.revision<0||host.verifyDiscoveryState(source,prior)!==true)return deny("known-or-unverified");
   if(stamp(host.readContext())!==before)return deny("context-changed");
   return {ok:true,proposal:{...source,covenant:mapping.covenant,mappingRevision:mapping.mappingRevision,expectedDiscoveryRevision:prior.revision,discoveryKind:"shrine"}};
  }catch{return deny("unavailable")}
 }
 return observe;
}
function makeJournal(divinity,policies,settlement){
 const rankFor=(record)=>record?divinity.rank(record.devotion):null;
 const currentPolicy=id=>policies.catalog.find(p=>p.covenant===id);
 function journal(state,verifiedTrials=[],verifyTrial){
  const s=settlement.validate(state);
  if(!Array.isArray(verifiedTrials)||verifiedTrials.length>8)throw Error("invalid trials");
  const accepted=new Map();
  for(const t of verifiedTrials){
   const p=policies.catalog.find(p=>p.trial.id===t?.policyId);
   if(!p||accepted.has(t.policyId)||typeof verifyTrial!=="function"||verifyTrial(t,s.core.scope)!==true||!["active","ready","completed"].includes(t.status)||!Number.isSafeInteger(t.progress)||!Number.isSafeInteger(t.target)||t.target<1||t.progress<0||t.progress>t.target||(t.status==="completed"&&t.progress!==t.target))throw Error("unverified trial");
   accepted.set(t.policyId,t);
  }
  const rows=s.core.records.map(r=>{
   const d=divinity.religions.find(x=>x.id===r.id),p=currentPolicy(r.id),rank=rankFor(r),active=r.id===s.core.active;
   return {id:d.id,name:d.name,symbol:d.symbol,color:d.color,lore:d.lore,tradition:d.tradition,activities:[...d.activities],active,devotion:r.devotion,rank:rank.name,nextThreshold:rank.next,rankProgress:rank.next===null?1:(r.devotion-divinity.thresholds[rank.index])/(rank.next-divinity.thresholds[rank.index]),joins:r.joins,blessings:active?p.benefits[rank.index]:[],prayer:active&&rank.index>=p.prayer.rank?{name:d.prayer,cooldownRemaining:Math.max(0,s.prayerReadyAt-s.lastTick),availability:"requires-authoritative-context"}:null,offering:active&&rank.index>=p.offering.rank?{category:p.offering.category,quantity:p.offering.quantity,availability:"requires-authorized-site-and-item"}:null,rewards:p.rewards.map(x=>({name:x.name,id:x.id,rank:divinity.ranks[x.rank],status:s.claimed.includes(x.id)?"claimed":rank.index>=x.rank?"eligible-pending-authority":"locked"})),trial:accepted.has(p.trial.id)?{status:accepted.get(p.trial.id).status,progress:accepted.get(p.trial.id).progress,target:accepted.get(p.trial.id).target}:{status:"unmapped"},switchAction:active?"leave":"join"};
  });
  return {active:s.core.active,unaffiliated:s.core.active===null,undiscovered:8-rows.length,rollingDevotionRemaining:60-s.recent.reduce((n,e)=>n+e.points,0),rows};
 }
 return journal;
}
function makeItemEligibility(policies){
 const allowed=new Set(policies.catalog.map(p=>p.offering.category));
 return function assess(records,mappings,verify){
  if(!Array.isArray(records)||records.length>4096||!Array.isArray(mappings)||mappings.length>4096||typeof verify!=="function")throw Error("invalid item inputs");
  const items=new Map();
  for(const r of records){if(!r||r.schemaVersion!==1||!/^artifice:material:[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(r.id)||items.has(r.id))throw Error("invalid catalog");items.set(r.id,r)}
  const seen=new Set(),eligible=[];
  for(const m of mappings){
   if(!m||!items.has(m.id)||!allowed.has(m.category)||!Number.isSafeInteger(m.quality)||m.quality<2||m.quality>3||seen.has(m.id))throw Error("invalid mapping");
   seen.add(m.id);const item=items.get(m.id);
   if(item.acquisition?.status==="pending-owner-mapping"||verify(item,m)!==true)continue;
   eligible.push({id:m.id,category:m.category,quality:m.quality});
  }
  return eligible;
 }
}
export const observeSacredShrine=makeObservation(divinity,voxelLandmarksForChunk,{terrainHeight,baseBlock,BLOCK,WORLD_MAX_Y});
export const buildReligionJournal=makeJournal(divinity,covenantPolicies,religionSettlement);
export const assessOfferingCatalog=makeItemEligibility(covenantPolicies);
