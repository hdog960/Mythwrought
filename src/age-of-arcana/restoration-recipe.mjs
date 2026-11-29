// Reserved CP8 Arcana-MA3-01 (#541/#521/#524). Candidate recipe v1, never a live grant.
import {MENDERS_SIGIL} from './restoration-catalyst.mjs';
export const MENDERS_SIGIL_RECIPE=Object.freeze({
 schemaVersion:1,id:'artifice:recipe:menders-sigil',
 stationRef:'artifice:candidate-station:handcraft',
 ingredients:Object.freeze([Object.freeze({itemId:'artifice:material:clay-lump',quantity:1})]),
 outputs:Object.freeze([Object.freeze({itemId:MENDERS_SIGIL.id,quantity:1})]),
 durationTicks:16,requirements:Object.freeze({status:'pending-owner-mapping'}),
 unlock:Object.freeze({kind:'candidate-starter'}),authority:'isolated-candidate'
});
// Existing soft-clay item is defined; hardened mountain clay is only a possible
// geological lead, not equivalent material or approved acquisition. No live station
// or renewable inventory route is established by the preview recipe.
export const MENDERS_SIGIL_ACQUISITION=Object.freeze({
 status:'pending-owner-mapping',
 materialCatalogBlob:'10354cfaae6ffa7368a94bd692f0fe428d8fd1ed',
 craftingBlob:'e358f21b10c5ceec4a281be4e5c049ab5aa0bb22',
 naturalCandidate:Object.freeze({id:'biome130:050',name:'Hardened mountain clay',
  sourceBlob:'9e3c68c2284fc0f3d6a05f1fddd40364ef5ca1f8',status:'not-approved-for-clay-lump'}),
 unresolved:Object.freeze(['clay-lump-acquisition','handcraft-host','magical-inscription-eligibility','atomic-recipe-settlement'])
});
