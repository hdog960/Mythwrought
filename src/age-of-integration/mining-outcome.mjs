// GI1 candidate only: original block-action receipt adapter, not a live producer or XP grant.
export function projectMiningOutcome({scope,context,receipt,readCell,cursor}={}) {
  // Candidate boundary: the eventual authorized host must supply all four
  // observations and the consumer's committed cursor. No UI or save writes.
  const deny=reason=>({ok:false,reason});
  const id=v=>typeof v==="string"&&v.length>0&&v.length<=128&&v.trim()===v;
  if(!scope||!context||!cursor||!receipt)return deny("missing-authority-context");
  if(![scope.worldId,scope.profileId,scope.revision].every(id)||
     scope.source!=="original:block-action")return deny("unknown-source");
  if(context.worldId!==scope.worldId||context.profileId!==scope.profileId||
     context.source!==scope.source||context.revision!==scope.revision)return deny("scope-mismatch");
  if(cursor.worldId!==scope.worldId||cursor.profileId!==scope.profileId||
     cursor.source!==scope.source||cursor.revision!==scope.revision)return deny("cursor-scope");
  if(context.mode!=="survival")return deny("ineligible-mode");
  if(!Number.isSafeInteger(cursor.sequence)||cursor.sequence<0||
     !Number.isSafeInteger(context.sequence)||context.sequence<=0||
     context.sequence!==cursor.sequence+1)return deny("sequence");
  if(context.attemptId!==String(context.sequence))return deny("attempt-identity");
  if(receipt.ok!==true||receipt.mode!=="mine"||receipt.requiresRecovery||
     receipt.next!==0||!Number.isSafeInteger(receipt.previous)||receipt.previous<=0||
     receipt.block!==receipt.previous)return deny("uncommitted-mine");
  const validCell=c=>Array.isArray(c)&&c.length===3&&c.every(Number.isSafeInteger)&&c[1]>=-210&&c[1]<=256;
  if(!validCell(receipt.cell)||!validCell(context.targetCell)||
     !receipt.cell.every((v,i)=>v===context.targetCell[i])||
     context.previous!==receipt.previous)return deny("target-mismatch");
  const cells=receipt.affectedCells??[receipt.cell];
  if(!Array.isArray(cells)||cells.length<1||cells.length>512||!cells.every(validCell)||
     !cells[0].every((v,i)=>v===receipt.cell[i])||
     new Set(cells.map(c=>JSON.stringify(c))).size!==cells.length)return deny("invalid-footprint");
  if(typeof readCell!=="function")return deny("missing-readback");
  try{if(cells.some(c=>readCell(...c)!==0))return deny("readback-mismatch");}
  catch{return deny("readback-failed");}
  const event=Object.freeze({schemaVersion:1,kind:"block-mined-observation",
    worldId:scope.worldId,profileId:scope.profileId,source:scope.source,
    revision:scope.revision,sequence:context.sequence,attemptId:context.attemptId,
    replayId:JSON.stringify([scope.worldId,scope.profileId,scope.source,scope.revision,context.sequence]),
    cell:Object.freeze([...receipt.cell]),previous:receipt.previous,
    affectedCellCount:cells.length});
  // This is a proposal, not an acknowledgement or durable transaction.
  return {ok:true,event,proposedCursor:Object.freeze({...cursor,sequence:context.sequence})};
}
