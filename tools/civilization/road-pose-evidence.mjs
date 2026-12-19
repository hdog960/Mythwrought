const point=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isSafeInteger);
function fillCells(rows){
  if(!Array.isArray(rows)||rows.some(row=>!Number.isSafeInteger(row?.fromY)||
    !Number.isSafeInteger(row?.toYExclusive)||row.fromY>=row.toYExclusive))return null;
  return rows.reduce((sum,row)=>sum+row.toYExclusive-row.fromY,0);
}

// Consume only the immediately returned retained-road receiver preflight.
// This caller never supplies an approach fill or paving permit.
export function describeRoadReceiverPose(pose,result,deferredRoad){
  const base={pose:{origin:[...pose.origin],turns:pose.turns}};
  if(result?.ok===false&&typeof result.reason==='string')
    return {...base,classification:'blocked',reason:result.reason,...(point(result.at)&&{at:[...result.at]})};
  const i=result?.inspection;
  const foundation=fillCells(i?.terrain?.foundation),approach=fillCells(i?.derivedApproachFill??[]);
  if(result?.ok!==true||i?.groundPlanComplete!==true||i.conflicts?.length!==0||!Array.isArray(i.terrain?.cuts)||
    foundation===null||approach===null||(i.recessLanding?.kind==='one-block'&&!approach)||
    (deferredRoad!==undefined&&!Array.isArray(deferredRoad?.cells)))
    return {...base,classification:'unknown',reason:'missing-complete-receiver-evidence'};
  const edits={cuts:i.terrain.cuts.length,foundation,approach,newPavers:deferredRoad?.cells.length??0};
  return {...base,classification:Object.values(edits).some(Boolean)?'fits-with-bounded-edits':'fits-untouched',edits};
}
