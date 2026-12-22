import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {runtimeSectionForY,runtimeMeshKey} from '../../src/world-height.mjs';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
const hashPattern=/^[a-f0-9]{64}$/;
const pinned=async(path,pin)=>{assert.match(pin,hashPattern);const bytes=await readFile(path);assert.equal(digest(bytes),pin,'Artifact bytes differ');return bytes;};

export function profileUpperSource(blueprint,pose){
  assert(point(pose?.origin)&&[0,1,2,3].includes(pose.turns),'Invalid pose');
  assert(Array.isArray(blueprint.voxels)&&blueprint.voxels.length&&blueprint.extents,'Only exact voxel-family source is supported');
  const at=tradePlacementTransform(blueprint,pose),map=new Map(),seen=new Set();
  for(const v of blueprint.voxels){
    const local=[v.x,v.y,v.z];assert(point(local)&&local.every((n,i)=>n>=0&&n<blueprint.extents['xyz'[i]])&&typeof v.material==='string');
    const cell=local.join(',');assert(!seen.has(cell),'Duplicate authored voxel');seen.add(cell);
    const [x,y,z]=at(local),sec=runtimeSectionForY(y);if(!(sec>0))continue;
    const section=runtimeMeshKey(Math.floor(x/16),Math.floor(z/16),sec);
    const row=map.get(section)??{section,rows:0,roofRows:0,fittingRows:0,materials:new Set()};
    row.rows++;row.roofRows+=v.material.startsWith('pack3:')?1:0;row.fittingRows+=v.material.startsWith('pack2:')?1:0;row.materials.add(v.material);map.set(section,row);
  }
  return [...map.values()].map(({materials,...r})=>({...r,distinctMaterials:materials.size})).sort((a,b)=>b.rows-a.rows||a.section.localeCompare(b.section));
}

function readHistoricalLog(bytes,expected,sections){
  const lines=bytes.toString().split(/\r?\n/).filter(Boolean),summary=JSON.parse(lines.at(-1));
  if(summary.canonicalId!==expected.canonicalId||summary.sourceVersion!==expected.sourceVersion||
    !(summary.scope?.site===expected.scope?.site&&summary.scope.seed===expected.scope.seed&&summary.scope.generator===expected.scope.generator)||summary.installed!==false||summary.admitted!==false||summary.unchanged!==true)
    return {status:'historical-witness-different-subject'};
  const observed=summary.observations?.find(o=>same(o.origin,expected.pose.origin)&&o.reason==='Indexed upper terrain exceeds the staging budget');
  if(!observed||expected.pose.turns!==0)return {status:'historical-witness-different-pose'};
  const prefix='FROSTWARD_EXACT_RENDERER_BUDGET ',styled='EXACT_FROSTWARD_OWNER_COUNTS ';
  const measured=lines.find(l=>l.startsWith(prefix)),resident=lines.find(l=>l.startsWith(styled));
  if(measured){
    const r=JSON.parse(measured.slice(prefix.length)),{cx,cz,section}=r.detail??{};
    if(![cx,cz,section,r.bytes,r.budget].every(Number.isSafeInteger)||!(section>0&&r.bytes>r.budget))return {status:'historical-witness-unproved-budget'};
    const key=runtimeMeshKey(cx,cz,section);if(!sections.some(s=>s.section===key))return {status:'historical-witness-foreign-section'};
    return {status:'historical-exact-pose-staging-refusal',section:key,observedBytes:r.bytes,observedBudget:r.budget,sourceRows:sections.find(s=>s.section===key).rows};
  }
  if(resident){
    const r=JSON.parse(resident.slice(styled.length));
    if(!sections.some(s=>s.section===r.owner)||![r.applicableResidentFloor,r.residentBudget].every(Number.isSafeInteger)||!(r.applicableResidentFloor>r.residentBudget))return {status:'historical-witness-unproved-budget'};
    return {status:'historical-exact-pose-resident-pressure',section:r.owner,observedFloorBytes:r.applicableResidentFloor,observedBudget:r.residentBudget,sourceRows:sections.find(s=>s.section===r.owner).rows};
  }
  const section=observed.sectionKey??null;
  return {status:'historical-exact-pose-staging-refusal-unmeasured',section,sourceRows:sections.find(s=>s.section===section)?.rows??null};
}

export async function inspectUpperSourcePressure({sourcePath,sourceVersion,canonicalId,scope,pose,witnesses=[]}){
  const blueprint=JSON.parse(await pinned(sourcePath,sourceVersion));assert.equal(blueprint.id,canonicalId);
  const sections=profileUpperSource(blueprint,pose),expected={sourceVersion,canonicalId,scope,pose};
  const prior=[];
  for(const w of witnesses)prior.push({...readHistoricalLog(await pinned(w.path,w.sha256),expected,sections),sha256:w.sha256,provenance:'historical-log-only-no-exact-renderer-closure-or-saved-owner-pin'});
  return {status:'advisory-only',canonicalId,sourceVersion,scope,pose,sections,prior,rendererAuthority:false,catalogAuthority:false,
    caveat:'Source row distribution is not predicted GPU bytes. Historical exact-pose results need matching runtime and complete mounted evidence; no source-row cap or automatic refusal.'};
}
