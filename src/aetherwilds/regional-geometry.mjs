import {BIOMES} from './provider.mjs';
const rr=(x,n)=>((x%n)+n)%n;
const rh=(s,i,j,k)=>{let v=s^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^k;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
export const REGIONAL_FORMS=Object.freeze(['root-buttress-ridges','mycelial-crater-rings','sunken-haunt-basins','prismatic-fan-escarpments','golden-cuesta-ridges']);
export function regionalForm(b,x,z){
 const u=rr(x,160)-80,v=rr(z,160)-80,r=Math.hypot(u,v),a=Math.atan2(v,u);
 if(r>=68||b<1||b>5)return 0;const f=(1-r/68)**2;
 switch(b){
 case 1:return 26*f*Math.exp(-((Math.sin(a*3)*r/13)**2));
 case 2:return 21*f*Math.exp(-(((r-23)/10)**2))-10*f*Math.exp(-((r/13)**2));
 case 3:return -19*f*(.7+.3*Math.cos(u/8)*Math.cos(v/12));
 case 4:return 24*f*Math.max(0,Math.cos(a*4+r/16))*Math.min(1,r/10);
 case 5:return 22*f*(.5+.5*Math.tanh(u/7))*Math.exp(-((v/22)**2));
 }
}
export function regionalElevation(p,x,z){return p.biomeWeights.reduce((sum,w,b)=>sum+w*regionalForm(b,x,z),0);}
export const CAVE_FAMILIES=Object.freeze(['meadow-root-vault','elderwood-root-gallery','fungal-spore-dome','dreadmire-fissure','prismatic-geode','savannah-buried-arcade']);
export function regionalCave(seed,x,y,z,biome,height){
 if(y>=height-10||y<=-207)return false;
 const i=Math.floor(x/64),j=Math.floor(z/64),u=rr(x,64)-32,v=rr(z,64)-32,t=y-(-57+rh(seed,i,j,0x52)%25);
 if(Math.abs(u)>26||Math.abs(v)>26||Math.abs(t)>17)return false;
 switch(BIOMES.indexOf(biome)){
 case 0:return ((u-11)/15)**2+(v/10)**2+(t/8)**2<1;
 case 1:return (u/8)**2+((v-10)/17)**2+(t/13)**2<1;
 case 2:return ((u+9)/14)**2+((v+8)/14)**2+((t-4)/12)**2<1;
 case 3:return Math.abs(u+v)<5&&Math.abs(u)<22&&Math.abs(t)<14;
 case 4:return Math.abs(u)/23+Math.abs(v)/23+Math.abs(t)/15<1;
 case 5:return Math.abs(u)<23&&Math.abs(v)<7&&t>=-6&&t<=Math.floor(10*(1-(v/8)**2));
 default:return false;
 }
}
export function secondAerial(b,u,v,y,top,mat){
 let inside=false,roof=top,bottom=top-16;const r=Math.hypot(u,v);
 switch(b){
 case 0:inside=r<32&&r>12;roof=top-2*Math.floor(Math.abs(r-22)/5);break;
 case 1:inside=(Math.abs(u)<8&&Math.abs(v)<32)||(Math.abs(v)<8&&Math.abs(u)<32);roof=top+Math.floor(3*Math.cos((u+v)/8));bottom=top-19;break;
 case 2:inside=[[-17,0],[17,0],[0,17]].some(([a,b])=>(u-a)**2+(v-b)**2<225)||Math.abs(v)<5&&Math.abs(u)<18;roof=top+Math.floor(4*Math.cos(u/9));bottom=top-12;break;
 case 3:inside=Math.abs(u)<33&&Math.abs(v)<24&&Math.abs(v-.4*u)>6;roof=top+Math.floor(Math.abs(u)/8);bottom=top-23;break;
 case 4:inside=Math.abs(u)+Math.abs(v)<36&&Math.abs(u)+Math.abs(v)>12;roof=top+Math.floor(4*Math.sin(r/6));bottom=top-21;break;
 case 5:inside=Math.abs(u)<34&&Math.abs(v)<24&&!(Math.abs(u)<18&&Math.abs(v)<10);roof=top-2*Math.floor(Math.abs(u)/12);bottom=top-18;break;
 }
 return !inside||y<bottom||y>roof?null:y===roof?mat:'aw:sky-rock';
}
