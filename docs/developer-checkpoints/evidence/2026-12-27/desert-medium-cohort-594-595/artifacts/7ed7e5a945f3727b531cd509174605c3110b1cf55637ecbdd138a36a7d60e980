import {BIOMES} from './provider.mjs';
import {TREE_MATERIALS} from './verdant-trees.mjs';
import {MATERIAL9} from './content-nine.mjs';
import {MATERIAL10} from './content-ten.mjs';
import {MATERIAL11} from './architecture-eleven.mjs';
import {MATERIAL12} from './architecture-twelve.mjs';
import {MATERIAL13} from './architecture-thirteen.mjs';
import {MATERIAL14} from './architecture-fourteen.mjs';
import {MATERIAL15} from './architecture-fifteen.mjs';
import {MATERIAL16} from './architecture-sixteen.mjs';
const legacyRegional17=[['dreamwood','verdant-stone','verdant-island-turf'],['living-bark','rootstone','root-island-bark'],['cyan-mycelium','glowing-fungal-stone','fungal-island-cap'],['bog-clay','cursed-stone','dread-island-slate'],['radiant-moss','refracted-marble','prism-island-crystal'],['woven-grass','gold-sandstone','savannah-island-sandstone']];
const names17=[
 ['meadow-pebblework','dreamwood-parquet','petal-enamel'],
 ['heartwood-parquet','sap-enamel','root-pebblework','elder-burnished-brick','bough-cordstone','canopy-cobble','bark-patina','root-polished-slab','sap-flecked-tile'],
 ['gill-parquet','spore-enamel','cap-pebblework','fungal-burnished-brick','mycelium-cordstone','cap-cobble','gill-patina','spore-polished-slab','mold-flecked-tile'],
 ['fen-parquet','mist-enamel','veil-pebblework','haunt-burnished-brick','eclipse-cordstone','mire-cobble','shadow-patina','veil-polished-slab','ash-flecked-tile'],
 ['opal-parquet','lumen-enamel','prism-pebblework','facet-burnished-brick','aurora-cordstone','crystal-cobble','rainbow-patina','glint-polished-slab','opal-flecked-tile'],
 ['dune-parquet','sun-enamel','titan-pebblework','savannah-burnished-brick','amber-cordstone','bone-cobble','gold-patina','sun-polished-slab','sand-flecked-tile'],
 ['aether-cobble','aether-brick','aether-polished','aether-tessera','aether-engraved','aether-latticework','aether-glazed','aether-mortar','aether-pebblework','sky-polished','sky-tessera','sky-engraved','sky-glazed','sky-mortar','veil-forged-metal','luminal-polished','luminal-mosaic','ancient-rune-masonry','veil-metal','luminal-stone','aetherstone']
];
const palette17=[['#a6c387','#e3e0bb'],['#8e7352','#c6b386'],['#ac88be','#bce1ce'],['#626577','#a8a5b7'],['#a4c9dc','#e6cbea'],['#c5a16a','#e9d1a0'],['#798b9c','#c0d0d7']];
export const NEW_MATERIAL17=Object.freeze(names17.flatMap((ids,b)=>ids.map((id,k)=>Object.freeze(['aw:'+id,...palette17[b].map((hex,j)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,parseInt(hex.slice(i,i+2),16)+(k%5-2)*5+(j?0:k%3*3))).toString(16).padStart(2,'0')).join(''))]))));
export function allocation17(){const batches=[MATERIAL9,MATERIAL10,MATERIAL11,MATERIAL12,MATERIAL13,MATERIAL14,MATERIAL15,MATERIAL16];let offset=0;const regions=BIOMES.map((b,i)=>{const ids=[...legacyRegional17[i].map(v=>'aw:'+v),...batches.flatMap(v=>v.slice(i*3,i*3+3).map(v=>v[0])),...(i===0?TREE_MATERIALS.map(v=>v[0]):[]),...NEW_MATERIAL17.slice(offset,offset+names17[i].length).map(v=>v[0])];offset+=names17[i].length;return Object.freeze({biome:b,ids:Object.freeze(ids)});});return Object.freeze([...regions,Object.freeze({biome:'shared',ids:Object.freeze(['aw:subsoil','aw:deep-aetherstone','aw:sky-rock',...NEW_MATERIAL17.slice(offset).map(v=>v[0])])})]);}
