import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
export function assertExactDispatchIdentity(expected,{plot,source,entry,classification,role,ware,pairBytes,nativeBytes}) {
 const sha=b=>createHash('sha256').update(b).digest('hex');
 assert.deepEqual({canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,contractSha256:source.placementSha256,classification,occupation:role.occupation,ware:ware.id,pairSha256:sha(pairBytes),nativeSha256:sha(nativeBytes)},expected,'Wrong exact pre-dispatch identity');
 assert.equal(sha(JSON.stringify(entry.placement)),expected.contractSha256,'Wrong exact pre-dispatch contract');
 assert.equal(source.canonicalId,expected.canonicalId);assert.equal(source.sourceVersion,expected.sourceVersion);
 assert.equal(source.occupation??'shopkeeper',expected.occupation);
 return true;
}
