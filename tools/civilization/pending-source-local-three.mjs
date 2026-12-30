import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {exactSourceLocalLineage} from '../../src/civilization/exact-source-local-three-lineage.mjs';
import {sourceLocalProfile} from '../../src/civilization/combined-source-local-registry.mjs';
import {requireNewAlphaBuilding,frozenAlphaBuildingDisposition} from '../../src/civilization/alpha-building-scope.mjs';
import {authenticatePinnedBlueprint,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {createBoundedBuildingSource} from '../../src/civilization/bounded-building-source.mjs';
import {createBuildingCatalog} from '../../assets/civilization/seed42/catalog-runtime.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex'),hash=o=>sha(JSON.stringify(o)),noAuth=Object.freeze({authority:false,grantsPlacementAuthority:false,admitted:false,jobReady:false,ordinarySitesVerified:0});
const baseRoot=resolve(import.meta.dirname,'../..');
export function verifySourceLocalDeveloperRequest(request){
 const l=exactSourceLocalLineage(request?.canonicalId);
 if(!l||request.sourceVersion!==l.next||request.predecessor!==l.old||request.placementContractSha256!==l.contract||request.recipeSha256!==l.recipe||request.settlement!==l.settlement||request.turns!==0)throw Error('Unregistered or mismatched exact source-local successor request');
 if(request.authority===true||request.grantsPlacementAuthority===true||request.admitted===true||request.jobReady===true)throw Error('Source-local developer transfer grants no authority');
 return l;
}
export function sourceLocalDeveloperRequest(id){
 const l=exactSourceLocalLineage(id);if(!l)return undefined;
 return Object.freeze({canonicalId:l.id,sourceVersion:l.next,predecessor:l.old,placementContractSha256:l.contract,recipeSha256:l.recipe,settlement:l.settlement,turns:0,...noAuth});
}
export async function openExactSourceLocalDeveloperSource({request,original,registered,frozen,geometryDirectory,root=baseRoot}){
 const l=verifySourceLocalDeveloperRequest(request);requireNewAlphaBuilding({canonicalId:l.id,sourceVersion:l.next});
 assert.equal(frozenAlphaBuildingDisposition(l.id,l.old),'alpha');
 assert(original&&registered&&frozen,'Missing frozen source or actual production-catalog row');
 assert.equal(original.canonicalId,l.id);assert.equal(original.version,l.old);assert.notEqual(original.versionBasis,'compiled-cells-and-source');
 assert.equal(frozen.git('rev-parse',frozen.builderHead+':'+original.sourcePath),original.sourceBlob,'Changed frozen source producer');
 assert(!registered.sourceVersion&&!registered.placement&&registered.settlements.length===0,'Already admitted production row');
 const [_,category,biome,size]=l.id.split(':');assert.deepEqual([registered.category,registered.biome,registered.size],[category,biome,size]);
 const get=async(p,pin)=>{const bytes=await readFile(resolve(root,p));assert.equal(sha(bytes),pin,'Wrong exact source-local archive bytes: '+p);return bytes};
 const [oldRaw,newRaw,contractRaw,recipeRaw,bindingRaw]=await Promise.all([get(l.predecessorSourcePath,l.old),get(l.sourcePath,l.next),get(l.contractPath,l.contract),get(l.recipePath,l.recipe),get(l.bindingPath,l.bindingSha256)]);
 const prior=JSON.parse(oldRaw),blueprint=JSON.parse(newRaw),placement=JSON.parse(contractRaw),recipe=JSON.parse(recipeRaw),binding=JSON.parse(bindingRaw);
 const loaded=await readPinnedBlueprint(frozen.inherited,original,geometryDirectory);
 assert.equal(authenticatePinnedBlueprint(loaded.blueprint,original),l.old);assert.deepEqual(loaded.blueprint,prior);
 assert.equal(hash(blueprint),l.next);assert.equal(blueprint.id,l.id);assert.deepEqual([placement.canonicalId,placement.sourceVersion,placement.orientations],[l.id,l.next,[0]]);
 assert.equal(hash(placement),l.contract);assert.equal(hash(recipe),l.recipe);
 assert.deepEqual([binding.id,binding.old,binding.sourceVersion,binding.contractSha256,binding.recipeSha256,binding.authority,binding.sourceOnly,binding.priorRoleCredit,binding.priorPlacementCredit],[l.id,l.old,l.next,l.contract,l.recipe,false,true,false,false]);
 const rowCount=blueprint.cells?.length??blueprint.placements?.length;assert.equal(rowCount,l.rows);
 if(l.id.startsWith('r4:'))assert.deepEqual(blueprint.cells,prior.cells);else assert.deepEqual(blueprint.placements.slice(0,prior.placements.length),prior.placements);
 const profile=sourceLocalProfile(request);assert(profile&&profile.site===l.settlement&&profile.biome===biome&&profile.recipe===l.recipe,'Source-local physical resolver mismatch');
 // Bind at a disposable nonhistorical coordinate, never a dispatch/site claim.
 await profile.bind(blueprint,placement,{...request,origin:[100,45,200]});
 const transferOriginal=Object.freeze({...original,version:l.next,placements:l.rows});
 assert.equal(authenticatePinnedBlueprint(blueprint,transferOriginal),l.next);
 const readTransfer=()=>({original:structuredClone(transferOriginal),payload:Buffer.from(newRaw),payloadSha256:l.next});
 const report={canonicalId:l.id,sourceVersion:l.next,predecessor:l.old,category,biome,size,eligibleClasses:[l.settlement],ordinaryClasses:[l.settlement],sourcePath:original.sourcePath,sourceBlob:original.sourceBlob,contractSha256:l.contract,recipeSha256:l.recipe,dimensions:placement.dimensions,contacts:placement.foundations.length,turns:0,sourceOnly:true,state:'source-bound-only',basis:'frozen-source-local-three-exact-developer-transfer',requires:['fresh-specific-native-receiver','fresh-installed-source-role-and-save-cold','independent-owner-review'],...noAuth};
 // Native placement must come through the exact typed source-local stock materializer.
 // There is deliberately no generic screen or stock historical role adapter here.
 return Object.freeze({placement:structuredClone(placement),readTransfer,report,retainedRefusal:'requires-fresh-source-local-stock-receiver',createDetachedCatalog(){
   const bytes=new Uint8Array(newRaw),sourceBlob=createHash('sha1').update('blob '+bytes.byteLength+String.fromCharCode(0)).update(bytes).digest('hex'),slot=l.id.split(':').map((x,i)=>i===4?String(Number(x)):x).join('/'),sourcePath=l.sourcePath;
   const source={canonicalId:l.id,slot,sourceBlob,sourcePath,sourceExport:'private-source-local-json',sourceSelection:'bounded',producerId:l.id,version:l.next,dimensions:placement.dimensions,title:registered.title??l.id};
   const ledger={schema:'mythwrought.unified-building-ownership.v1',owner:'private source-local developer rehearsal only',rows:[[slot,l.id,'legacy-builder','provisional',['isolated source-only review'],[sourcePath,sourceBlob],[]]]};
   const admission={canonicalId:l.id,sourceVersion:l.next,settlements:[l.settlement],placement,receipts:{structural:'private source-only mount proof',functional:'not rerun',visual:'not rerun',placement:'not native',approval:'isolated-developer-rehearsal-only'}};
   const builderHead=frozen.builderHead,manifest={schema:'mythwrought.bounded-builder-source.v1',builderHead,records:[{canonicalId:l.id,version:l.next,sourceBlob,sourcePath,sourceExport:source.sourceExport,producerId:l.id,bytes:bytes.byteLength}]};
   const loadSource=createBoundedBuildingSource(manifest,{expectedBuilderHead:builderHead,readBytes:(name,count)=>{if(name!==l.next+'.json'||count!==bytes.byteLength)throw Error('Foreign source-local developer transfer');return new Uint8Array(bytes)}});
   return createBuildingCatalog(ledger,{sources:[source],admissions:[admission],loadSource});
 }});
}
