import {statueAssets} from './statue-assets.mjs';
// Alternative packed CPU source; on-demand expansion and preflight only, no GPU or runtime mount.
export function packAssets(assets){
 const names=Object.keys(assets.materials),width=names.length*8,atlas=new Uint8Array(width*8*4);
 names.forEach((n,i)=>{for(let y=0;y<8;y++)atlas.set(assets.materials[n].rgba.slice(y*32,y*32+32),(y*width+i*8)*4)});
 const entries=assets.entries.map(a=>{const codes=new Uint32Array(a.exposedFaces.length);a.exposedFaces.forEach(([x,y,z,side,mat],i)=>{const t=names.indexOf(mat);if(![x,y,z].every(n=>Number.isInteger(n)&&n>=0&&n<16)||side<0||side>=6||t<0||t>=16)throw Error("face encoding");codes[i]=x|y<<4|z<<8|side<<12|t<<15});return Object.freeze({statueId:a.statueId,codes,emission:a.awakenedEmission})});
 return Object.freeze({atlas,width,height:8,names:Object.freeze(names),emissive:Object.freeze(names.map(n=>assets.materials[n].emissive)),entries:Object.freeze(entries)})
}
export function expandPacked(pack,entry){
 const normals=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],corners=[[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]];
 const n=entry.codes.length;if(n*4>65535)throw Error("index capacity");
 const positions=new Float32Array(n*12),norms=new Int8Array(n*12),uv=new Float32Array(n*8),em=new Float32Array(n*12),indices=new Uint16Array(n*6);
 for(let i=0;i<n;i++){const c=entry.codes[i],x=c&15,y=c>>>4&15,z=c>>>8&15,s=c>>>12&7,t=c>>>15&15;if(c>>>19||s>=6||t>=pack.names.length)throw Error("bad face");const u0=(t*8+.5)/pack.width,u1=(t*8+7.5)/pack.width,v0=.5/8,v1=7.5/8;const coords=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];
 for(let j=0;j<4;j++){const k=i*4+j,p=corners[s][j];positions.set([(x+p[0])/16,(y+p[1])/16,(z+p[2])/16],k*3);norms.set(normals[s],k*3);uv.set(coords[j],k*2);em.set(pack.emissive[t].map(v=>v/255*entry.emission),k*3)}
 const b=i*4;indices.set([b,b+1,b+2,b,b+2,b+3],i*6)}
 return Object.freeze({statueId:entry.statueId,positions,normals:norms,uv,awakenedEmission:em,indices,dormantEmission:0})
}
export function planResidency(pack,ids,limit){
 if(!Array.isArray(ids)||ids.length>20||new Set(ids).size!==ids.length||!Number.isSafeInteger(limit)||limit<0)throw TypeError("invalid request");
 const map=new Map(pack.entries.map(e=>[e.statueId,e]));let bytes=pack.atlas.byteLength;const entries=[];
 for(const id of ids){const e=map.get(id);if(!e)return Object.freeze({ok:false,reason:"unknown-statue"});bytes+=e.codes.length*152;if(bytes>limit)return Object.freeze({ok:false,reason:"budget"});entries.push(e)}
 return Object.freeze({ok:bytes<=limit,bytes,entries:Object.freeze(entries)})
}
export const createPackedStatues=()=>packAssets(statueAssets);
