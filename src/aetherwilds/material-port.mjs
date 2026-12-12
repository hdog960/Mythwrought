import {NEW_MATERIAL17} from './materials-seventeen.mjs';
import {MATERIAL16} from './architecture-sixteen.mjs';
import {MATERIAL15} from './architecture-fifteen.mjs';
import {MATERIAL14} from './architecture-fourteen.mjs';
import {MATERIAL13} from './architecture-thirteen.mjs';
import {MATERIAL12} from './architecture-twelve.mjs';
import {MATERIAL11} from './architecture-eleven.mjs';
import {FLORA10,MATERIAL10} from './content-ten.mjs';
import {FLORA9,MATERIAL9} from './content-nine.mjs';
import {FUNGAL_MORE,DREAD_FLORA} from './content-eight.mjs';
import {ELDER_MORE,FUNGAL_FLORA} from './content-seven.mjs';
import {ELDER_FLORA} from './regional-content.mjs';
import {TREE_MATERIALS} from './verdant-trees.mjs';
import {EXTRA_VERDANT} from './verdant-flora.mjs';
// Dimension-native candidate geometry and art; IDs are symbolic, not global registrations.
const box=(...v)=>Object.freeze(v);
const freeze=Object.freeze;
const plant=(id,palette,boxes)=>freeze({id,palette:freeze(palette),boxes:freeze(boxes),solid:false,harvest:'unresolved-owner-item'});
export const VERDANT_PLANTS=freeze([
 plant('aw:starblossom',['#68b650','#f7d8ff','#ffdf67'],[box(.46,0,.46,.54,.63,.54),box(.24,.57,.44,.76,.70,.56),box(.44,.57,.24,.56,.70,.76),box(.42,.67,.42,.58,.78,.58)]),
 plant('aw:cloud-clover',['#479b68','#a8e4b0','#f4fff1'],[box(.47,0,.47,.53,.27,.53),box(.27,.22,.39,.48,.31,.61),box(.52,.22,.39,.73,.31,.61),box(.39,.22,.25,.61,.31,.48),box(.39,.22,.52,.61,.31,.75)]),
 plant('aw:rosebell',['#3a9a61','#f66c9b','#b74b92'],[box(.45,0,.45,.55,.76,.55),box(.3,.2,.47,.49,.31,.57),box(.5,.37,.43,.72,.49,.53),box(.24,.62,.36,.46,.75,.58),box(.55,.72,.41,.77,.86,.63),box(.3,.52,.41,.4,.62,.53),box(.61,.62,.71,.68,.72,.78)])
]);
const materials=[...TREE_MATERIALS,...MATERIAL9,...MATERIAL10,...MATERIAL11,...MATERIAL12,...MATERIAL13,...MATERIAL14,...MATERIAL15,...MATERIAL16,...NEW_MATERIAL17,
 ['aw:dreamwood','#b6d87e','#779f59'],['aw:verdant-stone','#e3dcca','#9caa94'],['aw:subsoil','#8d7157','#b69b73'],['aw:deep-aetherstone','#354659','#617c88'],
 ['aw:living-bark','#795239','#af895a'],['aw:rootstone','#837b66','#b9ac83'],['aw:cyan-mycelium','#35c9b7','#d97de5'],['aw:glowing-fungal-stone','#b379d8','#f2a6b9'],
 ['aw:bog-clay','#4b5353','#6a6759'],['aw:cursed-stone','#3b3549','#746782'],['aw:radiant-moss','#96dba7','#63bcc5'],['aw:refracted-marble','#a4d9e6','#e4b9ee'],
 ['aw:woven-grass','#d5ae50','#e3c778'],['aw:gold-sandstone','#c99250','#edcc8d'],['aw:verdant-island-turf','#80b859','#c4e1a2'],['aw:root-island-bark','#9c683e','#d6a16a'],
 ['aw:prism-island-crystal','#8acbdc','#e8d1ff'],['aw:sky-rock','#8c9cb0','#b8c6d7'],
 ['aw:fungal-island-cap','#e85eb7','#8fe9ca'],['aw:dread-island-slate','#41424e','#786080'],['aw:savannah-island-sandstone','#cc9950','#f3d389']
];
export const CANDIDATE_MATERIALS=freeze(materials.map(([id,a,b])=>freeze({id,palette:freeze([a,b]),boxes:freeze([box(0,0,0,1,1,1)]),solid:true})));
export const SYMBOLS=freeze(['aw:air',...CANDIDATE_MATERIALS.map(v=>v.id),...VERDANT_PLANTS.map(v=>v.id),...EXTRA_VERDANT.map(v=>v.id),...ELDER_FLORA.map(v=>v.id),...ELDER_MORE.map(v=>v.id),...FUNGAL_FLORA.map(v=>v.id),...FUNGAL_MORE.map(v=>v.id),...DREAD_FLORA.map(v=>v.id),...FLORA9.flat().map(v=>v.id),...FLORA10.flat().map(v=>v.id)]);
export function createNumericReader(world,mapping,{approved=false}={}){
 if(approved!==true||!mapping||typeof mapping!=='object')throw Error('owner mapping required');
 const codes=new Map(),seen=new Set();
 for(const key of SYMBOLS){
  if(!Object.hasOwn(mapping,key))throw Error('missing mapping '+key);
  const n=mapping[key];if(!Number.isInteger(n)||n<0||n>65534||(key==='aw:air')!==(n===0)||seen.has(n))throw Error('invalid or colliding ID');
  codes.set(key,n);seen.add(n);
 }
 if(Object.keys(mapping).length!==SYMBOLS.length)throw Error('unexpected mapping');
 function get(x,y,z){const k=world.cell(x,y,z);if(!codes.has(k))throw Error('unknown natural material');return codes.get(k);}
 function readBox(x,y,z,w,h,d){
  if(![x,y,z,w,h,d].every(Number.isSafeInteger)||w<1||h<1||d<1||w>16||h>16||d>16||y<-210||y+h-1>256)throw RangeError('bounded read');
  const out=new Uint16Array(w*h*d);let n=0;
  for(let dy=0;dy<h;dy++)for(let dz=0;dz<d;dz++)for(let dx=0;dx<w;dx++)out[n++]=get(x+dx,y+dy,z+dz);
  return out;
 }
 return freeze({metadata:world.metadata,get,readBox});
}
