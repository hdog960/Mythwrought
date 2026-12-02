// Isolated packed section palette for proposed regional composites. No registration.
import {wallMaterialSidecar,resolveRegionalWall} from '../builder-a/session49-wall-material-sidecar.mjs';
import {regionalMortarCandidate,REGIONAL_WALLS} from './regional-mortar.mjs';
const sectionKey=(x,y,z)=>[Math.floor(x/16),Math.floor(y/16),Math.floor(z/16)].join(',');
const offset=(x,y,z)=>(x&15)+16*(z&15)+256*(y&15);
export function buildRegionalSectionIndex(bp,plan,crate){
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
 let readback=0;for(const a of sections.values())for(const v of a)if(v){if(!palette[v])throw Error('invalid palette code');readback++;}
 if(readback!==count)throw Error('index count mismatch');
 const get=(x,y,z)=>palette[sections.get(sectionKey(x,y,z))?.[offset(x,y,z)]??0]??undefined;
 let exactCoordinates=0;for(const s of wallMaterialSidecar(bp,plan)){const k=s.sourceRef===ref?ref+'|'+s.sourceYaw:s.alternateRef+'|'+s.alternateYaw;if(get(...s.at)!==palette[codes.get(k)])throw Error('exact coordinate/palette mismatch');exactCoordinates++;}
 return {get,stats:{sourceCells:count,regionalCells:regional,exactCoordinates,sectionCount:sections.size,sectionBytes:sections.size*4096,paletteEntries:palette.length-1,paletteBoxes:palette.slice(1).reduce((n,b)=>n+b.length,0),paletteNumericPayloadBytes:palette.slice(1).reduce((n,b)=>n+b.length*48,0),bytesPerSection:4096,livePlaced:false}};
}
