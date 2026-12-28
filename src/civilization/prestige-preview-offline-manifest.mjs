const hex=/^[a-f0-9]{64}$/;
export const previewManifestDigest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const require=(ok,message)=>{if(!ok)throw Error('Private offline preview manifest: '+message);};
export async function offlinePreviewManifestIdentity({manifestSha256,pairBytes,scope},origin){
 const url=new URL(origin);require(['127.0.0.1','localhost'].includes(url.hostname)&&url.protocol==='http:','loopback only');
 require(hex.test(manifestSha256)&&typeof pairBytes==='string'&&typeof scope?.site==='string'&&/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(scope.site)&&scope.site.startsWith('civ:surface-v1:'+scope.seed+':')&&Number.isSafeInteger(scope.seed)&&typeof scope.generator==='string','exact scope, pair and digest');
 const pair=await previewManifestDigest(new TextEncoder().encode(pairBytes)),name='mythwrought-prestige-private-preview-'+manifestSha256+'-'+pair;
 return {name,key:new URL('/__mw-private-preview-manifest/'+manifestSha256+'/'+pair+'/'+encodeURIComponent(scope.site)+'/'+encodeURIComponent(scope.generator),url.origin).href,pair,manifestSha256,site:scope.site,generator:scope.generator};
}
/** Only the preboot harness calls this while the existing exact manifest-only network grant is active.
 * No self-inclusion in manifest, no normal game cache or runtime network override. */
export async function cachePrivatePreviewManifest(request,{origin,cacheStorage,fetcher,online}){
 require(online===true&&cacheStorage?.open&&typeof fetcher==='function','preboot online grant only');
 const id=await offlinePreviewManifestIdentity(request,origin),cache=await cacheStorage.open(id.name);require(!await cache.match(id.key),'manifest already present');const response=await fetcher(new URL('/nonblock-stage-assets.json',origin).href,{cache:'no-store'});
 require(response?.ok,'manifest fetch refused');const bytes=await response.arrayBuffer();require(await previewManifestDigest(bytes)===id.manifestSha256,'fetched manifest digest mismatch');

 await cache.put(id.key,new Response(bytes,{headers:{'content-type':'application/json','x-mw-preview-manifest-sha256':id.manifestSha256,'x-mw-preview-pair-sha256':id.pair,'x-mw-preview-site':id.site,'x-mw-preview-generator':id.generator}}));
 return {cached:true,bytes:bytes.byteLength,...id};
}
/** Strict offline cached read only; absence or byte mutation refuses instead of fallback. */
export async function readPrivateOfflinePreviewManifest(request,{origin,cacheStorage,online,qualification}){
 require(request.offlineManifest===true&&online===false&&cacheStorage?.open,'explicit offline private grant only');
 require(qualification?.active===true&&qualification.naturalBirthAllowed===false&&qualification.site===request.scope.site&&qualification.seed===request.scope.seed&&qualification.generator===request.scope.generator,'stale qualification');
 const parsed=JSON.parse(request.pairBytes);
 require(typeof parsed.placement==='string'&&typeof parsed.paving==='string'&&await previewManifestDigest(new TextEncoder().encode(parsed.placement))===qualification.placementSha256&&await previewManifestDigest(new TextEncoder().encode(parsed.paving))===qualification.pavedStageSha256,'stale signed pair');
 const id=await offlinePreviewManifestIdentity(request,origin),cache=await cacheStorage.open(id.name),response=await cache.match(id.key);
 require(response?.ok&&response.headers.get('x-mw-preview-manifest-sha256')===id.manifestSha256&&response.headers.get('x-mw-preview-pair-sha256')===id.pair&&response.headers.get('x-mw-preview-site')===id.site&&response.headers.get('x-mw-preview-generator')===id.generator,'missing or changed exact cached identity');
 const bytes=await response.arrayBuffer();require(await previewManifestDigest(bytes)===id.manifestSha256,'cached manifest digest mismatch');
 return {bytes,proof:{offlineCacheRead:true,manifestSha256:id.manifestSha256,pairSha256:id.pair,site:id.site,bytes:bytes.byteLength}};
}
