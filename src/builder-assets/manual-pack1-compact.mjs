import {candidateFaceTexture,candidateSurface} from '../block-packs/pack-1/webgl2-candidates.mjs';
import {INSET_STONE_BEARING,PAIRED_STONE_SLAB,STONE_SHAPE_IDS} from '../block-packs/pack-1/stone-shapes.mjs';

export const COMPACT_PACK1_MATERIAL=31;
export const PACK1_FACE_LIGHT=Object.freeze({west:.78,east:.91,bottom:.54,top:1,north:.84,south:.94});
const steps=4, rowWidth=19, atlasColumns=16;
const cap=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
let collected;

export function pack1Texel(texture,u,v){
 const w=texture.width,h=texture.height;
 const x=cap(Math.floor(cap(u,0,1-1e-7)*w),0,w-1);
 const y=cap(Math.floor(cap(v,0,1-1e-7)*h),0,h-1);
 const offset=4*(y*w+x), px=texture.pixels;
 return [px[offset]/255,px[offset+1]/255,px[offset+2]/255,px[offset+3]/255];
}

export function samplePack1Triangle(face,start,texture,visit){
 const points=face.positions.slice(start,start+3),uv=face.uv.slice(start,start+3);
 const at=(i,j)=>{
  const u=i/steps,v=j/steps,w=1-u-v;
  return {p:points[0].map((n,k)=>w*n+u*points[1][k]+v*points[2][k]),
   uv:uv[0].map((n,k)=>w*n+u*uv[1][k]+v*uv[2][k])};
 };
 const sample=(i,j,upper,a,b,c)=>{
  const middle=a.uv.map((v,k)=>(v+b.uv[k]+c.uv[k])/3);
  visit(i,j,upper,[a,b,c],pack1Texel(texture,...middle));
 };
 for(let i=0;i<steps;i++)for(let j=0;j<steps-i;j++){
  const a=at(i,j),b=at(i+1,j),c=at(i,j+1);
  sample(i,j,false,a,b,c);
  if(i+j<steps-1)sample(i,j,true,b,at(i+1,j+1),c);
 }
}

function atlas(){
 if(collected)return collected;
 const samples=[], byAsset=new Map(),known=new Map(),textures=new Map();
 const forms=Array.from({length:15},(_,i)=>({id:i+9,variant:'lower'}));
 forms.push({id:STONE_SHAPE_IDS.SLAB,variant:PAIRED_STONE_SLAB});
 forms.push({id:STONE_SHAPE_IDS.SLAB,variant:INSET_STONE_BEARING});
 for(const {id,variant} of forms)for(let orientation=0;orientation<(variant===INSET_STONE_BEARING?1:4);orientation++){
  const rows=[];
  for(const face of candidateSurface(id,orientation,variant).quads){
   const textureKey=[id,face.role,face.face].join(':');
   if(!textures.has(textureKey)){
    const texture=candidateFaceTexture(id,face.role,face.face,24);
    textures.set(textureKey,texture.pixels.every((n,i)=>i%4!==3||n===255)?texture:null);
   }
   const texture=textures.get(textureKey);
   if(!texture){rows.push(null);continue;}
   const indices=[];
   for(const start of [0,3]){
    const [a,b,c]=face.positions.slice(start,start+3),[u,v,w]=face.uv.slice(start,start+3);
    const offset=(p,q)=>p.map((n,i)=>n-q[i]);
    const ab=offset(b,a),ac=offset(c,a),uvB=offset(v,u),uvC=offset(w,u);
    const signature=JSON.stringify([textureKey,u,uvB,uvC,ab,ac]);
    if(!known.has(signature)){
     const row=new Float32Array(rowWidth*4);
     row.set([...u,...uvB, ...uvC,ab[0],ab[1], ab[2],...ac]);
     const light=PACK1_FACE_LIGHT[face.face]??.85;
     samplePack1Triangle(face,start,texture,(i,j,upper,_vertices,rgba)=>{
      // The four rows occupy seven, five, three and one sample slots.
      const sample=2*(j*steps+i)-j*j+Number(upper);
      row.set([rgba[0]*light,rgba[1]*light,rgba[2]*light,1],(3+sample)*4);
     });
     known.set(signature,samples.length);
     samples.push(row);
    }
    indices.push(known.get(signature));
   }
   rows.push(Object.freeze(indices));
  }
  byAsset.set([id,orientation,variant].join(':'),Object.freeze(rows));
 }
 const width=rowWidth*atlasColumns,height=Math.ceil(samples.length/atlasColumns);
 const pixels=new Float32Array(width*height*4);
 for(let row=0;row<samples.length;row++)pixels.set(samples[row],row*rowWidth*4);
 collected={width,height,pixels,byAsset};
 return collected;
}

