import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {checkPendingRetainedQa} from '../tools/civilization/pending-retained-road-qa.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const bytes=j=>Buffer.from(JSON.stringify(j));
const source=bytes({id:'r1:house:desert:small:005',biome:'desert'});
const sourceVersion=sha(source);
const contract={entrances:[{at:[7,1,1],facing:'north',road:true}],orientations:[0]};
const sourceMeta=bytes({results:[{canonicalId:'r1:house:desert:small:005',sourceVersion,biome:'desert',placement:contract}]});
const hashes={sourceVersion,contractArtifact:sha(sourceMeta),contract:sha(bytes(contract))};
const packet={schema:'mythwrought.pending-retained-road-qa.v1',candidate:{id:'r1:house:desert:small:005',biome:'desert',classification:'village',
 sourceVersion,contractSha256:hashes.contract,contractArtifactSha256:hashes.contractArtifact},sites:[]};
const files=new Map([[sourceVersion,source],[hashes.contractArtifact,sourceMeta]]);
const check=(j,expected)=>checkPendingRetainedQa({packetBytes:bytes(j),expectedQaSha256:expected??sha(bytes(j)),readArtifact:id=>files.get(id)});
test('pending original needs no catalog admission and missing independent site remains evidence only',async()=>{
 assert.deepEqual(await check(packet),{state:'needs-evidence',verifiedSiteCount:0,placementAuthority:false,catalogAuthority:false,sites:[]});
 assert.equal((await check({...packet,candidate:{...packet.candidate,contractSha256:'0'.repeat(64)}})).state,'refused');
});
test('owner pin and QA schema reject fixture receipt or a production layout by substitution',async()=>{
 assert.equal((await check(packet,'0'.repeat(64))).state,'refused');
 for(const schema of ['actual-browser-dev-fixture-only','mythwrought.production-qualification-receipt.v1']){
  assert.equal((await check({...packet,schema})).state,'refused');
 }
 const absent=await checkPendingRetainedQa({packetBytes:bytes(packet),expectedQaSha256:sha(bytes(packet)),readArtifact:()=>null});
 assert.equal(absent.state,'needs-evidence');
 assert.equal(absent.catalogAuthority,false);
});
