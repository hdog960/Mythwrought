import assert from'node:assert/strict';
/** One exact preboot manifest fetch; no context/CDP offline toggling here. */
export async function preloadInstitutionPreviewManifest({page,manifestGate,request,record}){
 await page.evaluate(async()=>{if(!navigator.onLine)throw Error('Private manifest preboot already offline');await import('/src/civilization/prestige-preview-offline-manifest.mjs');});
 const lease=manifestGate.begin();let completed,receipt;
 try{completed=await page.evaluate(async req=>{const {cachePrivatePreviewManifest}=await import('/src/civilization/prestige-preview-offline-manifest.mjs');return cachePrivatePreviewManifest(req,{origin:location.origin,cacheStorage:caches,fetcher:fetch,online:navigator.onLine});},request);receipt=lease.read();assert.deepEqual([receipt.reads,receipt.rejected],[1,[]],'Unexpected private preboot network activity');assert.equal(receipt.manifestSha256,request.manifestSha256);assert(completed.cached&&completed.manifestSha256===request.manifestSha256&&completed.site===request.scope.site);const proof={...completed,network:receipt,preboot:true,offlineQualificationNotStarted:true};await record(proof);return proof;}catch(error){await record({ready:false,completed,network:lease.read(),reason:String(error)});throw error;}finally{lease.close();}
}
export async function beginInstitutionOfflinePreview(page,request,preload){
 assert(preload.cached&&preload.preboot&&preload.manifestSha256===request.manifestSha256&&preload.site===request.scope.site);
 assert.equal(await page.evaluate(()=>navigator.onLine),false,'Actual offline navigation required before cached preview');
 const result=await page.evaluate(req=>window.__mythwroughtTest.beginWholeSourcePreview({...req,offlineManifest:true}),request);
 try{const proof=result.offlineManifestProof;assert(proof?.offlineCacheRead===true&&proof.manifestSha256===preload.manifestSha256&&proof.pairSha256===preload.pair&&proof.site===preload.site&&proof.bytes===preload.bytes);assert.equal(await page.evaluate(()=>navigator.onLine),false,'Offline state changed during cached preview');
 return{result,proof:{...proof,preboot:preload,offlineBeforeAndAfter:true}};}catch(error){await page.evaluate(()=>window.__mythwroughtTest.endWholeSourcePreview());throw error;}
}
