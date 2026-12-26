/** Diagnostic only: classifies the existing stock witness. Does not alter selection, draw budget or acceptance. */
export function classifySourceOwnerDraw(witness) {
 if(!witness||!Array.isArray(witness.expected)||!Array.isArray(witness.ineligible)||!Array.isArray(witness.missing)||!Array.isArray(witness.pending)||!Array.isArray(witness.notDrawn))return {class:'unavailable',captureCandidate:false};
 const {expected,ineligible,missing,pending,notDrawn,offscreen=[]}=witness;
 const selectionCutoff=ineligible.length>0,selectedFault=missing.length>0||pending.length>0||notDrawn.length>0;
 const frameReady=witness.legal===true&&witness.aimed===true&&witness.fresh===true&&witness.healthy===true&&expected.length>0;
 return {class:!frameReady?'unavailable-or-invalid':selectedFault?'selected-owner-incomplete':selectionCutoff?'stock-selection-cutoff':'selected-owners-drawn',
  fullView:false,captureCandidate:frameReady&&!selectedFault,selectionCutoff,selectedFault,
  counts:{selected:expected.length,visibleOutsideStockSelection:ineligible.length,selectedMissing:missing.length,selectedPending:pending.length,selectedNotDrawn:notDrawn.length,offscreen:offscreen.length}};
}
