import {statueAssets} from './statue-assets.mjs';
// Candidate vertex/index buffers and atlas; no WebGL upload or shared registration.
function meshStatues(assets){
 const names=Object.keys(assets.materials),atlasWidth=names.length*8,atlasHeight=8,atlas=new Uint8Array(atlasWidth*atlasHeight*4);
 names.forEach((name,i)=>{const rgba=assets.materials[name].rgba;for(let y=0;y<8;y++)atlas.set(rgba.slice(y*32,y*32+32),(y*atlasWidth+i*8)*4)});
 const normals=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 // Four CCW face corners as viewed from outside.
 const corners=[[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]];
 const entries=assets.entries.map(a=>{
 const positions=[],normal=[],uv=[],emission=[],indices=[];
 for(const [x,y,z,side,mat] of a.exposedFaces){const i=names.indexOf(mat),base=positions.length/3;const tile=assets.materials[mat];const u0=(i*8+.5)/atlasWidth,u1=(i*8+7.5)/atlasWidth,v0=.5/8,v1=7.5/8;const coords=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];corners[side].forEach((c,j)=>{positions.push((x+c[0])/16,(y+c[1])/16,(z+c[2])/16);normal.push(...normals[side]);uv.push(...coords[j]);emission.push(...tile.emissive.map(v=>v/255*a.awakenedEmission))});indices.push(base,base+1,base+2,base,base+2,base+3)}
 if(positions.length/3>65535)throw Error("statue mesh index capacity");
 return Object.freeze({statueId:a.statueId,positions:new Float32Array(positions),normals:new Int8Array(normal),uv:new Float32Array(uv),awakenedEmission:new Float32Array(emission),indices:new Uint16Array(indices),dormantEmission:0})
 });
 return Object.freeze({atlas,atlasWidth,atlasHeight,materialOrder:Object.freeze(names),entries:Object.freeze(entries)})
}
export const buildStatueMeshes=()=>meshStatues(statueAssets);
