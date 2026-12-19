// Original Verdant flora, symbolic materials and acquisition proposals.
const fv=(...v)=>Object.freeze(v);
const fp=(name,palette,boxes,harvest=null)=>Object.freeze({id:'aw:'+name,palette:fv(...palette),boxes:fv(...boxes.map(v=>fv(...v))),solid:false,harvest});
export const EXTRA_VERDANT=Object.freeze([
 fp('ribbon-fern',['#4da87b','#93e3aa'],[[.47,0,.47,.53,.54,.53],[.12,.25,.42,.49,.36,.58],[.51,.38,.42,.88,.49,.58],[.43,.13,.15,.57,.25,.49],[.43,.48,.51,.57,.59,.85]]),
 fp('sun-grass',['#88be54','#ffdb62'],[[.25,0,.42,.34,.65,.51],[.46,0,.46,.54,.85,.54],[.67,0,.49,.76,.55,.58],[.41,.72,.4,.59,.91,.6]],'sun-grass-grain'),
 fp('wind-reed',['#479a8a','#a4e5c8'],[[.3,0,.32,.37,.83,.39],[.6,0,.6,.67,.94,.67],[.26,.72,.28,.41,.85,.43],[.56,.83,.56,.71,.96,.71]]),
 fp('cushion-moss',['#66a94b','#b2d66b'],[[.09,0,.12,.89,.14,.88],[.19,.14,.19,.61,.26,.61],[.54,.14,.51,.81,.23,.79]]),
 fp('dawn-orchid',['#509a70','#f9c0f6','#fce2a4'],[[.46,0,.46,.54,.78,.54],[.25,.55,.38,.48,.72,.62],[.52,.55,.38,.75,.72,.62],[.38,.72,.38,.62,.88,.62],[.44,.48,.44,.56,.6,.56]]),
 fp('velvet-shrub',['#456b72','#b09bcc','#efb2c9'],[[.43,0,.43,.57,.47,.57],[.16,.28,.2,.49,.63,.55],[.49,.35,.42,.83,.77,.78],[.26,.58,.35,.64,.83,.71]])
]);
export const ACQUISITION_PROPOSALS=Object.freeze([
 Object.freeze({source:'aw:sun-grass',item:'sun-grass-grain',method:'mature natural harvest',renewal:'seed propagation',status:'owner-item-and-transaction-unresolved'}),
 Object.freeze({source:'aw:cloud-clover',item:'clover-seed',method:'mature natural harvest',renewal:'seed propagation',status:'owner-item-and-transaction-unresolved'}),
 Object.freeze({source:'aw:rosebell',item:'rosebell-petal',method:'mature natural harvest',renewal:'regrowth',status:'owner-item-and-transaction-unresolved'}),
 Object.freeze({source:'aw:verdant-stone',item:'verdant-stone',method:'eligible natural mining',renewal:'finite',status:'owner-item-and-transaction-unresolved'})
]);
export function extraFlora(seed,x,y,z,p){
 if(p.biome!=='verdant-highlands'||y!==p.height+1)return null;
 let n=Math.imul(seed^Math.imul(x,0x67d31d)^Math.imul(z,0x2ac11d),0x85ebca6b);n=(n^(n>>>16))>>>0;
 return n%13===0?EXTRA_VERDANT[(n>>>8)%6].id:null;
}
