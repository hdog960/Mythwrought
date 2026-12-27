import {BIOMES} from './provider.mjs';
const acHash=(s,i,j,k)=>{let v=s^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^k;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
const acMod=(x,n)=>((x%n)+n)%n;
export const NEW_FORMS=Object.freeze(['wind-carved-saddles','root-crown-knolls','spore-dune-corridors','hollow-mire-ribs','rainbow-scallops','sunward-terraced-buttes']);
export function additionalForm(b,x,z){
 const u=acMod(x,192)-96,v=acMod(z,192)-96,r=Math.hypot(u,v);
 if(r>=80)return 0;const fade=(1-r/80)**2;
 switch(b){
 case 0:return fade*12*(u*u-v*v)/1600;
 case 1:return fade*18*(.5+.5*Math.cos(r/6));
 case 2:return fade*12*Math.sin(u/8+Math.sin(v/11));
 case 3:return -fade*15*(.5+.5*Math.cos(u/6+v/13));
 case 4:return fade*14*Math.cos(r/7)*Math.cos(v/10);
 case 5:return fade*17*Math.min(1,Math.floor(Math.max(0,50-Math.max(Math.abs(u),Math.abs(v)))/10)/4);
 default:return 0;
 }
}
export function extraElevation(p,x,z){return p.biomeWeights.reduce((s,w,b)=>s+w*additionalForm(b,x,z),0);}
export function thirdAerial(b,u,v,y,top,mat){
 const r=Math.hypot(u,v);let inside=false,roof=top,bottom=top-18;
 switch(b){
 case 0:inside=(u/35)**2+(v/20)**2<1;roof=top+Math.floor(5*Math.cos(u/11));if(Math.abs(v)<4&&Math.abs(u)<18&&y<roof-4&&y>bottom+2)return null;break;
 case 1:inside=(Math.abs(v)<8+5*Math.cos(u/8)&&Math.abs(u)<38)||(Math.abs(u)<10&&Math.abs(v)<27);roof=top+Math.floor(Math.abs(u)/11);bottom=top-25;break;
 case 2:inside=r<30;roof=top+Math.floor(8*(1-r/30));bottom=top-8-Math.floor(10*(1-r/30));if(r<10&&y<roof-3&&y>bottom+2)return null;break;
 case 3:inside=Math.abs(u)<30&&Math.abs(v)<27&&!(Math.abs(u)<12&&Math.abs(v)<10);roof=top+Math.floor(3*Math.sin(v/7));bottom=top-26;break;
 case 4:inside=Math.max(Math.abs(u),Math.abs(v))<27&&Math.abs(u)+Math.abs(v)<42;roof=top+Math.floor(7*(1-Math.max(Math.abs(u),Math.abs(v))/27));bottom=top-12-Math.floor(16*(1-r/40));break;
 case 5:inside=((u+19)/18)**2+(v/23)**2<1||((u-19)/18)**2+(v/23)**2<1||Math.abs(u)<22&&Math.abs(v)<5;roof=top-2*Math.floor(Math.abs(v)/8);bottom=top-16;break;
 }
 return !inside||y<bottom||y>roof?null:y===roof?mat:'aw:sky-rock';
}
// Sparse deep chamber prototypes; shaft access does not imply walkable connectivity.
export function deepAnomaly(seed,x,y,z){
 if(y<-192||y>-80)return false;
 const i=Math.floor(x/128),j=Math.floor(z/128),u=acMod(x,128)-64,v=acMod(z,128)-64;
 const h=acHash(seed,i,j,0xa991);if(h%13!==0)return false;
 const t=y-(-144-h%24),b=(h>>>12)%3;
 if(u*u+v*v<9&&y>=-165)return true;
 if(b===0)return (u/24)**2+(v/16)**2+(t/13)**2<1;
 if(b===1)return Math.abs(u)/22+Math.abs(v)/22+Math.abs(t)/16<1;
 return Math.abs(u)<23&&Math.abs(v)<8&&Math.abs(t)<10||Math.abs(v)<23&&Math.abs(u)<8&&Math.abs(t)<10;
}
const ef=(id,pal,boxes)=>Object.freeze({id:'aw:'+id,palette:Object.freeze(pal),boxes:Object.freeze(boxes.map(Object.freeze)),solid:false,harvest:'owner-unresolved'});
export const ELDER_FLORA=Object.freeze([
 ef('root-cup',['#8b714e','#d2ac65'],[[.28,0,.28,.72,.18,.72],[.18,.18,.18,.32,.47,.82],[.68,.18,.18,.82,.47,.82],[.32,.18,.18,.68,.47,.32],[.32,.18,.68,.68,.47,.82]]),
 ef('amber-frond',['#b6a75a','#e6c65f'],[[.46,0,.46,.54,.81,.54],[.12,.27,.43,.48,.38,.57],[.52,.42,.43,.88,.55,.57],[.42,.61,.16,.58,.73,.49]]),
 ef('bark-orchid',['#78594c','#edb7d5'],[[.43,0,.43,.57,.6,.57],[.22,.5,.35,.48,.7,.65],[.52,.5,.35,.78,.7,.65],[.36,.66,.36,.64,.88,.64]]),
 ef('moss-spire',['#47795b','#a1cf78'],[[.23,0,.23,.77,.23,.77],[.32,.23,.32,.68,.54,.68],[.4,.54,.4,.6,.88,.6]]),
 ef('silver-lichen',['#a5b9a8','#e4dfca'],[[.08,0,.1,.62,.09,.55],[.42,0,.48,.91,.11,.86],[.11,.09,.17,.41,.17,.47]]),
 ef('hanging-seedling',['#62884f','#e8b778'],[[.42,0,.42,.58,.73,.58],[.26,.62,.26,.74,.82,.74],[.2,.44,.34,.34,.67,.49],[.66,.39,.51,.8,.65,.66]])
]);
export function elderFlora(seed,x,y,z,p){
 if(p.biome!==BIOMES[1]||y!==p.height+1)return null;
 const h=acHash(seed,x,z,0x7219);return h%11===0?ELDER_FLORA[(h>>>8)%6].id:null;
}
