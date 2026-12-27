import {BIOMES} from './provider.mjs';
import {anomalyRoute} from './content-seven.mjs';
const h8=(s,i,j,k)=>{let v=s^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^k;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
export function alternateAnomalyRoutes(seed,i,j){
 const primary=anomalyRoute(seed,i,j);if(!primary)return [];
 const x=i*128,z=j*128,end=primary.at(-1).y,rows=[primary];
 for(const [sx,sz,edge] of [[96,96,16],[32,96,112],[96,32,16]]){
 const start=-57+h8(seed,i*2+(sx===96?1:0),j*2+(sz===96?1:0),0x52)%25-8,path=[];
 const line=(a,b,step,fn)=>{for(let k=a;step>0?k<=b:k>=b;k+=step)path.push(fn(k));};
 const d=Math.sign(edge-sx);line(sx,edge,d,u=>[x+u,z+sz]);
 const e=Math.sign(64-sz);line(sz+e,64,e,v=>[x+edge,z+v]);
 const q=Math.sign(64-edge);line(edge+q,64,q,u=>[x+u,z+64]);
 if(path.length-1<start-end)continue;
 rows.push(Object.freeze(path.map(([x,z],k)=>Object.freeze({x,z,y:Math.floor(start+(end-start)*k/(path.length-1))}))));
 }
 return rows;
}
export const WONDER_NAMES=Object.freeze(['Crown of the Winds','Elder Halo','Spore Cathedral','Hollow Eclipse','Prism Orrery','Sunken Sun']);
export function wonderGeometry(b,u,v,y,top,mat){
 const r=Math.hypot(u,v);let yes=false,roof=top,bottom=top-19;
 switch(b){
 case 0:yes=(r>23&&r<43)||Math.abs(u)<5&&Math.abs(v)<35;roof=top+Math.floor(4*Math.cos(r/6));break;
 case 1:yes=(Math.abs(u)<8&&Math.abs(v)<45)||(Math.abs(v)<8&&Math.abs(u)<45)||(r>29&&r<40);roof=top+Math.floor(5*Math.cos((u+v)/11));bottom=top-26;break;
 case 2:yes=r<40;roof=top+Math.floor(10*(1-r/40));if(r<22&&y>bottom+3&&y<roof-3)return null;break;
 case 3:yes=r>18&&r<42&&!(u>8&&Math.abs(v)<9);roof=top+Math.floor(Math.abs(u)/11);bottom=top-26;break;
 case 4:yes=Math.abs(u)+Math.abs(v)<50&&Math.abs(u)+Math.abs(v)>15;roof=top+Math.floor(6*Math.cos(r/7));bottom=top-22;break;
 case 5:yes=Math.abs(u)<43&&Math.abs(v)<31;roof=top-3*Math.floor(Math.max(Math.abs(u),Math.abs(v))/12);if(Math.abs(u)<15&&Math.abs(v)<10&&y>bottom+2&&y<roof-3)return null;break;
 }
 return !yes||y<bottom||y>roof?null:y===roof?mat:'aw:sky-rock';
}
const pl8=(id,palette,boxes)=>Object.freeze({id:'aw:'+id,palette:Object.freeze(palette),boxes:Object.freeze(boxes.map(Object.freeze)),solid:false});
export const FUNGAL_MORE=Object.freeze([
 pl8('coral-cap',['#ee718e','#f7c896'],[[.4,0,.4,.6,.5,.6],[.15,.45,.35,.85,.66,.65],[.35,.65,.35,.65,.9,.65]]),
 pl8('opal-shelf',['#8bd4d9','#c7b3e5'],[[.12,0,.2,.32,.8,.8],[.3,.25,.12,.9,.4,.85],[.3,.55,.3,.75,.72,.7]]),
 pl8('spiral-stalk',['#6dbb86','#d6c3ee'],[[.45,0,.45,.55,.4,.55],[.45,.35,.45,.8,.5,.55],[.7,.45,.45,.8,.8,.55],[.3,.75,.35,.82,.9,.7]]),
 pl8('pearl-spore',['#88a7a1','#fff2cc'],[[.3,0,.3,.7,.2,.7],[.22,.2,.22,.78,.78,.78]]),
 pl8('magma-mold',['#8c4c68','#ff9a58'],[[.1,0,.1,.9,.18,.9],[.2,.18,.2,.4,.35,.4],[.6,.18,.5,.8,.4,.75]]),
 pl8('mirror-gill',['#a6b9e3','#fff2fa'],[[.4,0,.4,.6,.65,.6],[.14,.55,.2,.86,.72,.8],[.22,.48,.26,.3,.55,.74],[.7,.48,.26,.78,.55,.74]])
]);
export const DREAD_FLORA=Object.freeze([
 pl8('ghost-reed',['#586a70','#c1c7d8'],[[.24,0,.3,.34,.9,.4],[.64,0,.6,.74,.7,.7]]),
 pl8('mourning-bell',['#5b496f','#b1a1ce'],[[.44,0,.44,.56,.75,.56],[.2,.54,.2,.8,.76,.8],[.32,.3,.32,.68,.54,.68]]),
 pl8('ash-briar',['#4f4d51','#a68e80'],[[.44,0,.44,.56,.83,.56],[.16,.23,.42,.5,.36,.58],[.5,.45,.42,.9,.58,.58]]),
 pl8('veil-moss',['#425e58','#8aaba2'],[[.1,0,.1,.9,.12,.9],[.2,.12,.3,.55,.24,.7],[.62,.12,.15,.85,.2,.4]]),
 pl8('bone-orchid',['#d1c4b1','#857298'],[[.45,0,.45,.55,.65,.55],[.18,.58,.4,.82,.72,.6],[.4,.58,.18,.6,.72,.82]]),
 pl8('night-pod',['#343e50','#858cc7'],[[.42,0,.42,.58,.5,.58],[.25,.4,.25,.75,.85,.75],[.4,.85,.4,.6,.98,.6]])
]);
export function flora8(seed,x,y,z,p){
 if(y!==p.height+1)return null;
 const a=p.biome===BIOMES[2]?FUNGAL_MORE:p.biome===BIOMES[3]?DREAD_FLORA:null;
 const h=h8(seed,x,z,0x881b);return a&&h%9===0?a[(h>>>8)%6].id:null;
}
export const HARVEST8=Object.freeze([['coral-cap','coral-cap-fragment'],['pearl-spore','pearl-spore'],['veil-moss','veil-moss-fiber'],['night-pod','night-pod-seed']].map(([a,b])=>Object.freeze({source:'aw:'+a,item:b,method:'mature natural harvest',status:'owner-unresolved'})));
