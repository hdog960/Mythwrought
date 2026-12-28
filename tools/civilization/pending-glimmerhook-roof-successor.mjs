import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex'), hash=o=>sha(JSON.stringify(o)),key=a=>a.join(',');
export const id='r1:fishing-lodge:enchanted-forest:medium:001',previous='86bef3f97491a24e118008dfce800268126cc74db8dc88e287f982b36fa371f3',proposalPin='e24e4ea3b3da4bb2599905cfe235b73b134af428c8aa01e65709c6a2b661f080';
export const successor='391854791d0bedd531979153ebff2cae4f44e2a3687a7eed650586b19674559a',contractPin='f641091981338cc2d3ae9a9790a1fa4648180dd2fcca7512c077f4afd98278b3';
export const approvalAnswer='Sentinel_321092a4731c8191b8bfbce6cbbde0c3';
export function roofBearing(source){
 const solid=source.placements.filter(p=>p.occupancy?.kind==='full-cell'&&p.role!=='furnishing'),map=new Map(solid.map(p=>[key(p.at),p])),seen=new Set(),q=solid.filter(p=>p.role==='foundation');
 for(const p of q)seen.add(key(p.at));const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 while(q.length){const p=q.pop();for(const v of dirs){const k=key(p.at.map((n,i)=>n+v[i]));if(map.has(k)&&!seen.has(k)){seen.add(k);q.push(map.get(k))}}}
 return {roof:solid.filter(p=>p.role==='roof').length,disconnected:solid.filter(p=>p.role==='roof'&&!seen.has(key(p.at))).map(p=>p.at)};
}
export function deriveGlimmerhookRoofSuccessor(original,proposalBytes){
 assert.equal(original.id,id);assert.equal(hash(original),previous);assert.equal(sha(proposalBytes),proposalPin);
 const p=JSON.parse(proposalBytes);assert.equal(p.sourceVersion,previous);assert.equal(p.sourceBlob,'71e66fa6eaf364b9ca55f7b632d9ff2fd5fed809');assert.deepEqual([p.originalCount,p.addedCount,p.wallExtensions,p.roofExtensions],[1910,164,160,4]);
 const next=structuredClone(original),existing=new Set(original.placements.map(r=>key(r.at)));assert.equal(existing.size,1910);
 const roofCoords=[];for(const row of p.additions){const{at,role,asset,orientation,occupancy}=row;assert(at.length===3&&at.every((v,i)=>Number.isSafeInteger(v)&&v>=0&&v<[29,17,35][i])&&at[1]>=7);assert(!existing.has(key(at)));existing.add(key(at));assert(['wall','roof'].includes(role));assert.equal(asset,'live:wood');assert.equal(orientation,'none');assert.deepEqual(occupancy,{kind:'full-cell',bounds:[0,0,0,1,1,1]});
 if(role==='roof')roofCoords.push(at);next.placements.push({at,role,asset,orientation,occupancy,...(role==='roof'?{roofProfile:'glimmerhook-approved-existing-roof-gap-closure',weatherApproved:false}:{})});}
 assert.deepEqual(roofCoords,[[11,8,24],[12,8,24],[13,8,24],[14,8,24]]);assert.equal(next.placements.length,2074);
 // No creator-authority is inferred from the historical source; only this exact approved structural repair is recorded.
 next.architecturalIdentity.alphaStructuralRepair={predecessorSha256:previous,proposalSha256:proposalPin,approvalAnswer,addedCells:164,authority:'source-only-geometry-repair'};
 assert.deepEqual(next.placements.slice(0,1910),original.placements);assert.deepEqual({...next,placements:undefined,architecturalIdentity:original.architecturalIdentity},{...original,placements:undefined});
 assert.equal(roofBearing(original).disconnected.length,23);assert.deepEqual(roofBearing(next),{roof:519,disconnected:[]});assert.equal(hash(next),successor);return next;
}
export async function openGlimmerhookRoofSuccessor({builder,proposalBytes,pinnedSources,placementModule}){
 const frozen=await pinnedSources.openPinnedBuilderSources(builder),source=frozen.sources.get(id);assert.equal(source.version,previous);assert.equal(source.sourceBlob,'71e66fa6eaf364b9ca55f7b632d9ff2fd5fed809');
 const {blueprint:original}=await pinnedSources.readPinnedBlueprint(frozen.inherited,source),blueprint=deriveGlimmerhookRoofSuccessor(original,proposalBytes),sourceVersion=hash(blueprint),foundations=blueprint.placements.filter(p=>p.role==='foundation').map(({at:[x,,z]})=>[x,z]);
 const build=version=>placementModule.createPlacementContract({canonicalId:id,sourceVersion:version,dimensions:[29,17,35],foundations,entrances:[{at:[13,1,1],facing:'north',road:true}],orientations:[0],surfaceKinds:['enchanted'],setbacks:1,maxFoundationDepth:4,maxFoundationCells:2140,maxSurfaceRise:4});
 assert.equal(hash(build(previous)),'4e6c1a15057410eb42db2010c4a771b4ab88f2db8b25baebe55219e3d8f979a5');const contract=build(sourceVersion);assert.equal(hash(contract),contractPin);const candidate=Object.freeze({canonicalId:id,sourceVersion,category:'fishing-lodge',biome:'enchanted-forest',size:'medium',placement:contract,settlements:Object.freeze(['village'])});
 const exact=(key,o)=>key===id&&o?.version===sourceVersion&&o.settlement==='village';return {blueprint,contract,sourceVersion,contractSha256:hash(contract),original,source,builderHead:frozen.builderHead,builderTree:frozen.builderTree,catalog:Object.freeze({get:key=>key===id?candidate:null,loadBlueprint:async(key,o)=>exact(key,o)?structuredClone(blueprint):null,planPlacement:(key,o,ground)=>exact(key,o)&&o.turns===0?placementModule.planBuildingPlacement(contract,{origin:o.origin,turns:0},ground):null}),authority:'detached-source-only'};
}
