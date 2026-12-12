import {BIOMES} from './provider.mjs';
const s7hash=(s,i,j,k)=>{let v=s^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^k;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
export function fourthAerial(b,u,v,y,top,mat){
 let inside=false,roof=top,bottom=top-20;const r=Math.hypot(u,v);
 switch(b){
 case 0:inside=Math.abs(u)<34&&Math.abs(v)<24&&Math.abs(u-v)<36;roof=top-2*Math.floor(Math.abs(v)/8);break;
 case 1:inside=(u/30)**2+(v/30)**2<1&&!(Math.abs(u)<6&&Math.abs(v)>12);roof=top+Math.floor(4*Math.cos(r/8));bottom=top-27;break;
 case 2:inside=Math.abs(u)<31&&Math.abs(v)<26&&((Math.abs(u)>10&&Math.abs(v)>9)||Math.abs(u)<7||Math.abs(v)<7);roof=top+Math.floor(3*Math.cos(u/7));bottom=top-13;break;
 case 3:inside=Math.abs(u)<30&&Math.abs(v)<20&&Math.abs(u+v)<35;roof=top+Math.floor(Math.abs(u+v)/12);if(Math.abs(v)<5&&Math.abs(u)<18&&y<roof-3&&y>bottom+3)return null;break;
 case 4:inside=r<34&&!(Math.abs(u)<9&&Math.abs(v)<9);roof=top+Math.floor(3*Math.cos(u/6)*Math.cos(v/6));bottom=top-24;break;
 case 5:inside=Math.abs(u)<34&&Math.abs(v)<25&&!(u>5&&Math.abs(v)<13);roof=top-3*Math.floor(Math.abs(u)/12);bottom=top-18;break;
 }
 return !inside||y<bottom||y>roof?null:y===roof?mat:'aw:sky-rock';
}
const s7plant=(id,palette,boxes)=>Object.freeze({id:'aw:'+id,palette:Object.freeze(palette),boxes:Object.freeze(boxes.map(Object.freeze)),solid:false,harvest:'owner-unresolved'});
export const ELDER_MORE=Object.freeze([
 s7plant('rootbell',['#704f39','#e3b367'],[[.43,0,.43,.57,.7,.57],[.25,.52,.25,.75,.8,.75],[.35,.8,.35,.65,.95,.65]]),
 s7plant('woven-vine',['#557845','#a8bb6b'],[[.1,0,.45,.9,.16,.55],[.72,.12,.44,.84,.63,.56],[.15,.1,.4,.28,.42,.6]]),
 s7plant('moon-burr',['#96a998','#e0ecd0'],[[.45,0,.45,.55,.48,.55],[.23,.36,.23,.77,.72,.77],[.37,.72,.37,.63,.92,.63]]),
 s7plant('saffron-bracket',['#a16d45','#f3a94e'],[[.12,0,.22,.35,.8,.78],[.3,.24,.14,.88,.37,.86],[.3,.55,.27,.7,.72,.73]]),
 s7plant('root-coral',['#665a53','#c4a3ae'],[[.2,0,.2,.8,.18,.8],[.2,.18,.25,.36,.65,.41],[.46,.18,.46,.61,.86,.61],[.65,.18,.65,.81,.52,.81]]),
 s7plant('canopy-candle',['#547c4c','#f4e5a4'],[[.4,0,.4,.6,.68,.6],[.25,.19,.25,.75,.35,.75],[.32,.65,.32,.68,.94,.68]])
]);
export const FUNGAL_FLORA=Object.freeze([
 s7plant('azure-button',['#36acae','#9ae9e2'],[[.4,0,.4,.6,.42,.6],[.18,.42,.18,.82,.62,.82]]),
 s7plant('violet-trumpet',['#7946a4','#d989e8'],[[.43,0,.43,.57,.54,.57],[.26,.54,.26,.74,.8,.74],[.18,.8,.18,.82,.92,.82]]),
 s7plant('spore-fan',['#ea9c79','#f6dcb1'],[[.43,0,.43,.57,.48,.57],[.08,.43,.39,.92,.75,.61],[.2,.75,.44,.8,.88,.56]]),
 s7plant('glow-puff',['#518c83','#c9ff8a'],[[.36,0,.36,.64,.27,.64],[.2,.27,.2,.8,.77,.8],[.36,.77,.36,.64,.93,.64]]),
 s7plant('lace-mycelium',['#cb7ccd','#f2c1f0'],[[.1,0,.4,.9,.1,.6],[.4,0,.1,.6,.1,.9],[.16,.1,.16,.36,.2,.36],[.64,.1,.64,.84,.2,.84]]),
 s7plant('ink-cup',['#453b70','#b2a3e7'],[[.3,0,.3,.7,.2,.7],[.18,.2,.18,.82,.38,.82],[.18,.38,.18,.31,.7,.82],[.69,.38,.18,.82,.7,.82]])
]);
export function moreFlora(seed,x,y,z,p){
 if(y!==p.height+1)return null;
 const rows=p.biome===BIOMES[1]?ELDER_MORE:p.biome===BIOMES[2]?FUNGAL_FLORA:null;
 if(!rows)return null;const h=s7hash(seed,x,z,0x7921);return h%9===0?rows[(h>>>8)%6].id:null;
}
// Route to deep chamber: three orthogonal legs with single-cell stair descent.
export function anomalyRoute(seed,i,j){
 const h=s7hash(seed,i,j,0xa991);if(h%13!==0)return null;
 const x=i*128,z=j*128,start=-57+s7hash(seed,i*2,j*2,0x52)%25-8,end=-144-h%24-1;
 const path=[];
 for(let u=32;u<=112;u++)path.push([x+u,z+32]);
 for(let v=33;v<=64;v++)path.push([x+112,z+v]);
 for(let u=111;u>=64;u--)path.push([x+u,z+64]);
 return Object.freeze(path.map(([x,z],k)=>Object.freeze({x,z,y:Math.floor(start+(end-start)*k/(path.length-1))})));
}
export function anomalyStair(route,x,z){return route?.find(v=>v.x===x&&v.z===z)??null;}
export const ACQUISITION7=Object.freeze([['aw:rootbell','rootbell-nectar'],['aw:moon-burr','moon-burr-seed'],['aw:glow-puff','glow-puff-spores'],['aw:azure-button','azure-cap']].map(([source,item])=>Object.freeze({source,item,method:'natural mature harvest',status:'owner-unresolved'})));
