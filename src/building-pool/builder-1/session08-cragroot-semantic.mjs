// S08 metadata-only semantic successor for exact Cragroot source. No geometry or runtime mutation.
import {getBuilder1Session07Services} from './session07-services.mjs';
export function getCragrootSemanticSuccessor(){
 const b=getBuilder1Session07Services().find(x=>x.id==='r1:greenhouse:mountain:large:003');
 if(!b||b.placements.length!==11532)throw Error('wrong Cragroot source');
 const matches=b.placements.filter(x=>x.at.join(',')==='12,1,27'&&x.asset==='pack4:057'&&x.label==='seed-cabinet');
 if(matches.length!==1)throw Error('exact semantic source mismatch');
 return {...b,placements:b.placements.map(p=>p===matches[0]?{...p,label:'seed-storage-crate'}:p)};
}
