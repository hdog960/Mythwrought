import { review } from '../../assets/civilization/seed32231-v55-desert-city/review.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference } from './placement-stage.mjs';
import { placeCombinedReviewedExtension, readCombinedVillagePlacementReceipt } from './service-placement.mjs';

const { scope, placementSha256, pavedStageSha256 } = review;
const schoolId = 'r4:schoolhouse:desert:medium:01';
const sourceVersion = '27ae8b4099f06a2771a1563cc65db6db291e2ba9f5773393d5c9a8fb1572df8a';
const digest = '2bae34e2d91350dbae405a93c4d4cf939a5a4611e3c2ce675bc797f6a85e9de3';
const extension = 'schoolhouse-01';
const source = new URL('../../assets/civilization/seed32231-v55-desert-city/saffrongate-school.json.gz', import.meta.url);
const placementReference = villagePlacementReceiptReference(scope, placementSha256);
const pavingReference = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
export const desertSchoolReference = villagePlacementReceiptReference(scope, digest, 'extension', extension);

async function readDraft(){
  const response = await fetch(source);
  if (!response.ok || !response.body) throw Error('Original schoolhouse stages are unavailable');
  const { record } = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
  if (typeof record !== 'string') return null;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(record));
  if (Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2,'0')).join('') !== digest) return null;
  const { stage } = openVillagePlacementStage(record, scope);
  if (stage?.extension !== extension || stage.plots.length !== review.selection.length+1 ||
      JSON.stringify(stage.plots.slice(0,-1)) !== JSON.stringify(review.selection)) return null;
  const plot = stage.plots.at(-1);
  return plot.canonicalId === schoolId && plot.sourceVersion === sourceVersion ? record : null;
}

export async function openReviewedDesertSchool({ indexedDB, storage, verifyWriteAuthority, recoverOnly = false }){
  const current = () => verifyWriteAuthority(scope) === true;
  if (!current()) return {ok:false,state:'stale-review'};
  if (!recoverOnly) {
    const prior = await readCombinedVillagePlacementReceipt({indexedDB,reference:desertSchoolReference,isCurrent:current});
    if (current() && prior?.ok && prior.replayed && prior.receipt.revision === 3) return {ok:true,receipt:prior.receipt};
  }
  const record = await readDraft();
  if (!record || !current()) return {ok:false,state:'unreviewed-extension'};
  return placeCombinedReviewedExtension({indexedDB,storage,scope,record,placementReference,pavingReference,
    extensionReference:desertSchoolReference,verifyWriteAuthority:current,recoverOnly});
}
