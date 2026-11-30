import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {covenantPolicies} from '../src/age-of-divinity/policies.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {observeSacredShrine,buildReligionJournal,assessOfferingCatalog} from '../src/age-of-divinity/observations.mjs';
import {voxelLandmarksForChunk} from '../src/voxel-landmarks.mjs';
import {terrainHeight,baseBlock,BLOCK,WORLD_MAX_Y} from '../src/voxel.mjs';
// Run only in authorized composition with original RM source present.
import {catalog} from '../src/age-of-artifice/rm/catalog.mjs';
function qualify(observe,journal,assess,divinity,policies,settlement,terrain,landmarks,rm,assert){
 let n=0;const ck=(v,msg)=>{assert(v,msg);n++};
 const scope={worldId:"world",profileId:"profile",generation:"generation",actorId:"actor"},id=divinity.religions[0].id;
 // Search actual original seed terrain, not authored shrine coordinates.
 const options={heightAt:terrain.terrainHeight,baseAt:terrain.baseBlock,maxY:terrain.WORLD_MAX_Y,grass:terrain.BLOCK.GRASS,air:terrain.BLOCK.AIR,stone:terrain.BLOCK.STONE,wood:terrain.BLOCK.WOOD,crystal:terrain.BLOCK.CRYSTAL,ore:terrain.BLOCK.ORE};
 const found=[];
 for(let x=-8;x<=8&&found.length<3;x++)for(let z=-8;z<=8&&found.length<3;z++){
  const cx=x*10+2,cz=z*10+4,g=landmarks(cx,cz,179,options),site=g.sites.find(s=>s.kind==="shrine");
  if(site&&g.blocks.size===site.voxelCount)found.push({cx,cz,g,site});
 }
 ck(found.length===3,"original generated shrine census");
 for(const {cx,cz,g,site} of found){
  const req={scope,seed:179,cx,cz};const frame={scope,seed:179,sourceRevision:"original-legacy",mode:"survival",active:true,resident:true,legacySource:true,x:site.x+.5,z:site.z+.5,feet:site.groundY+1};
  const host={readContext:()=>frame,readEffectiveCell:(x,y,z)=>g.blocks.get(`${x},${y},${z}`)??terrain.baseBlock(x,y,z,179),verifyReachable:()=>true,readFaithMapping:()=>({covenant:id,mappingRevision:"controlled-mapping"}),verifyFaithMapping:()=>true,readDiscovery:()=>({known:false,revision:3}),verifyDiscoveryState:()=>true};
  const r=observe(req,host);ck(r.ok&&r.proposal.voxelCount===site.voxelCount,"generated actual shrine");ck(r.proposal.locationId===`legacy-shrine:179:${cx}:${cz}`,"stable identity");ck(!("receipt" in r.proposal),"no receipt minted");
  ck(observe(req,{...host,readFaithMapping:()=>null}).reason==="unmapped-faith","mapping denial");
  ck(observe(req,{...host,readDiscovery:()=>({known:true,revision:4})}).reason==="known-or-unverified","permanent novelty denial");
  ck(observe(req,{...host,readEffectiveCell:()=>0}).reason==="changed-or-obstructed-shrine","destroyed shrine");
  ck(observe(req,{...host,verifyReachable:()=>false}).reason==="unreachable","owner reach");
  ck(observe(req,{...host,readContext:()=>({...frame,x:frame.x+9})}).reason==="out-of-reach","distance");
  ck(observe(req,{...host,readContext:()=>({...frame,legacySource:false})}).reason==="unavailable-source","other profile");
  let count=0;ck(observe(req,{...host,readContext:()=>({...frame,sourceRevision:++count===1?"original-legacy":"changed"})}).reason==="context-changed","revision fence");
  ck(observe({...req,cx:cx+1},host).reason==="no-generated-shrine","non-shrine chunk");
 }
 let s=settlement.initial("world:profile:generation:actor");ck(journal(s).undiscovered===8&&journal(s).rows.length===0,"no spoilers");
 for(let i=0;i<8;i++){
  const d=divinity.religions[i];
  s=settlement.validate({...s,core:divinity.snapshot({...s.core,active:d.id,records:[...s.core.records,{id:d.id,devotion:900,joins:1}]})});
  const j=journal(s);ck(j.rows.length===i+1&&j.undiscovered===7-i,"discovered rows");ck(j.rows.filter(r=>r.active).length===1,"single active");
  const row=j.rows.find(r=>r.active);ck(row.rank==="Champion"&&row.rankProgress===0&&row.nextThreshold===2000,"rank projection");ck(row.blessings.length===2&&row.prayer&&row.offering,"active projection");ck(j.rows.filter(r=>!r.active).every(r=>!r.blessings.length&&!r.prayer),"inactive benefits");ck(row.trial.status==="unmapped"&&row.rewards.every(x=>x.status!=="claimed"),"no fake rewards or trial");
  const trial={policyId:policies.catalog[i].trial.id,status:"completed",progress:1,target:1};
  ck(journal(s,[trial],()=>true).rows.find(r=>r.active).trial.status==="completed","verified trial display");
  let denied=false;try{journal(s,[trial],()=>false)}catch{denied=true}ck(denied,"unverified trial denial");
 }
 const unaff=settlement.validate({...s,core:divinity.snapshot({...s.core,active:null})});ck(journal(unaff).unaffiliated&&journal(unaff).rows.every(r=>r.blessings.length===0),"unaffiliated");
 ck(rm.length===12&&rm.every(r=>r.acquisition.status==="pending-owner-mapping"),"actual RM catalog pending");
 ck(assess(rm,rm.map(r=>({id:r.id,category:"renewable-botanical",quality:2})),()=>true).length===0,"pending catalog cannot become eligible");
 ck(assess(rm,[],()=>true).length===0,"no mapped items");
 return {n,sites:found.map(x=>({cx:x.cx,cz:x.cz,x:x.site.x,y:x.site.groundY,z:x.site.z,cells:x.site.voxelCount}))};
}
test('religion observation and journal contracts',()=>assert.equal(qualify(observeSacredShrine,buildReligionJournal,assessOfferingCatalog,divinity,covenantPolicies,religionSettlement,{terrainHeight,baseBlock,BLOCK,WORLD_MAX_Y},voxelLandmarksForChunk,catalog,(v,m)=>assert.ok(v,m)).n,103));
