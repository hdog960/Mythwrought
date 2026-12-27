import {BIOMES} from './provider.mjs';
import {terrain8,cave8} from './morphology-eight.mjs';
const hash9=(s,x,z)=>{let v=s^Math.imul(x,0x6b43a1)^Math.imul(z,0x31e75b);v=Math.imul(v^(v>>>16),0x7feb352d);return(v^(v>>>15))>>>0;};
const plant9=(id,palette,boxes)=>Object.freeze({id:'aw:'+id,palette:Object.freeze(palette),boxes:Object.freeze(boxes.map(Object.freeze)),solid:false});
export const FLORA9=Object.freeze([
 Object.freeze([
 plant9('hush-thistle',['#565668','#a8a3ba'],[[.46,0,.46,.54,.78,.54],[.18,.46,.43,.82,.55,.57],[.28,.68,.28,.72,.93,.72]]),
 plant9('grave-fern',['#47665b','#92aa92'],[[.44,0,.44,.56,.64,.56],[.12,.26,.4,.48,.37,.6],[.52,.42,.4,.88,.54,.6]]),
 plant9('duskwax',['#72566c','#c6a1bc'],[[.3,0,.3,.7,.2,.7],[.36,.2,.36,.64,.75,.64],[.44,.75,.44,.56,.95,.56]]),
 plant9('shade-nettle',['#424b61','#827ca1'],[[.45,0,.45,.55,.85,.55],[.2,.2,.2,.48,.32,.62],[.52,.42,.38,.82,.57,.79]]),
 plant9('hollow-lotus',['#697f79','#d2b5d7'],[[.46,0,.46,.54,.36,.54],[.12,.3,.12,.88,.42,.88],[.25,.42,.25,.38,.65,.75],[.62,.42,.25,.75,.65,.75]]),
 plant9('tomb-lichen',['#757578','#d6c7b0'],[[.1,0,.15,.85,.11,.81],[.17,.11,.25,.32,.22,.54],[.56,.11,.44,.78,.25,.75]])
 ]),
 Object.freeze([
 plant9('prism-bell',['#73b6d7','#d9c6ff'],[[.45,0,.45,.55,.8,.55],[.22,.56,.22,.78,.82,.78],[.35,.82,.35,.65,.97,.65]]),
 plant9('rainbow-reed',['#9ad9b8','#e2b4e8'],[[.24,0,.3,.32,.74,.38],[.48,0,.47,.56,.92,.55],[.7,0,.6,.78,.63,.68]]),
 plant9('glass-rose',['#72c3cd','#f8a9c9'],[[.45,0,.45,.55,.63,.55],[.15,.57,.37,.85,.73,.63],[.37,.57,.15,.63,.73,.85],[.36,.73,.36,.64,.9,.64]]),
 plant9('facet-moss',['#8db7db','#dcf4ea'],[[.1,0,.1,.9,.15,.9],[.23,.15,.23,.51,.32,.51],[.55,.15,.55,.82,.26,.82]]),
 plant9('aurora-frond',['#55b1a5','#e3e69e'],[[.44,0,.44,.56,.81,.56],[.14,.25,.41,.47,.4,.59],[.52,.55,.41,.86,.7,.59]]),
 plant9('lumen-star',['#a4a9e9','#f8f3b6'],[[.44,0,.44,.56,.5,.56],[.12,.45,.43,.88,.6,.57],[.43,.45,.12,.57,.6,.88],[.36,.6,.36,.64,.83,.64]])
 ]),
 Object.freeze([
 plant9('sun-thistle',['#aa9852','#f7d173'],[[.44,0,.44,.56,.7,.56],[.2,.55,.2,.8,.8,.8],[.34,.8,.34,.66,.97,.66]]),
 plant9('dune-fan',['#8d9c62','#d5ce81'],[[.44,0,.44,.56,.4,.56],[.08,.35,.42,.92,.6,.58],[.2,.6,.42,.8,.82,.58]]),
 plant9('amber-aloe',['#729569','#e0a758'],[[.4,0,.4,.6,.8,.6],[.12,.1,.43,.43,.45,.57],[.57,.1,.43,.88,.5,.57]]),
 plant9('saffron-grass',['#c1a752','#f8db8a'],[[.25,0,.45,.32,.56,.52],[.48,0,.45,.55,.87,.52],[.7,0,.45,.77,.68,.52]]),
 plant9('dust-bloom',['#a58e75','#edb19c'],[[.44,0,.44,.56,.52,.56],[.22,.45,.22,.78,.66,.78],[.32,.66,.32,.68,.8,.68]]),
 plant9('golden-cup',['#839651','#ffce70'],[[.38,0,.38,.62,.26,.62],[.18,.26,.18,.82,.4,.82],[.18,.4,.18,.32,.68,.82],[.68,.4,.18,.82,.68,.82]])
 ])
]);
export function flora9(seed,x,y,z,p){if(y!==p.height+1)return null;const b=BIOMES.indexOf(p.biome)-3;if(b<0||b>2)return null;const h=hash9(seed,x,z);return h%7===0?FLORA9[b][(h>>>9)%6].id:null;}
export const MATERIAL9=Object.freeze([
 ['aw:wind-cut-brick','#b6c4a4','#718c75'],['aw:meadow-mosaic','#78ae6c','#d6daaa'],['aw:cloud-limestone','#d8e4dc','#a6bcb0'],
 ['aw:root-laminate','#8c654b','#c7a778'],['aw:elder-inlay','#a18b58','#d3c381'],['aw:bark-ash-brick','#65574a','#99866e'],
 ['aw:spore-ceramic','#b57ac3','#f0adcf'],['aw:mycelial-lattice','#5aaea1','#aee1c5'],['aw:gill-tile','#e4acb5','#8a5a92'],
 ['aw:veil-slate','#4e5367','#8a829e'],['aw:ash-mortar','#827e7d','#b5a99f'],['aw:night-inlay','#3c425c','#9c9acb'],
 ['aw:facet-brick','#83bcd8','#d9c3ec'],['aw:opal-mosaic','#b6dece','#dfb7d4'],['aw:lumen-glassstone','#afdde7','#e9f5d7'],
 ['aw:sun-cut-brick','#c68b50','#f2d18d'],['aw:dune-mosaic','#c2ae65','#f1dba0'],['aw:amber-mortar','#aa7450','#d9ab7e']
].map(Object.freeze));
export const HARVEST9=Object.freeze([['hush-thistle','hush-fiber'],['hollow-lotus','lotus-petal'],['glass-rose','glass-rose-petal'],['lumen-star','lumen-pollen'],['amber-aloe','aloe-gel'],['sun-thistle','sun-seed']].map(([a,b])=>Object.freeze({source:'aw:'+a,item:b,status:'owner-unresolved',method:'mature natural harvest'})));
const mod9=(x,n)=>((x%n)+n)%n;
export function mountedElevation9(p,x,z){return p.biomeWeights.reduce((sum,w,b)=>sum+w*terrain8(b,mod9(x,112)-56,mod9(z,112)-56),0);}
export function mountedCave9(seed,x,y,z,height,baseSurface){
 const i=Math.floor(x/64),j=Math.floor(z/64),cx=i*64+32,cz=j*64+32;
 let v=seed^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^0x52;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);const cy=-57+((v^(v>>>16))>>>0)%25;
 return y<height-10&&y>-207&&cave8(BIOMES.indexOf(baseSurface(cx,cz).biome),x-cx,y-cy,z-cz);
}
