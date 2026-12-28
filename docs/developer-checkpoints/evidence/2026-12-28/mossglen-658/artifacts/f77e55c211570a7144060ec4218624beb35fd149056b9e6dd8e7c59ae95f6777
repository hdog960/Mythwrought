// The runner grants this marker only to its private loopback installed context. Never save it.
export const prestigeQualificationMarker='__mythwroughtPrestigeQualification';
const digest=/^[a-f0-9]{64}$/;
export function qualificationEcologyStatus({hostname,alphaPreview,isolated,leaseCurrent,seed,generator,index,marker}={}){
 const denied={active:false,naturalBirthAllowed:true};
 if(!['localhost','127.0.0.1'].includes(hostname)||alphaPreview!==true||isolated!==true||leaseCurrent!==true||!Number.isSafeInteger(seed)||generator!=='mythwrought-world-ascension-v120'||marker?.seed!==seed||marker?.generator!==generator||typeof marker.site!=='string'||!marker.site.startsWith('civ:surface-v1:'+seed+':')||!digest.test(marker.placementSha256)||!digest.test(marker.pavedStageSha256)||!Array.isArray(index?.sites))return denied;
 const rows=index.sites.filter(row=>row.scope?.site===marker.site&&row.scope?.seed===seed&&row.scope?.generator===generator&&row.scope?.isolated===true&&row.placementSha256===marker.placementSha256&&row.pavedStageSha256===marker.pavedStageSha256);
 return rows.length===1?{active:true,naturalBirthAllowed:false,site:marker.site,seed,generator,placementSha256:marker.placementSha256,pavedStageSha256:marker.pavedStageSha256}:denied;
}
