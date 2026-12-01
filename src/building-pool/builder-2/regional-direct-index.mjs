// B2 S06 direct compressed section construction. No whole-wall dense section staging.
import {resolveRegionalWall} from '../builder-a/session49-wall-material-sidecar.mjs';
import {compactWallMaterialSidecar} from './regional-compact-sidecar.mjs';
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
 const intervals=new Map(),palette=[null],codes=new Map(),sidecar={};let count=0,regional=0,runCount=0,peakRuns=0;
 for(const s of compactWallMaterialSidecar(bp,plan,sidecar)){
  const isRegional=s.sourceRef===ref,key=isRegional?ref+'|'+s.sourceYaw:s.alternateRef+'|'+s.alternateYaw;
  let code=codes.get(key);if(!code){let boxes;if(isRegional){const a=regionalMortarCandidate(bp.id,ref,s.sourceYaw);boxes=[...a.originalBoxes,...a.mortarBoxes];}else if(s.alternateRef==='pack4:057'){if(crate.id!==bp.id||crate.at.join(',')!==s.at.join(',')||crate.rotation!==s.alternateYaw)throw Error('crate mismatch');boxes=crate.collisionBoxes;}else boxes=resolveRegionalWall(s.alternateRef,s.alternateYaw)?.boxes;
  if(!boxes||palette.length>255)throw Error('palette overflow or unresolved geometry');code=palette.length;palette.push(boxes);codes.set(key,code);}
  const [x,y,z]=s.at,k=sectionKey(x,y,z);let a=intervals.get(k);if(!a){a=[];intervals.set(k,a);}const n=a.length;insertRegionalCell(a,offset(x,y,z),code);runCount+=a.length-n;peakRuns=Math.max(peakRuns,runCount);count++;if(isRegional)regional++;
 }
 const backing=new Map();let backingBytes=0,verified=0,dense=0,runs=0,peakTyped=0;
 for(const [k,a] of intervals){let p;if(a.length*6>=4096){const data=new Uint8Array(4096);for(const [s,e,c] of a)data.fill(c,s,e);p={kind:'dense',data};dense++;}else{p={kind:'runs',data:Uint16Array.from(a.flatMap(([s,e,c])=>[s,e-s,c]))};runs++;}
  const decoded=decodeRegionalSection(p);let pos=0;for(let i=0;i<4096;i++){while(pos<a.length&&i>=a[pos][1])pos++;const expected=pos<a.length&&i>=a[pos][0]?a[pos][2]:0;if(decoded[i]!==expected)throw Error('direct decode mismatch');if(expected)verified++;}
  backing.set(k,p);backingBytes+=p.data.byteLength;peakTyped=Math.max(peakTyped,backingBytes+decoded.byteLength);intervals.delete(k);
 }
 if(verified!==count)throw Error('count mismatch');
 const cache=createRegionalDecodeCache(backing,8);
 return {get(x,y,z){return palette[cache.get(sectionKey(x,y,z))?.[offset(x,y,z)]??0]??undefined;},stats:{sourceCells:count,regionalCells:regional,verifiedCells:verified,sectionCount:backing.size,backingBytes,denseSections:dense,runSections:runs,peakIntervals:peakRuns,conversionPeakAccountedTypedBytes:peakTyped,paletteEntries:palette.length-1,paletteNumericPayloadBytes:palette.slice(1).reduce((n,b)=>n+b.length*48,0),sidecar,cache:cache.stats},dispose(){cache.dispose();return cache.residentBytes();}};
}
