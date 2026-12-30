import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{verifyMaterialInteriorRayScope}from'./civ-material-strict-interior-visual.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),pin=/^[a-f0-9]{64}$/;
const cache=new WeakMap();
function bound(scope,identity,target,aspect){assert(pin.test(identity.manifestSha256)&&pin.test(identity.pairSha256)&&pin.test(identity.nativeSha256));assert.equal(hash(scope.rows),scope.rowsSha256);assert.equal(hash(scope.physical),scope.physicalSha256);assert(Array.isArray(target)&&target.length===3&&target.every(Number.isFinite)&&Number.isFinite(aspect)&&aspect>0);return hash({sourceVersion:scope.sourceVersion,plot:scope.plot,rows:scope.rowsSha256,physical:scope.physicalSha256,identity:{manifestSha256:identity.manifestSha256,pairSha256:identity.pairSha256,nativeSha256:identity.nativeSha256},target,aspect});}
/** Exact in-process, read-only warm static ray cache. Never a live owner or visual proof. */
export function rememberMaterialInteriorPreflight(scope,identity,proof){
 verifyMaterialInteriorRayScope(scope,proof);const token=Object.freeze({authority:false,actualDrawProved:false,kind:'material-interior-static-preflight-v1'}),frozen=structuredClone(proof);cache.set(token,{k:bound(scope,identity,proof.target,proof.aspect),proof:frozen,sha:hash(frozen)});return token;
}
export function reuseMaterialInteriorPreflight(token,scope,identity,{target,aspect}){
 const entry=cache.get(token);if(!entry)return null;
 if(entry.k!==bound(scope,identity,target,aspect))return null;
 assert.equal(entry.sha,hash(entry.proof));assert.deepEqual(entry.proof.target,target);assert.equal(entry.proof.aspect,aspect);verifyMaterialInteriorRayScope(scope,entry.proof);
 return structuredClone(entry.proof);
}
