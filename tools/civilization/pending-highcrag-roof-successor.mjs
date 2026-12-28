import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o));
export const previous='7eadd7cd998f25bd0609f174f591b5d70cf3d53d80ab7c453d3adec5fb609a2d',id='r1:fishing-lodge:mountain:medium:001',proposalPin='7b9c27ca78b7fed03863976a988c085ff04865958ea5852c0e7104cd371277ef';
export function deriveHighcragRoofSuccessor(original,proposalBytes){
 assert.equal(hash(original),previous);assert.equal(original.id,id);
 assert.equal(sha(proposalBytes),proposalPin);const proposal=JSON.parse(proposalBytes);assert.equal(proposal.source.sourceVersion,previous);assert.equal(proposal.added.length,311);
 const next=structuredClone(original),occupied=new Set(original.placements.map(p=>p.at.join(',')));
 for(const p of proposal.added){assert(p.at[1]>=7&&p.at[1]<=12);assert(!occupied.has(p.at.join(',')));occupied.add(p.at.join(','));assert(['roof','wall'].includes(p.role));assert.equal(p.asset,p.role==='roof'?'live:stone':'live:wood');
  next.placements.push({at:p.at,role:p.role,asset:p.asset,orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},...(p.role==='roof'?{roofProfile:'highcrag-approved-existing-roof-gap-closure',weatherApproved:false}:{})});
 }
 assert.equal(next.placements.length,1961);
 next.architecturalIdentity.alphaStructuralRepair={predecessorSha256:previous,proposalSha256:proposalPin,approvalQuestion:'Sentinel_6ec2a1903b2c8191a2c787820413949a',approvalAnswer:'Sentinel_6a540dc984608191ac51eca05c8efb2f',addedCells:311,authority:'source-only-geometry-repair'};
 return next;
}
export async function openHighcragRoofSuccessor({builder,proposalBytes,pinnedSources,placementModule}){
 const frozen=await pinnedSources.openPinnedBuilderSources(builder),source=frozen.sources.get(id);assert.equal(source.version,previous);
 const {blueprint:original}=await pinnedSources.readPinnedBlueprint(frozen.inherited,source);
 const blueprint=deriveHighcragRoofSuccessor(original,proposalBytes),sourceVersion=hash(blueprint),foundations=blueprint.placements.filter(p=>p.role==='foundation').map(({at:[x,,z]})=>[x,z]);
 const contract=placementModule.createPlacementContract({canonicalId:id,sourceVersion,dimensions:[29,18,31],foundations,entrances:[{at:[12,1,1],facing:'north',road:true}],orientations:[0],surfaceKinds:['mountain'],setbacks:1,maxFoundationDepth:4,maxFoundationCells:1792,maxSurfaceRise:4});
 const candidate=Object.freeze({canonicalId:id,sourceVersion,category:'fishing-lodge',biome:'mountain',size:'medium',placement:contract,settlements:Object.freeze(['village'])});
 const exact=(key,o)=>key===id&&o?.version===sourceVersion&&o.settlement==='village';
 return {blueprint,contract,sourceVersion,contractSha256:hash(contract),original,source,builderHead:frozen.builderHead,builderTree:frozen.builderTree,catalog:Object.freeze({get:key=>key===id?candidate:null,loadBlueprint:async(key,o)=>exact(key,o)?structuredClone(blueprint):null,planPlacement:(key,o,ground)=>exact(key,o)&&o.turns===0?placementModule.planBuildingPlacement(contract,{origin:o.origin,turns:0},ground):null}),authority:'detached-source-only'};
}
