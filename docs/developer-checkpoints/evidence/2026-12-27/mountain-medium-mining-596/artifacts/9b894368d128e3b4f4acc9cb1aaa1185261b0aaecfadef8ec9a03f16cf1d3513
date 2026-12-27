import {BIOMES} from './provider.mjs';
const plant10=(id,palette,boxes)=>Object.freeze({id:'aw:'+id,palette:Object.freeze(palette),boxes:Object.freeze(boxes.map(Object.freeze)),solid:false});
export const FLORA10=Object.freeze([
 Object.freeze([
 plant10('opal-lily',['#a5d5d9','#f3b8e6'],[[.45,0,.45,.55,.55,.55],[.15,.49,.15,.85,.62,.85],[.32,.62,.32,.68,.82,.68]]),
 plant10('crystal-heather',['#a3a3e0','#f2e6f9'],[[.2,0,.2,.8,.18,.8],[.22,.18,.23,.35,.65,.36],[.48,.18,.48,.62,.9,.62],[.65,.18,.65,.78,.54,.78]]),
 plant10('spectral-clover',['#82c8aa','#d2b5ed'],[[.45,0,.45,.55,.38,.55],[.18,.32,.34,.48,.46,.66],[.52,.32,.34,.82,.46,.66],[.34,.32,.18,.66,.46,.48]]),
 plant10('sunbeam-vine',['#7eb5a4','#ffec9a'],[[.12,0,.43,.87,.14,.57],[.7,.14,.42,.84,.72,.58],[.36,.14,.37,.51,.44,.63]]),
 plant10('facet-orchid',['#74c3ce','#e8a4cc'],[[.45,0,.45,.55,.69,.55],[.18,.6,.36,.48,.82,.64],[.52,.6,.36,.82,.82,.64],[.38,.79,.38,.62,.94,.62]]),
 plant10('pearl-moss',['#9fbad1','#f4e8d8'],[[.1,0,.1,.9,.12,.9],[.16,.12,.22,.38,.3,.44],[.52,.12,.47,.78,.35,.73]])
 ]),
 Object.freeze([
 plant10('sunspine',['#839759','#eac66a'],[[.38,0,.38,.62,.9,.62],[.15,.28,.43,.38,.42,.57],[.62,.58,.43,.85,.72,.57]]),
 plant10('copper-sage',['#a39b73','#d49b78'],[[.44,0,.44,.56,.8,.56],[.17,.31,.38,.47,.46,.62],[.53,.52,.38,.83,.67,.62]]),
 plant10('sandsilk',['#bba877','#eee0b1'],[[.25,0,.25,.33,.74,.33],[.48,0,.48,.56,.9,.56],[.7,0,.7,.78,.6,.78],[.42,.8,.42,.62,.98,.62]]),
 plant10('dawn-cactus',['#7ca567','#f3aa83'],[[.4,0,.4,.6,.9,.6],[.14,.35,.43,.4,.49,.57],[.14,.49,.43,.28,.72,.57],[.62,.63,.43,.81,.78,.57]]),
 plant10('amber-pod',['#8c9e58','#e0a14b'],[[.45,0,.45,.55,.5,.55],[.27,.45,.27,.73,.8,.73],[.38,.8,.38,.62,.94,.62]]),
 plant10('sunburst-bloom',['#9da65c','#ffd876'],[[.44,0,.44,.56,.57,.56],[.08,.51,.42,.92,.67,.58],[.42,.51,.08,.58,.67,.92],[.33,.67,.33,.67,.85,.67]])
 ])
]);
export function flora10(seed,x,y,z,p){const b=BIOMES.indexOf(p.biome)-4;if(b<0||b>1||y!==p.height+1)return null;let h=Math.imul(seed^Math.imul(x,0x61c88647)^Math.imul(z,0x3c6ef35f),0x85ebca6b);h=(h^(h>>>16))>>>0;return h%7===0?FLORA10[b][(h>>>8)%6].id:null;}
export const MATERIAL10=Object.freeze([
 ['aw:wind-plank','#b8cc95','#779b66'],['aw:meadow-paver','#b9c6a4','#e8e3c5'],['aw:cloud-glaze','#dce6de','#a7c7d0'],
 ['aw:worldwood-heart','#78533e','#b28a58'],['aw:worldwood-leaf','#70a45b','#b8d88a'],['aw:canopy-deck','#aa8458','#e0c295'],
 ['aw:spore-plaster','#d5a2ce','#8e72a4'],['aw:cap-wood','#9d657e','#e7afad'],['aw:fungal-glaze','#75b8b4','#cce9cc'],
 ['aw:mire-basalt','#444a57','#77798d'],['aw:veil-wood','#6c6572','#a69baa'],['aw:ghost-paver','#8c9295','#c0c5c6'],
 ['aw:prism-tile','#9ac9de','#e5bce1'],['aw:crystal-wood','#a2b4cf','#dbeadf'],['aw:rainbow-inlay','#ad9bd2','#e8d993'],
 ['aw:sun-paver','#d3ab62','#f2d3a0'],['aw:dune-wood','#9b7448','#d3b180'],['aw:golden-glaze','#c3a66a','#f3df96']
].map(Object.freeze));
export const RESOURCE_FAMILIES10=Object.freeze([
 ['verdant-timber','verdant-highlands','aw:dreamwood-trunk','mining'],['verdant-stone','verdant-highlands','aw:verdant-stone','mining'],
 ['elder-bark','elderwood','aw:living-bark','mining'],['elder-nectar','elderwood','aw:rootbell','harvest'],
 ['fungal-stone','fungal-expanse','aw:glowing-fungal-stone','mining'],['fungal-spore','fungal-expanse','aw:pearl-spore','harvest'],
 ['mire-mineral','dreadmire','aw:cursed-stone','mining'],['mire-fiber','dreadmire','aw:veil-moss','harvest'],
 ['prism-mineral','prismatic-valley','aw:refracted-marble','mining'],['prism-petal','prismatic-valley','aw:opal-lily','harvest'],
 ['sun-stone','golden-savannah','aw:gold-sandstone','mining'],['savannah-seed','golden-savannah','aw:amber-pod','harvest']
].map(([id,biome,material,method])=>Object.freeze({id,biome,material,method,status:'owner-unresolved'})));
export function resourceEligibility10(id,o){const d=RESOURCE_FAMILIES10.find(v=>v.id===id);if(!d||!o||o.dimension!=='aetherwilds_v1'||o.biome!==d.biome||o.material!==d.material||o.method!==d.method||o.resident!==true||o.natural!==true||o.edited!==false||!Number.isSafeInteger(o.revision)||o.revision<0||d.method==='harvest'&&o.mature!==true)return null;return Object.freeze({kind:'request-owner-acquisition',family:d.id,expectedRevision:o.revision});}
export const HARVEST10=Object.freeze([['opal-lily','opal-lily-petal'],['facet-orchid','facet-orchid-pollen'],['amber-pod','amber-pod-seed']].map(([source,item])=>Object.freeze({source:'aw:'+source,item,method:'mature natural harvest',status:'owner-unresolved'})));
