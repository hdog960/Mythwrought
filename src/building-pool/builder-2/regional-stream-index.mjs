// Isolated packed section palette for proposed regional composites. No registration.
import {wallMaterialSidecar,resolveRegionalWall} from '../builder-a/session49-wall-material-sidecar.mjs';
import {regionalMortarCandidate,REGIONAL_WALLS} from './regional-mortar.mjs';
const sectionKey=(x,y,z)=>[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(',');
const offset=(x,y,z)=>(x&15)+16*(z&15)+256*(y&15);
export function buildStreamedRegionalIndex(bp,plan,crate){
 const ref=REGIONAL_WALLS[bp.id];if(!ref)throw Error('ownership fence');
 const sections=new Map(),palette=[null],codes=new Map();let count=0,regional=0;
 for(const s of wallMaterialSidecar(bp,plan)){const isRegional=s.sourceRef===ref;
 const key=isRegional?ref+'|'+s.sourceYaw:s.alternateRef+'|'+s.alternateYaw;
 let code=codes.get(key);if(!code){let boxes;if(isRegional){const a=regionalMortarCandidate(bp.id,ref,s.sourceYaw);boxes=[...a.originalBoxes,...a.mortarBoxes];}
 else if(s.alternateRef==='pack4:057'){if(crate.id!==bp.id||crate.at.join(',')!==s.at.join(',')||crate.rotation!==s.alternateYaw)throw Error('crate mismatch');boxes=crate.collisionBoxes;}
 else boxes=resolveRegionalWall(s.alternateRef,s.alternateYaw)?.boxes;
 if(!boxes||palette.length>255)throw Error('palette overflow or unresolved geometry');code=palette.length;palette.push(boxes);codes.set(key,code);}
 const [x,y,z]=s.at,k=sectionKey(x,y,z);let a=sections.get(k);if(!a){a=new Uint8Array(4096);sections.set(k,a);}const off=offset(x,y,z);if(a[off])throw Error('duplicate cell');a[off]=code;count++;if(isRegional)regional++;
 }
 const backing=new Map();let verifiedCells=0,backingBytes=0,conversionPeak=sections.size*4096,rawBytes=sections.size*4096,dense=0,runs=0;
 for(const [k,a] of sections){const p=encodeRegionalSection(a),b=decodeRegionalSection(p);for(let i=0;i<4096;i++){if(a[i]!==b[i])throw Error('decode mismatch');if(a[i])verifiedCells++;}backing.set(k,p);backingBytes+=p.data.byteLength;conversionPeak=Math.max(conversionPeak,sections.size*4096+backingBytes+4096);sections.delete(k);if(p.kind==='dense')dense++;else runs++;}
 if(verifiedCells!==count)throw Error('readback count');
 const cache=createRegionalDecodeCache(backing,8);
 return {get(x,y,z){return palette[cache.get(sectionKey(x,y,z))?.[offset(x,y,z)]??0]??undefined;},stats:{sourceCells:count,regionalCells:regional,verifiedCells,rawBytes,backingBytes,conversionPeakTypedBytes:conversionPeak,denseSections:dense,runSections:runs,paletteEntries:palette.length-1,paletteNumericPayloadBytes:palette.slice(1).reduce((n,b)=>n+b.length*48,0),cache:cache.stats},dispose(){cache.dispose();return cache.residentBytes();}};
}
// Immutable compressed section backing, bounded decoded LRU.
export function encodeRegionalSection(a){
 if(!(a instanceof Uint8Array)||a.length!==4096)throw Error('invalid section');
 const runs=[];for(let i=0;i<a.length;){const c=a[i];let j=i+1;while(j<a.length&&a[j]===c)j++;if(c)runs.push(i,j-i,c);i=j;}
 return runs.length*2>=4096?{kind:'dense',data:a.slice()}:{kind:'runs',data:Uint16Array.from(runs)};
}
export function decodeRegionalSection(p){
 if(p.kind==='dense')return p.data.slice();
 if(p.kind!=='runs'||p.data.length%3)throw Error('invalid run payload');
 const out=new Uint8Array(4096);let last=0;for(let i=0;i<p.data.length;i+=3){const s=p.data[i],n=p.data[i+1],v=p.data[i+2];if(!n||!v||v>255||s<last||s+n>4096)throw Error('bad run');out.fill(v,s,s+n);last=s+n;}return out;
}
export function createRegionalDecodeCache(backing,limit=8){
 if(!Number.isInteger(limit)||limit<1||limit>16)throw Error('cache limit');
 const resident=new Map(),stats={limit,requests:0,hits:0,misses:0,absent:0,evictions:0,peakDecodedBytes:0};
 return {stats,get(k){stats.requests++;let a=resident.get(k);if(a){stats.hits++;resident.delete(k);resident.set(k,a);return a;}const p=backing.get(k);if(!p){stats.absent++;return undefined;}stats.misses++;if(resident.size===limit){resident.delete(resident.keys().next().value);stats.evictions++;}a=decodeRegionalSection(p);resident.set(k,a);stats.peakDecodedBytes=Math.max(stats.peakDecodedBytes,resident.size*4096);return a;},dispose(){resident.clear();},residentBytes(){return resident.size*4096;}};
}
