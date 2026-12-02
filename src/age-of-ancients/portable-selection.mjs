import {createContinuityCodec} from './portable-continuity.mjs';
import {blessingPolicy} from './blessing-policy.mjs';
export function makeSelectionBoundary(codec,policy){
 // This verifier covers exactly one already authenticated selection proposal. It is not a write, receipt authority or general migration.
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function decodeCanonical(raw,scope){
  const value=codec.decode(raw,scope);
  if(codec.encode(value,scope)!==raw)throw Error("noncanonical portable bytes");
  return value
 }
 function verifySelection(previous,next,scope,command){
  const a=codec.normalize(previous,scope),b=codec.advance(a,next,scope);
  if(command?.kind!=="select"||!same(a.records,b.records))throw Error("selection cannot alter lifecycle");
  const record=a.records.find(r=>r.identity===command.shrineIdentity);
  const expected=policy.select(a.blessings,command,record);
  if(!expected.ok||!expected.changed||!same(expected.state,b.blessings))throw Error("invalid single selection successor");
  return b
 }
 return Object.freeze({decodeCanonical,verifySelection})
}
export const createSelectionBoundary=(limit)=>makeSelectionBoundary(createContinuityCodec(limit),blessingPolicy);
