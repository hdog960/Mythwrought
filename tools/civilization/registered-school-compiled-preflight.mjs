import assert from'node:assert/strict';import{createHash}from'node:crypto';import{registeredSchoolSource}from'../../src/civilization/ordinary-registered-school.mjs';import{originalInstitutionPlacement}from'../../src/civilization/original-institution.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
/** Actual stock receiving catalog, not candidate source bytes alone. */
export async function verifyRegisteredSchoolCompiledSource({catalog,plot,contract,blueprint}){
 const reg=registeredSchoolSource(plot);assert(reg,'Unregistered exact school source/version');assert.deepEqual([plot.canonicalId,plot.sourceVersion],[blueprint.id,hash(blueprint)]);assert.equal(hash(contract),reg.placementContractSha256);
 const entry=catalog.get(plot.canonicalId);
 assert(entry?.canonicalId===plot.canonicalId&&entry.sourceVersion===plot.sourceVersion&&entry.category==='schoolhouse'&&entry.biome===reg.biome&&entry.size===reg.size&&entry.settlements?.includes(reg.settlement),'Missing exact compiled school receiver: '+plot.canonicalId);
 assert.equal(hash(entry.placement),reg.placementContractSha256,'Changed compiled school contract');
 const installed=await catalog.loadBlueprint(plot.canonicalId,{settlement:reg.settlement,version:plot.sourceVersion});assert(installed&&hash(installed)===plot.sourceVersion,'Missing/changed exact installed school payload');assert.deepEqual(installed,blueprint);
 assert.deepEqual(originalInstitutionPlacement(installed,plot.sourceVersion).placement,originalInstitutionPlacement(blueprint,plot.sourceVersion).placement);
 return Object.freeze({canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,classification:reg.settlement,contractSha256:reg.placementContractSha256,nativeContractSha256:hash(originalInstitutionPlacement(installed,plot.sourceVersion).placement),candidateOnly:true});
}
