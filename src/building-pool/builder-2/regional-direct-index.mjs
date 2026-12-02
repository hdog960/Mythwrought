// B2 S06 direct compressed section construction. No whole-wall dense section staging.
import {resolveRegionalWall} from '../builder-a/session49-wall-material-sidecar.mjs';
import {compactWallMaterialSidecar} from './regional-compact-sidecar.mjs';
import {TypedRegionalIntervals} from './regional-typed-intervals.mjs';
import {regionalMortarCandidate,REGIONAL_WALLS} from './regional-mortar.mjs';
import {decodeRegionalSection,createRegionalDecodeCache} from './regional-stream-index.mjs';
const sectionKey=(x,y,z)=>[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(',');
const offset=(x,y,z)=>(x&15)+16*(z&15)+256*(y&15);
// Sorted disjoint intervals [start,endExclusive,code]; insertion merges equal neighbors.
export function insertRegionalCell(a,i,c){
 if(!Number.isInteger(i)||i<0||i>=4096||!Number.isInteger(c)||c<1||c>255)throw Error('invalid cell');
 let lo=0,hi=a.length;while(lo<hi){let m=(lo+hi)>>>1;if(a[m][0]<i)lo=m+1;else hi=m;}
 const l=a[lo-1],r=a[lo];if((l&&l[1]>i)||(r&&r[0]===i))throw Error('duplicate cell');
 const left=l&&l[1]===i&&l[2]===c,right=r&&r[0]===i+1&&r[2]===c;
 if(left&&right){l[1]=r[1];a.splice(lo,1);}else if(left)l[1]=i+1;else if(right)r[0]=i;else a.splice(lo,0,[i,i+1,c]);
}
export function buildDirectRegionalIndex(bp,plan,crate){
 const ref=REGIONAL_WALLS[bp.id];if(!ref)throw Error('ownership fence');
 const intervals=new Map(),palette=[null],codes=new Map(),sidecar={};let count=0,regional=0,runCount=0,peakRuns=0,intervalBytes=0,peakIntervalBytes=0,peakStagingTypedBytes=0;
 for(const s of compactWallMaterialSidecar(bp,plan,sidecar)){
  const isRegional=s.sourceRef===ref,key=isRegional?ref+'|'+s.sourceYaw:s.alternateRef+'|'+s.alternateYaw;
  let code=codes.get(key);if(!code){let boxes;if(isRegional){const a=regionalMortarCandidate(bp.id,ref,s.sourceYaw);boxes=[...a.originalBoxes,...a.mortarBoxes];}else if(s.alternateRef==='pack4:057'){if(crate.id!==bp.id||crate.at.join(',')!==s.at.join(',')||crate.rotation!==s.alternateYaw)throw Error('crate mismatch');boxes=crate.collisionBoxes;}else boxes=resolveRegionalWall(s.alternateRef,s.alternateYaw)?.boxes;
  if(!boxes||palette.length>255)throw Error('palette overflow or unresolved geometry');code=palette.length;palette.push(boxes);codes.set(key,code);}
  const [x,y,z]=s.at,k=sectionKey(x,y,z);let a=intervals.get(k);if(!a){a=new TypedRegionalIntervals();intervals.set(k,a);intervalBytes+=a.capacityBytes;}const n=a.length,before=a.capacityBytes;a.insert(offset(x,y,z),code);if(a.capacityBytes!==before){peakStagingTypedBytes=Math.max(peakStagingTypedBytes,intervalBytes+a.capacityBytes+sidecar.occupancyBytes);intervalBytes+=a.capacityBytes-before;}peakIntervalBytes=Math.max(peakIntervalBytes,intervalBytes);peakStagingTypedBytes=Math.max(peakStagingTypedBytes,intervalBytes+sidecar.occupancyBytes);runCount+=a.length-n;peakRuns=Math.max(peakRuns,runCount);count++;if(isRegional)regional++;
 }
 const backing=new Map();let backingBytes=0,verified=0,dense=0,runs=0,peakTyped=0,peakCombinedTyped=peakStagingTypedBytes;
 for(const [k,a] of intervals){const p=a.encode();if(p.kind==='dense')dense++;else runs++;
  const decoded=decodeRegionalSection(p);let pos=0;for(let i=0;i<4096;i++){while(pos<a.length&&i>=a.data[pos*3+1])pos++;const expected=pos<a.length&&i>=a.data[pos*3]?a.data[pos*3+2]:0;if(decoded[i]!==expected)throw Error('direct decode mismatch');if(expected)verified++;}
  backing.set(k,p);backingBytes+=p.data.byteLength;peakTyped=Math.max(peakTyped,backingBytes+decoded.byteLength);peakCombinedTyped=Math.max(peakCombinedTyped,intervalBytes+backingBytes+decoded.byteLength);intervalBytes-=a.capacityBytes;intervals.delete(k);
 }
 if(intervalBytes!==0)throw Error('interval disposal mismatch');
 if(verified!==count)throw Error('count mismatch');
 const cache=createRegionalDecodeCache(backing,8);
 return {get(x,y,z){return palette[cache.get(sectionKey(x,y,z))?.[offset(x,y,z)]??0]??undefined;},stats:{sourceCells:count,regionalCells:regional,verifiedCells:verified,sectionCount:backing.size,backingBytes,denseSections:dense,runSections:runs,peakIntervals:peakRuns,conversionPeakAccountedTypedBytes:peakTyped,paletteEntries:palette.length-1,paletteNumericPayloadBytes:palette.slice(1).reduce((n,b)=>n+b.length*48,0),sidecar,peakIntervalCapacityBytes:peakIntervalBytes,peakStagingTypedBytes,peakCombinedAccountedTypedBytes:peakCombinedTyped,remainingIntervalCapacityBytes:intervalBytes,cache:cache.stats},dispose(){cache.dispose();return cache.residentBytes();}};
}
