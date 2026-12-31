import assert from 'node:assert/strict';
import {generalStoreSources,prepareReviewedGeneralStore,reviewedShopPhysicalLocalCells} from '../../src/civilization/original-general-store.mjs';
import {approvedPreviewFloorMoves} from '../../src/civilization/prestige-whole-source-preview.mjs';
// Share the exact live preview movement guard with all Node camera/geometry plans.
// Do not change the legacy browser/runtime fitted-mount projection.
export async function prepareReviewedShopPhysicalLocalCells(blueprint,sourceVersion){
 const source=generalStoreSources.find(s=>s.canonicalId===blueprint.id&&s.sourceVersion===sourceVersion),proof=await prepareReviewedGeneralStore(blueprint,sourceVersion);
 assert(source&&proof,'Unregistered or changed reviewed shop source');
 const moves=approvedPreviewFloorMoves(blueprint,source,proof),rows=reviewedShopPhysicalLocalCells(blueprint,sourceVersion).map(at=>moves.get(at.join(','))??at);
 assert.equal(new Set(rows.map(at=>at.join(','))).size,rows.length,'Duplicate projected physical coordinates');
 return rows;
}
