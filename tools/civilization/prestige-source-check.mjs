// Early source diagnostics. Unsupported formats retain their own specialist checks.
import assert from 'node:assert/strict';
import {authenticatePinnedBlueprint} from './pinned-builder-sources.mjs';
import {matchesModuleProducer,workshopForProducer} from '../../src/civilization/original-material-workshops.mjs';
import {resolveManualFivePackAsset} from '../../src/builder-assets/manual-five-pack.mjs';
import {inspectAuthoredRoofContact} from './prestige-authored-roof-contact.mjs';
import {inspectAuthoredArmorerModuleRoofContact} from './prestige-module-roof-contact.mjs';
import {digest} from './prestige-owner-claims.mjs';

const full = boxes => boxes?.length===1 && String(boxes[0])==='0,0,0,1,1,1';
function top(boxes) {
  const b=boxes?.[0];
  return boxes?.length===1 && b?.length===6 && b[0]===0 && b[1]===0 && b[2]===0 &&
    b[3]===1 && b[5]===1 && Number.isFinite(b[4]) && b[4]>0 && b[4]<=1 ? b[4] : null;
}
function shape(row) {
  const {orientation,variant,numericId}=row[4]??{};
  return resolveManualFivePackAsset(row[3],{orientation,variant,numericId});
}

// Check the actual contact surface of the floor directly below a perimeter wall.
// Do not propose supports at authored door or window openings. Partial geometry
// which needs a specialist is distinct from a proven gap.
export function perimeterGaps(modules,resolve=shape) {
  const cells=new Map(),floor=[],gaps=[],unknown=[];
  for(const {role,cells:rows} of modules) for(const row of rows) {
    const at=row.slice(0,3);
    assert(at.length===3 && at.every(Number.isSafeInteger) && !cells.has(at.join()),'Ambiguous module coordinates');
    cells.set(at.join(),{role,row});
    if(role==='floor')floor.push(row);
  }
  let closed=0;
  for(const row of floor){
    const [x,y,z]=row, at=[x,y,z], wall=cells.get([x,y+1,z].join());
    if(wall?.role!=='wall') continue;
    if([[1,0],[-1,0],[0,1],[0,-1]].every(([i,j])=>cells.get([x+i,y,z+j].join())?.role==='floor'))continue;
    try {
      const a=resolve(row), b=resolve(wall.row), v=top(a.visibleBoxes), c=top(a.collisionBoxes);
      if(!full(b.visibleBoxes)||!full(b.collisionBoxes)||v===null||v!==c)unknown.push(at);
      else if(v<1)gaps.push({at,height:1-v,floor:row[3],wall:wall.row[3]});
      else closed++;
    } catch {unknown.push(at);}
  }
  return {checked:closed+gaps.length+unknown.length,closed,gaps,unknown};
}

export function screenSource(source,version){
  assert.equal(digest(JSON.stringify(source)),version,'Source payload version mismatch');
  const armorer=source.type==='armorer'&&Array.isArray(source.modules);
  const roof=armorer ? inspectAuthoredArmorerModuleRoofContact(source,version) :
    inspectAuthoredRoofContact(source,version);
  const edge=armorer ? perimeterGaps(source.modules) : null;
  const result={authority:false,roof:{state:roof.state,reason:roof.reason,
    cells:roof.roofCells,unsupported:roof.unsupportedRoofCells,unresolved:roof.unresolvedStructuralCells,
    examples:(roof.unsupported?.length?roof.unsupported:roof.unresolved)?.slice(0,4)},
    perimeter:edge&&{checked:edge.checked,closed:edge.closed,gaps:edge.gaps.length,unknown:edge.unknown.length,
      examples:edge.gaps.slice(0,4),unknownExamples:edge.unknown.slice(0,4)}};
  if(edge?.gaps.length)return {...result,hold:'perimeter-wall-gap'};
  if(roof.state==='refused')return {...result,hold:roof.reason};
  return result;
}

// A frozen Builder record may identify a registered producer or use a version
// computed from compiled cells plus the producer blob. Verify it with the
// shared intake code. Never use a custom version as a substitute payload hash.
export function sourceIdentity(payload,original){
  const payloadSha256=digest(JSON.stringify(payload));
  if(!original)return {id:payload.id,version:payloadSha256,payloadSha256};
  const {canonicalId:id,version}=original;
  assert.equal(authenticatePinnedBlueprint(payload,original),payloadSha256,'Builder payload mismatch');
  assert(matchesModuleProducer({canonicalId:id,sourceVersion:version},payload.id),'Invalid Builder producer');
  const mapped=workshopForProducer(payload.id,version);
  if(mapped)assert(mapped.canonicalId===id&&original.producerId===payload.id&&payloadSha256===version,
    'Different mapped Builder record');
  if(original.versionBasis==='compiled-cells-and-source'){
    assert(typeof original.sourceBlob==='string'&&original.sourceBlob.length,'Missing producer blob');
    assert.equal(original.payloadSha256,payloadSha256,'Compiled payload needs its exact payload pin');
  }
  return {id,version,payloadSha256};
}
