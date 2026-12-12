import { review as villageReview } from '../../assets/civilization/seed27206-v55-desert-village/review.mjs';
import { desertVillageHomes } from '../../assets/civilization/seed27206-v55-desert-village/residents.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { openReviewedSettlementResidents } from './reviewed-settlement-residents.mjs';

export const desertVillageRoadReference = villagePlacementReceiptReference(villageReview.scope, villageReview.pavedStageSha256, 'road');

export function openReviewedDesertVillageResidents(ports, receipts) {
  return openReviewedSettlementResidents(ports, receipts, { review: villageReview, homes: desertVillageHomes,
    displayName: 'Desert Village Resident' });
}
