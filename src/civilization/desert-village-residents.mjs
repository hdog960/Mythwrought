import { review } from '../../assets/civilization/seed27206-v55-desert-village/review.mjs';
import { desertVillageHomes } from '../../assets/civilization/seed27206-v55-desert-village/residents.mjs';
import { villagePlacementReceiptReference } from './placement-stage.mjs';
import { openReviewedHearthResidents } from './reviewed-hearth-residents.mjs';

const { scope, pavedStageSha256 } = review;
export const desertVillageRoadReference = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');

export function openReviewedDesertVillageResidents(ports, receipts) {
  return openReviewedHearthResidents(ports, receipts, { ...review, homes: desertVillageHomes, displayName: 'Desert Village Resident' });
}
