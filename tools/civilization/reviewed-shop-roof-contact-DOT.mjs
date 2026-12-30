import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectAuthoredRoofContact} from './prestige-authored-roof-contact.mjs';
import {generalStoreSources,prepareReviewedGeneralStore} from '../../src/civilization/original-general-store.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=a=>a.join(',');
/** Physical contact screen only, never changes authored source, placement or authority. The registered receiving overlay, not the caller, supplies every structural choice. */
export async function inspectReviewedShopRoofContact(blueprint,expectedPayloadSha256){
 const raw=inspectAuthoredRoofContact(blueprint,expectedPayloadSha256);if(raw.state!=='refused'||raw.reason!=='roof-contact-unresolved')return raw;
 const role=generalStoreSources.find(x=>x.canonicalId===blueprint?.id&&x.sourceVersion===expectedPayloadSha256);
 if(!role||hash(blueprint)!==expectedPayloadSha256||!Array.isArray(raw.unresolved)||!raw.unresolved.length||!raw.unresolved.every(x=>x.kind==='wall'&&x.material==='pack5:079'&&x.reason==='Pack 5 requires an explicit authored variant'))return raw;
 const prepared=await prepareReviewedGeneralStore(blueprint,expectedPayloadSha256);if(!prepared||prepared.authority!==false)return raw;
 const structuralChoices=prepared.choices.filter(x=>x.authoredUse==='structural-wall');
 if(structuralChoices.length!==role.plaster||new Set(structuralChoices.map(x=>key(x.at))).size!==structuralChoices.length||!structuralChoices.every(x=>x.asset==='pack5:079'&&x.variant==='chalk-lime-oak-backed'&&Number.isSafeInteger(x.orientation)&&x.orientation>=0&&x.orientation<=3))return raw;
 const maps=new Map(structuralChoices.map(x=>[key(x.at),x])),unknowns=new Set(raw.unresolved.map(x=>key(x.at))),projected=structuredClone(blueprint);let applied=0;
 for(const row of projected.voxels){const k=key([row.x,row.y,row.z]),choice=maps.get(k);if(!choice)continue;if(row.material!==choice.asset||row.kind!=='wall')return raw;
  if(row.physicalVariant!==undefined&&row.physicalVariant!==null){if(row.physicalVariant!==choice.variant||(row.orientation??0)!==choice.orientation)return raw;}
  else {if(!unknowns.has(k))return raw;row.physicalVariant=choice.variant;row.orientation=choice.orientation;applied++;}
 }
 if(applied!==unknowns.size||!raw.unresolved.every(x=>maps.has(key(x.at)))||hash(blueprint)!==expectedPayloadSha256)return raw;
 const projectionSha256=hash(projected),result=inspectAuthoredRoofContact(projected,projectionSha256);if(result.state!=='verified'||result.unsupportedRoofCells!==0||result.unresolvedStructuralCells!==0||result.roofCells!==raw.roofCells||result.rootedRoofCells!==raw.roofCells)return raw;
 return {...result,canonicalId:blueprint.id,payloadSha256:expectedPayloadSha256,grantsPlacementAuthority:false,reviewedStockProjection:{schema:'mythwrought.reviewed-shop-stock-structural-contact.v1',sourceVersion:expectedPayloadSha256,contractSha256:role.placementSha256,choiceSha256:hash(structuralChoices),projectionSha256,applied,rawRefusal:{reason:raw.reason,unsupportedRoofCells:raw.unsupportedRoofCells,unresolvedStructuralCells:raw.unresolvedStructuralCells},sourceUnchanged:true,authority:false}};
}
export async function requireReviewedShopRoofContact(blueprint,expectedPayloadSha256){const result=await inspectReviewedShopRoofContact(blueprint,expectedPayloadSha256);if(result.state==='refused'){const error=new Error('Authored roof receiving preflight: '+result.reason+' ('+(result.unsupportedRoofCells??0)+' roof cells)');error.code='AUTHORED_ROOF_CONTACT_REFUSAL';error.report=result;throw error;}return result;}