export function compactPack1FaceRows(id,orientation,variant='lower'){
 if(id<9||id>23)return null;
 return atlas().byAsset.get([id,orientation,variant].join(':'))??null;
}

export function uploadCompactPack1Atlas(gl){
 const {width,height,pixels}=atlas();
 const texture=gl.createTexture();
 if(!texture)throw Error('Manual Pack 1 texture could not be allocated');
 const active=gl.getParameter(gl.ACTIVE_TEXTURE);
 gl.activeTexture(gl.TEXTURE0);
 gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,width,height,0,gl.RGBA,gl.FLOAT,pixels);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.activeTexture(active);
 return texture;
}

export function withCompactPack1Sampling(fragment){
 const main=fragment.indexOf('void main(){');
 if(main===-1||!fragment.includes('vec2 vUv=vTextureUv;'))throw Error('Unexpected terrain shader ABI');
 const functions=`
uniform highp sampler2D uCompactPack1Samples;
uniform vec3 uEye;
float sourceDistance(vec2 p,vec2 rendered,vec3 ab,vec3 ac){
 return length(vSkyWorld+(p.x-rendered.x)*ab+(p.y-rendered.y)*ac-uEye);
}
void sampleCompactPack1(out vec2 sourceUv,out vec3 color,out float distanceToEye){
 int row=int(vColor.x+.5);
 ivec2 origin=ivec2((row%16)*19,row/16);
 vec4 a=texelFetch(uCompactPack1Samples,origin,0);
 vec4 b=texelFetch(uCompactPack1Samples,origin+ivec2(1,0),0);
 vec4 c=texelFetch(uCompactPack1Samples,origin+ivec2(2,0),0);
 vec2 barycentric=clamp(vTextureUv,vec2(0),vec2(1));
 sourceUv=a.xy+a.zw*barycentric.x+b.xy*barycentric.y;
 vec2 scaled=barycentric*4.0;
 ivec2 cell=ivec2(min(scaled,vec2(3.999999)));
 if(cell.x+cell.y>=4)cell.x=3-cell.y;
 vec2 f=clamp(scaled-vec2(cell),vec2(0),vec2(1));
 bool upper=f.x+f.y>1.0&&cell.x+cell.y<3;
 int offset=2*(cell.y*4+cell.x)-cell.y*cell.y+int(upper);
 color=texelFetch(uCompactPack1Samples,origin+ivec2(3+offset,0),0).rgb;
 vec3 ab=vec3(b.zw,c.x),ac=c.yzw;
 vec2 lo=vec2(cell)*.25,u=lo+vec2(.25,0),v=lo+vec2(0,.25);
 vec3 weights=upper?vec3(1.0-f.y,f.x+f.y-1.0,1.0-f.x):vec3(1.0-f.x-f.y,f.x,f.y);
 vec2 p=upper?u:lo,q=upper?lo+vec2(.25):u;
 distanceToEye=dot(weights,vec3(sourceDistance(p,barycentric,ab,ac),
  sourceDistance(q,barycentric,ab,ac),sourceDistance(v,barycentric,ab,ac)));
}
`;
 const body=fragment.slice(main).replace(/\bvColor\b/g,'materialColor')
  .replace(/\bvDistance\b/g,'materialDistance').replace(/\bvMat\b/g,'materialId')
  .replace('vec2 vUv=vTextureUv;',`vec2 vUv=vTextureUv;
 vec3 materialColor=vColor; float materialDistance=vDistance; int materialId=vMat;
 if(materialId==${COMPACT_PACK1_MATERIAL}){
  sampleCompactPack1(vUv,materialColor,materialDistance);materialId=0;
 }`);
 return fragment.slice(0,main)+functions+body;
}
