import assert from 'node:assert/strict';

const healthSources=new Set(['aetherwilds:initialize-health','health:reserve','health:event','health:clear']);

export function isGatewayHealthReceipt(receipt){
  return healthSources.has(receipt.request.source);
}

export function gatewayReceiptExtension(previous,current){
  assert.deepEqual([current.version,current.scope],[previous.version,previous.scope]);
  assert.equal(current.revision,current.receipts.length);
  assert.deepEqual(current.receipts.slice(0,previous.revision),previous.receipts);
  const actorId=previous.receipts[0].request.actorId;
  const extension=current.receipts.slice(previous.revision);
  assert.ok(extension.every((row,index)=>row.revision===previous.revision+index+1&&
    row.request.expectedRevision===row.revision-1&&row.request.actorId===actorId));
  return extension;
}
