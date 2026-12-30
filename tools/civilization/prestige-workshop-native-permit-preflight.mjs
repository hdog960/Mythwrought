/** Read-only pre-dispatch check. It never grants native, ownership or installed authority. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {stonemasons} from '../../src/civilization/original-stonemasons.mjs';
import {materialWorkshops} from '../../src/civilization/original-material-workshops.mjs';
import {authorizeOrdinaryInstitutionHill} from '../../src/civilization/ordinary-theater-hill.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x));
export async function preflightRegisteredWorkshopNativePermit({sourceBytes,contractBytes,source,version,contractSha256,site,argv}){
 const base={schema:'mythwrought.registered-workshop-native-permit-preflight.v1',authority:false,source,version,contractSha256,requiresNativeOwnerReservationAndRootGo:true};
 try{
  assert(Buffer.isBuffer(sourceBytes)&&Buffer.isBuffer(contractBytes));
  assert.equal(sha(sourceBytes),version,'source byte mismatch');
  const blueprint=JSON.parse(sourceBytes),contract=JSON.parse(contractBytes);
  assert.equal(hash(blueprint),version,'source serialization mismatch');
  assert.equal(sha(contractBytes),contractSha256,'contract byte mismatch');
  assert.equal(hash(contract),contractSha256,'contract semantic pin mismatch');
  assert.equal(contract.canonicalId,source);assert.equal(contract.sourceVersion,version);assert.deepEqual(contract.orientations,[0]);
  const exact=[...stonemasons,...materialWorkshops].find(r=>r.canonicalId===source&&r.sourceVersion===version&&r.placementContractSha256===contractSha256);
  assert(exact,'unregistered exact source or contract');
  assert.equal(exact.classification,site.classification,'wrong stock settlement classification');
  assert.equal(exact.biome,site.biome,'wrong stock biome');
  assert.equal(exact.turns,0);
  assert(Array.isArray(argv)&&argv.every(a=>typeof a==='string'));
  assert.deepEqual(argv.filter(a=>/^r3[ab]?:/.test(a)),[source],'wrong native exact source argument');
  assert.equal(argv.filter(a=>a.endsWith('-module-probe')).length,1);
  assert(argv.includes('--'+site.classification+'-module-probe'),'wrong module probe mode');
  assert.deepEqual(argv.filter(a=>a.startsWith('--turn=')),['--turn=0']);
  assert.equal(argv.filter(a=>a==='--capture-public-approach-course').length,1);
  assert(await authorizeOrdinaryInstitutionHill(site,blueprint,contract),'stock exact source/contract hill authorization missing');
  return {...base,state:'stock-source-permit-confirmed',readyForNativePlanning:true,classification:exact.classification,biome:exact.biome,sourceBytesSha256:sha(sourceBytes),contractBytesSha256:sha(contractBytes)};
 }catch(e){return {...base,state:'hold-before-native-launch',readyForNativePlanning:false,reason:String(e.message??e)};}
}
// Optional CLI from the exact private/native stage: explicit inputs, no world.
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [specPath,specSha]=process.argv.slice(2),bytes=readFileSync(specPath);assert.equal(sha(bytes),specSha);const spec=JSON.parse(bytes);
 const result=await preflightRegisteredWorkshopNativePermit({...spec,sourceBytes:readFileSync(spec.sourcePath),contractBytes:readFileSync(spec.contractPath)});console.log(JSON.stringify(result));process.exitCode=result.readyForNativePlanning?0:1;
}

