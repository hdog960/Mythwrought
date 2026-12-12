import {BIOMES,BOUNDS} from './provider.mjs';
const mod=(x,n)=>((x%n)+n)%n;
const gm=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
const gh=(s,x,z,k)=>gm(s^Math.imul(x,0x9e3779b1)^Math.imul(z,0x85ebca77)^k);
const local=(x,z,size)=>({i:Math.floor(x/size),j:Math.floor(z/size),u:mod(x,size)-size/2,v:mod(z,size)-size/2});
export function verdantLandform(seed,x,z){
 const {i,j,u,v}=local(x,z,128),kind=gh(seed,i,j,101)%3,r=Math.hypot(u,v);
 if(r>=48)return {kind:null,delta:0};
 const f=Math.max(0,1-r/48)**2;
 if(kind===0)return {kind:'rolling-dream-hills',delta:Math.round(18*f*(.65+.35*Math.cos(u/9)*Math.cos(v/11)))};
 if(kind===1)return {kind:'concentric-meadow-bowls',delta:Math.round(-12*f+6*Math.exp(-((r-27)**2)/55)*f)};
 return {kind:'flower-terraces',delta:Math.round(f*3*Math.floor(Math.max(0,42-r)/10))};
}
export function verdantFlora(seed,x,y,z,s){
 if(s.biome!==BIOMES[0]||y!==s.height+1)return null;
 const n=gh(seed,x,z,0x44d1);return n%23===0?'aw:starblossom':n%31===0?'aw:cloud-clover':n%41===0?'aw:rosebell':null;
}
export function caveVoid(seed,x,y,z,height){
 if(y<=BOUNDS.minY+2||y>=height-8)return false;
 const g=64,i=Math.floor(x/g),j=Math.floor(z/g),u=mod(x,g)-32,v=mod(z,g)-32;
 const cy=(i,j)=>-57+gh(seed,i,j,0x52)%25,c=cy(i,j);
 const hx=c+(u>=0?cy(i+1,j)-c:c-cy(i-1,j))*u/g,hz=c+(v>=0?cy(i,j+1)-c:c-cy(i,j-1))*v/g;
 return (u*u+v*v)/196+(y-c)**2/81<1||v*v+(y-hx)**2<16||u*u+(y-hz)**2<16;
}
export function islandCell(seed,x,y,z){
 if(y<120||y>192)return null;
 const {i,j,u,v}=local(x,z,192),h=gh(seed,i,j,0x1a9d);
 if(h%5!==0)return null;
 const rx=24+h%12,rz=18+(h>>>8)%11,top=158+(h>>>16)%23,q=(u/rx)**2+(v/rz)**2;
 if(q>=1)return null;
 const roof=top-Math.floor(q*3)*2,bottom=top-6-Math.floor(21*(1-q));
 if(y>roof||y<bottom||y<roof-3&&y>bottom+2&&Math.abs(v)<5&&Math.abs(u)<rx*.5)return null;
 return y===roof?'aw:verdant-island-turf':'aw:sky-rock';
}
export function composeCandidate(provider){
 const seed=provider.metadata.seed;
 function surface(x,z){const p=provider.surface(x,z),land=p.biome===BIOMES[0]?verdantLandform(seed,x,z):{kind:null,delta:0};return {...p,height:p.height+land.delta,formation:land.kind};}
 function cell(x,y,z){
 if(!Number.isSafeInteger(y)||y<BOUNDS.minY||y>BOUNDS.maxY)throw RangeError('physical height');
 const p=surface(x,z);
 if(y>p.height)return islandCell(seed,x,y,z)??verdantFlora(seed,x,y,z,p)??'aw:air';
 if(y===BOUNDS.minY)return 'aw:deep-aetherstone';
 return caveVoid(seed,x,y,z,p.height)?'aw:air':y===p.height?p.top:y>=p.height-3?'aw:subsoil':p.stone;
 }
 return Object.freeze({surface,cell,metadata:provider.metadata});
}
