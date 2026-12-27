// Owner-local prototype: exact native voxel occupancy as compact volume
// geometry. No shared renderer mounting, generation, collision or save writes.
// One 4-bit cell palette index per source voxel; no per-face mesh allocation.
import {voxelTerrainAppearance} from '../voxel.mjs';
import {veilreachProductionAppearance} from './native-volume-appearance.mjs';
import {VEILREACH_DEEPSTONE_ART,veilreachMaterialArtSource} from './native-volume-material-art.mjs';
import {runtimeSectionBounds,runtimeMeshKey} from '../world-height.mjs';

export const VEILREACH_VOLUME_MAX_OWNERS=64;
export const VEILREACH_VOLUME_OWNER_BYTES=2048+64+16;
export const VEILREACH_VOLUME_RETAINED_RECTS=64;
export const VEILREACH_HYBRID_OWNER_BYTES=VEILREACH_VOLUME_OWNER_BYTES+VEILREACH_VOLUME_RETAINED_RECTS*4;
export const VEILREACH_VOLUME_ATLAS_BYTES=884736;
export const VEILREACH_VOLUME_TRIANGLE_VERTICES=36864;
export const VEILREACH_VOLUME_PROXY_VERTICES=36;
const index=(x,y,z)=>(x*16+z)*16+y;
const light=[[.73,.77],[.48,1],[.67,.85]];
const byte=n=>Math.round(Math.max(0,Math.min(1,n))*255);

export function buildVeilreachVolume(terrain,cx,cz,section,interiorOnly=false){
  const iterator=prepareVeilreachVolume(terrain,cx,cz,section,interiorOnly);let r;
  do{r=iterator.next();}while(!r.done);return r.value;
}
// Same visitation/palette order and bytes; yield before each x-slice.
export function* prepareVeilreachVolume(terrain,cx,cz,section,interiorOnly=false){
  if(!Number.isSafeInteger(cx)||!Number.isSafeInteger(cz)||!Number.isInteger(section)||section<=0)return null;
  const {minY,maxY}=runtimeSectionBounds(section),origin=[cx*16,minY,cz*16];
  if(!origin.every(n=>Number.isSafeInteger(n)&&n>=-2147483648&&n<=2147483631)||maxY<minY||maxY-minY>=16)return null;
  const cells=new Uint8Array(2048),colors=new Uint8Array(64),materials=new Uint16Array(16),slots=new Map();
  let occupied=0;
  for(let x=0;x<16;x++)for(let z=0;z<16;z++){
    if(z===0)yield;
    const span=terrain.rockSpan(origin[0]+x,origin[2]+z);if(!span)continue;
    for(let y=Math.max(0,span.minY-minY);y<=Math.min(maxY-minY,span.maxY-minY);y++){
      if(interiorOnly&&(x===0||x===15||z===0||z===15||y===0||y>=maxY-minY))continue;
      const id=terrain.rock(origin[0]+x,minY+y,origin[2]+z);
      if(!id)continue;
      if(!Number.isInteger(id)||id<1||id>65535)return null;
      let slot=slots.get(id);
      if(slot===undefined){
        slot=slots.size+1;if(slot>15)return null;
        slots.set(id,slot);materials[slot]=id;
        const {rgb}=voxelTerrainAppearance(id);
        colors.set([...rgb.map(byte),255],slot*4);
      }
      const i=index(x,y,z);
      cells[i>>1]|=slot<<((i&1)*4);occupied++;
    }
  }
  if(!occupied)return null;
  return {key:runtimeMeshKey(cx,cz,section),cx,cz,section,origin,cells,colors,materials,occupied,patchTop:interiorOnly?maxY-minY:0};
}
export function veilreachVolumeSlot(volume,x,y,z){
  if(![x,y,z].every(n=>Number.isInteger(n)&&n>=0&&n<16))return 0;
  const i=index(x,y,z);
  return (volume.cells[i>>1]>>((i&1)*4))&15;
}
export function veilreachVolumeMaterial(volume,x,y,z){
  return volume.materials[veilreachVolumeSlot(volume,x,y,z)];
}

// Whole crossing quads stay in the conventional mesh, so their original
// rasterization and vertex attributes are not changed by collar splitting.
// The volume relinquishes only these oriented interior face rectangles.
// Four bytes encode direction, local plane and two packed intervals.
export function veilreachVolumeFaceRetained(volume,cell,axis,positive){
  const rects=volume.retainedRects;if(!rects)return false;
  const u=axis===0?1:0,w=axis===2?1:2,plane=cell[axis]+Number(positive);
  for(let i=0;i<rects.length;i+=4){
    const direction=rects[i];if(!direction)break;
    if(direction!==1+axis*2+Number(positive)||rects[i+1]!==plane)continue;
    const a=rects[i+2],b=rects[i+3];
    if(cell[u]>=(a&15)&&cell[u]<(a>>4)&&cell[w]>=(b&15)&&cell[w]<(b>>4))return true;
  }
  return false;
}

// Exact ray-box entry followed by grid traversal. Coordinates are relative
// to the section. Simultaneous boundary crossings advance all tied axes.
export function traceVeilreachVolume(volume,eye,direction){
  if(!eye.every(Number.isFinite)||!direction.every(Number.isFinite)||!direction.some(n=>n!==0))return null;
  const o=eye.map((n,i)=>n-volume.origin[i]);
  let enter=-Infinity,exit=Infinity,axis=0;
  for(let i=0;i<3;i++){
    const d=direction[i];
    if(Math.abs(d)<1e-12){if(o[i]<0||o[i]>=16)return null;continue;}
    const a=-o[i]/d,b=(16-o[i])/d,lo=Math.min(a,b),hi=Math.max(a,b);
    if(lo>enter){enter=lo;axis=i;}
    exit=Math.min(exit,hi);
  }
  let t=Math.max(0,enter);
  if(exit<=t)return null;
  const cell=o.map((n,i)=>Math.max(0,Math.min(15,Math.floor(n+direction[i]*(t+1e-7)))));
  const step=direction.map(Math.sign),delta=direction.map(n=>Math.abs(n)<1e-12?Infinity:Math.abs(1/n));
  const next=direction.map((d,i)=>Math.abs(d)<1e-12?Infinity:(cell[i]+Number(d>0)-o[i])/d);
  let priorSolid=false;
  for(let k=0;k<49;k++){
    if(cell.some(n=>n<0||n>=16)||t>=exit)return null;
    const slot=veilreachVolumeSlot(volume,...cell);
    const plane=cell[axis]+Number(step[axis]<0),top=axis===1?volume.patchTop:15;
    if(slot&&(!volume.patchTop||!priorSolid&&t>0&&plane>1&&plane<top&&!veilreachVolumeFaceRetained(volume,cell,axis,step[axis]<0)))return {t,cell:cell.map((n,i)=>n+volume.origin[i]),axis,positive:step[axis]<0,slot,material:volume.materials[slot]};
    priorSolid=Boolean(slot);
    const nt=Math.min(...next);if(!Number.isFinite(nt)||nt>=exit)return null;
    axis=next.findIndex(n=>Math.abs(n-nt)<=1e-8);
    for(let i=0;i<3;i++)if(Math.abs(next[i]-nt)<=1e-8){cell[i]+=step[i];next[i]+=delta[i];}
    t=nt;
  }
  return null;
}

// Prospective replacement budget only. Existing owners are never removed
// here. Full-source volume boundaries need a separate transition proof.
// The retained original atlas is still the fallback until that proof.
export function planVeilreachVolumeBank(candidates,{atlasBytes,triangleVertices,masked=new Set(),protectedOwners=new Set()}){
  if(!Number.isInteger(atlasBytes)||!Number.isInteger(triangleVertices)||atlasBytes<0||triangleVertices<0||
    atlasBytes>VEILREACH_VOLUME_ATLAS_BYTES||triangleVertices>VEILREACH_VOLUME_TRIANGLE_VERTICES)throw Error('invalid baseline atlas budget');
  const entries=[],keys=new Set(),seen=new Set();
  let bytes=atlasBytes,vertices=triangleVertices;
  for(const {volume,oldRockVertices} of candidates){
    if(!volume)continue;
    if(seen.has(volume.key))throw Error('duplicate native volume owner');
    seen.add(volume.key);
    if(masked.has(volume.key)||protectedOwners.has(volume.key)||entries.length>=VEILREACH_VOLUME_MAX_OWNERS)continue;
    if(!Number.isInteger(oldRockVertices)||oldRockVertices<36||oldRockVertices%6)continue;
    const oldBytes=oldRockVertices/6*4*28;
    const b=bytes-oldBytes+VEILREACH_VOLUME_OWNER_BYTES,v=vertices-oldRockVertices+VEILREACH_VOLUME_PROXY_VERTICES;
    if(b<0||v<0||b>VEILREACH_VOLUME_ATLAS_BYTES||v>VEILREACH_VOLUME_TRIANGLE_VERTICES)continue;
    entries.push(volume);keys.add(volume.key);bytes=b;vertices=v;
  }
  return {entries,keys,bytes,vertices,volumeBytes:entries.length*VEILREACH_VOLUME_OWNER_BYTES};
}

// Exact occupied bounding box packed in the previously unused origin.w
// bits. Low 5 bits retain patchTop, six nibbles encode inclusive extrema.
// Derive from the uploaded occupancy rather than trusting caller metadata.
export function veilreachVolumeBoundsWord(volume){
  const lo=[16,16,16],hi=[-1,-1,-1];
  for(let i=0;i<4096;i++){
    if(!((volume.cells[i>>1]>>((i&1)*4))&15))continue;
    const x=i>>8,z=(i>>4)&15,y=i&15;
    lo[0]=Math.min(lo[0],x);lo[1]=Math.min(lo[1],y);lo[2]=Math.min(lo[2],z);
    hi[0]=Math.max(hi[0],x);hi[1]=Math.max(hi[1],y);hi[2]=Math.max(hi[2],z);
  }
  const top=volume.patchTop??0;
  if(hi[0]<0||!Number.isInteger(top)||top<0||top>15)throw Error('invalid volume bounds');
  let word=top;
  for(let a=0;a<3;a++)word|=lo[a]<<(5+a*4)|hi[a]<<(17+a*4);
  return word;
}
export function packVeilreachVolumeBank(entries){
  if(!entries.length||entries.length>VEILREACH_VOLUME_MAX_OWNERS)throw Error('invalid native volume bank size');
  const count=entries.length,hybrid=entries.some(e=>e.retainedRects),paletteWidth=hybrid?16+VEILREACH_VOLUME_RETAINED_RECTS:16;
  const cells=new Uint8Array(2048*count),colors=new Uint8Array(paletteWidth*4*count),origins=new Int32Array(4*count),keys=new Set();
  for(const [i,e] of entries.entries()){
    if(keys.has(e.key)||e.cells.length!==2048||e.colors.length!==64||e.origin.length!==3||
      !e.origin.every(n=>Number.isInteger(n)&&n>=-2147483648&&n<=2147483631))throw Error('invalid volume owner');
    if(hybrid&&(!e.patchTop||!(e.retainedRects instanceof Uint8Array)||e.retainedRects.length!==VEILREACH_VOLUME_RETAINED_RECTS*4))throw Error('invalid hybrid rectangle bank');
    keys.add(e.key);cells.set(e.cells,i*2048);colors.set(e.colors,i*paletteWidth*4);
    // The occupied palette alpha was unused by every historical draw.
    // Keep source colors immutable; encode render tags only in the upload.
    // Legacy synthetic fixtures without material IDs retain alpha 255.
    if(e.materials)for(let slot=1;slot<16;slot++){
      const id=e.materials[slot];if(!id)continue;
      const {tag}=voxelTerrainAppearance(id);
      if(!Number.isInteger(tag)||tag<1||tag>=255)throw Error('unsupported volume material tag');
      colors[i*paletteWidth*4+slot*4+3]=tag;
    }
    if(hybrid){
      // GPU-only ordering: the same valid prefix and exact rectangles, no
      // source mutation, additional texture bytes, or geometry changes.
      const rects=[];
      for(let j=0;j<e.retainedRects.length&&e.retainedRects[j];j+=4)
        rects.push(e.retainedRects.subarray(j,j+4));
      rects.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
      // Palette slot zero is never shaded (air). Reuse its unused bytes
      // for exact prefix length and a direction presence bitset.
      colors[i*paletteWidth*4]=rects.length;
      colors[i*paletteWidth*4+1]=128|rects.reduce((bits,r)=>bits|(1<<(r[0]-1)),0);
      // Air palette's remaining bytes encode exact retained-plane presence.
      const planeMask=rects.reduce((bits,r)=>bits|(1<<r[1]),0);
      colors[i*paletteWidth*4+2]=planeMask&255;
      colors[i*paletteWidth*4+3]=(planeMask>>>8)&255;
      for(let j=0;j<rects.length;j++)colors.set(rects[j],i*paletteWidth*4+64+j*4);
    }
    origins.set([...e.origin,veilreachVolumeBoundsWord(e)],i*4);
  }
  return {count,cells,colors,origins,paletteWidth,keys:[...keys],bytes:cells.byteLength+colors.byteLength+origins.byteLength};
}

export const VEILREACH_VOLUME_VERTEX_SHADER=`#version 300 es
precision highp float;
precision highp int;
uniform highp isampler2D uOrigins;
uniform highp sampler2DArray uColors;
uniform mat4 uVP;
uniform vec4 uViewport;
uniform int uLayerBase;
uniform int uTightBounds;
flat out int vLayer;
flat out ivec3 vOrigin;
flat out int vPatchTop;
flat out int vBoundsWord;
flat out ivec4 vRetainedHeader;
void main(){
  // Conservative screen-space section coverage. A projected back-face
  // sliver may be lost to hardware subpixel rasterization even when the
  // pixel-center ray crosses a real source voxel. Draw a padded rectangle
  // and let the exact slab intersection discard all non-section pixels.
  vLayer=gl_InstanceID+uLayerBase;
  ivec4 origin=texelFetch(uOrigins,ivec2(0,vLayer),0);
  vOrigin=origin.xyz;vPatchTop=origin.w&31;vBoundsWord=origin.w;
  // One immutable header per owner, identical for all six vertices.
  // Move repeated fragment texture header reads to the vertex stage.
  vRetainedHeader=textureSize(uColors,0).x==16?ivec4(0):ivec4(floor(texelFetch(uColors,ivec3(0,0,vLayer),0)*255.+.5));
  vec3 lower=vec3(0.),upper=vec3(16.);
  if(uTightBounds==1){
    for(int a=0;a<3;a++){lower[a]=float((origin.w>>(5+a*4))&15);upper[a]=1.+float((origin.w>>(17+a*4))&15);}
  }
  vec2 lo=vec2(1e20),hi=vec2(-1e20);bool nearCross=false,valid=false;
  vec4 clips[8];
  for(int i=0;i<8;i++){
    vec3 p=vec3(vOrigin)+mix(lower,upper,vec3(float(i&1),float((i>>1)&1),float((i>>2)&1)));
    vec4 c=uVP*vec4(p,1.);clips[i]=c;
    if(c.w<=0.||c.z<=-c.w){nearCross=true;continue;}
    vec2 q=c.xy/c.w;lo=min(lo,q);hi=max(hi,q);valid=true;
  }
  if(nearCross){
    if(uTightBounds==0){lo=vec2(-1.);hi=vec2(1.);valid=true;}
    else{
      // Clip the convex box against the near plane: extrema of its
      // projected clipped polyhedron occur at original corners or the
      // twelve box-edge intersections. No full-screen fallback unless
      // projection itself is numerically singular.
      for(int i=0;i<8;i++)for(int a=0;a<3;a++){
        int bit=1<<a;if((i&bit)!=0)continue;
        vec4 p=clips[i],q=clips[i|bit];
        float f=p.z+p.w,g=q.z+q.w;
        if((f<0.&&g>=0.)||(g<0.&&f>=0.)){
          vec4 c=mix(p,q,f/(f-g));
          if(c.w<=.000001){lo=vec2(-1.);hi=vec2(1.);valid=true;}
          else{vec2 k=c.xy/c.w;lo=min(lo,k);hi=max(hi,k);valid=true;}
        }
      }
    }
  }
  if(!valid){gl_Position=vec4(2.,2.,0.,1.);return;}
  vec2 pad=2./uViewport.zw;
  lo=max(vec2(-1.),lo-pad);hi=min(vec2(1.),hi+pad);
  // Degenerate offscreen rectangles, never inverted.
  if(any(greaterThanEqual(lo,hi))){gl_Position=vec4(2.,2.,0.,1.);return;}
  int k=gl_VertexID;
  vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,0),vec2(1,1),vec2(0,1));
  gl_Position=vec4(mix(lo,hi,corners[k]),0.,1.);
}`;

export const VEILREACH_VOLUME_FRAGMENT_SHADER=`#version 300 es
precision highp float;
precision highp int;
uniform highp usampler2DArray uCells;
uniform highp sampler2DArray uColors;
uniform mat4 uVP;
uniform vec3 uEye;
uniform vec4 uViewport;
uniform int uDebug;
uniform int uProduction,uArtQuality,uFastReject;
uniform vec3 uSkyLight,uFog;
flat in int vLayer;
flat in ivec3 vOrigin;
flat in int vPatchTop;
flat in int vBoundsWord;
flat in ivec4 vRetainedHeader;
out vec4 outColor;
${veilreachMaterialArtSource()}
${VEILREACH_DEEPSTONE_ART}
vec2 faceUV(vec3 p,int axis,bool positive,int tag){
  if(tag>=40)return vec2(axis==0?p.z:p.x,axis==1?p.z:p.y);
  return axis==0?vec2(positive?p.z:-p.z,p.y):axis==1?vec2(positive?-p.z:p.z,p.x):vec2(positive?-p.x:p.x,p.y);
}
// Analytic neighboring pixel ray/plane intersection: no derivatives in
// the divergent traversal. Conservative filtering at grazing angles.
vec2 planeUV(vec3 ray,int axis,float plane,bool positive,int tag,vec2 fallback){
  if(abs(ray[axis])<1e-8)return fallback+vec2(1.);
  float t=(plane-uEye[axis])/ray[axis];if(t<=0.)return fallback+vec2(1.);
  return faceUV(uEye+ray*t,axis,positive,tag);
}
vec2 rockPlaneUV(vec3 ray,int axis,float plane,vec2 fallback){
  if(abs(ray[axis])<1e-8)return fallback+vec2(1.);
  float t=(plane-uEye[axis])/ray[axis];if(t<=0.)return fallback+vec2(1.);
  return veilreachRockUV(uEye+ray*t);
}
uint cellAt(ivec3 c){
  int i=(c.x*16+c.z)*16+c.y;
  int packedIndex=i/2;
  uint word=texelFetch(uCells,ivec3(packedIndex%16,packedIndex/16,vLayer),0).r;
  return (word>>uint((i%2)*4))&15u;
}
ivec4 retainedRecord(int i){
  return ivec4(floor(texelFetch(uColors,ivec3(16+i,0,vLayer),0)*255.+.5));
}
bool retainedFace(ivec3 c,int axis,bool positive){
  int u=axis==0?1:0,w=axis==2?1:2;
  int plane=c[axis]+int(positive),direction=1+axis*2+int(positive);
  ivec4 header=vRetainedHeader;
  if(header.x==0||(header.y&(1<<(direction-1)))==0)return false;
  // Reject a plane absent from every retained rectangle before binary search.
  // Only version-marked headers opt in; older uploaded banks remain valid.
  int planeMask=header.z|(header.w<<8);
  if((header.y&128)!=0&&(planeMask&(1<<plane))==0)return false;
  int first=0,end=header.x;
  // Small prefixes are cheaper to scan. Large prefixes use lower_bound
  // over the sorted direction/plane pair, then scan only matching records.
  if(end>8){
    int low=0,high=end,target=direction*32+plane;
    for(int j=0;j<7;j++){
      if(low>=high)break;
      int mid=(low+high)/2;ivec4 r=retainedRecord(mid);
      if(r.x*32+r.y<target)low=mid+1;else high=mid;
    }
    first=low;
  }
  for(int i=0;i<64;i++){
    int k=first+i;if(k>=end)break;
    ivec4 r=retainedRecord(k);
    if(r.x>direction||(r.x==direction&&r.y>plane))break;
    if(r.x==direction&&r.y==plane&&c[u]>=(r.z&15)&&c[u]<(r.z>>4)&&c[w]>=(r.w&15)&&c[w]<(r.w>>4))return true;
  }
  return false;
}
void main(){
  // A single ray at the pixel center, independent of proxy triangle
  // interpolation and raster subpixel quantization. Perspective VP rows
  // contain scaled orthogonal camera right/up and forward vectors.
  vec3 right=vec3(uVP[0][0],uVP[1][0],uVP[2][0]);
  vec3 up=vec3(uVP[0][1],uVP[1][1],uVP[2][1]);
  vec3 forward=vec3(uVP[0][3],uVP[1][3],uVP[2][3]);
  vec2 ndc=(gl_FragCoord.xy-uViewport.xy)/uViewport.zw*2.-1.;
  vec3 o=uEye-vec3(vOrigin);
  vec3 d=normalize(forward+right*(ndc.x/dot(right,right))+up*(ndc.y/dot(up,up)));
  // Optional conservative occupied-box rejection. Do not alter the
  // original traversal, entry face, t, or tie logic for surviving rays.
  float occupiedExit=1e20;
  bool skipEmpty=uProduction==1&&uFastReject==1;
  ivec3 occupiedLo=ivec3(0),occupiedHi=ivec3(15);
  if(skipEmpty){
    for(int i=0;i<3;i++){occupiedLo[i]=(vBoundsWord>>(5+i*4))&15;occupiedHi[i]=(vBoundsWord>>(17+i*4))&15;}
    float a=-1e20,b=1e20;
    for(int i=0;i<3;i++){
      float lo=float((vBoundsWord>>(5+i*4))&15)-.002,hi=1.002+float((vBoundsWord>>(17+i*4))&15);
      if(abs(d[i])<1e-8){if(o[i]<lo||o[i]>hi)discard;continue;}
      float q=(lo-o[i])/d[i],r=(hi-o[i])/d[i];a=max(a,min(q,r));b=min(b,max(q,r));
    }
    if(b<max(0.,a))discard;
    // Once past the padded occupied box no subsequent cell can be solid.
    // Do not skip entry cells or modify any DDA crossing/tie decisions.
    occupiedExit=b;
  }
  float enter=-1e20,leave=1e20;int axis=0;
  for(int i=0;i<3;i++){
    if(abs(d[i])<1e-8){if(o[i]<0.||o[i]>=16.)discard;continue;}
    float a=-o[i]/d[i],b=(16.-o[i])/d[i],lo=min(a,b);
    if(lo>enter){enter=lo;axis=i;}
    leave=min(leave,max(a,b));
  }
  float t=max(0.,enter);
  if(leave<=t)discard;
  // Do not advance by a fixed epsilon: that can skip a thin entry
  // segment near a voxel edge. Use the entering plane's known cell.
  vec3 entry=o+d*t;
  ivec3 c=ivec3(floor(entry));
  for(int i=0;i<3;i++)if(d[i]<0.&&entry[i]==floor(entry[i]))c[i]--;
  if(enter>=0.)c[axis]=d[axis]>0.?0:15;
  c=clamp(c,ivec3(0),ivec3(15));
  ivec3 stepDir=ivec3(sign(d));
  vec3 delta=vec3(1e20),nextT=vec3(1e20);
  for(int i=0;i<3;i++)if(abs(d[i])>=1e-8){
    delta[i]=abs(1./d[i]);
    nextT[i]=(float(c[i])+float(d[i]>0.)-o[i])/d[i];
  }
  bool priorSolid=false;
  int cachedPair=-1;uint cachedWord=0u;
  for(int k=0;k<49;k++){
    if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,ivec3(16)))||t>=leave||t>occupiedExit)discard;
    // The two adjacent Y slots share a byte. Reuse only the identical
    // packed address within this immutable layer; all other cells fetch.
    int cellIndex=(c.x*16+c.z)*16+c.y,pair=cellIndex/2;
    // A cell outside the exact immutable occupied integer bounds is air.
    // Keep all original DDA crossings, tie decisions and priorSolid updates.
    uint slot=0u;
    if(!skipEmpty||(!any(lessThan(c,occupiedLo))&&!any(greaterThan(c,occupiedHi)))){
      if(pair!=cachedPair){cachedWord=texelFetch(uCells,ivec3(pair%16,pair/16,vLayer),0).r;cachedPair=pair;}
      slot=(cachedWord>>uint((cellIndex%2)*4))&15u;
    }
    int plane=c[axis]+int(stepDir[axis]<0),top=axis==1?vPatchTop:15;
    if(slot!=0u&&(vPatchTop==0||(!priorSolid&&t>0.&&plane>1&&plane<top&&!retainedFace(c,axis,stepDir[axis]<0)))){
      vec3 p=uEye+d*t;
      p[axis]=float(vOrigin[axis]+plane);
      vec4 clip=uVP*vec4(p,1.);
      if(clip.w<=0.)discard;
      // Production upper-world depth uses the same piecewise clip-Z as main.
      if(uProduction==1)clip.z=clip.w>68.?clip.w-.0481:1.0015*clip.w-.1501;
      float depth=.5+.5*clip.z/clip.w;
      if(depth<0.||depth>1.)discard;
      gl_FragDepth=depth;
      bool positive=stepDir[axis]<0;
      if(uDebug==1){outColor=vec4(float(vLayer+1),float(slot),float(axis*2+int(positive)+1),255.)/255.;return;}
      if(uDebug==2){outColor=vec4(1.);return;}
      vec4 palette=texelFetch(uColors,ivec3(int(slot),0,vLayer),0);
      float shade=axis==0?(positive?.77:.73):axis==1?(positive?1.:.48):(positive?.85:.67);
      vec3 color=palette.rgb*shade;
      if(uProduction==1){
        float distanceToEye=length(p-uEye);
        int tag=int(floor(palette.a*255.+.5));
        if(uArtQuality==1&&tag>0&&tag<255&&distanceToEye<105.){
          vec3 dx=normalize(forward+right*((ndc.x+2./uViewport.z)/dot(right,right))+up*(ndc.y/dot(up,up)));
          vec3 dy=normalize(forward+right*(ndc.x/dot(right,right))+up*((ndc.y+2./uViewport.w)/dot(up,up)));
          if(tag==19){
            vec2 uv=veilreachRockUV(p);
            vec2 footprint=abs(rockPlaneUV(dx,axis,p[axis],uv)-uv)+abs(rockPlaneUV(dy,axis,p[axis],uv)-uv);
            color=veilreachDeepstoneArt(color,uv,max(footprint.x,footprint.y),distanceToEye);
          }else{
            vec2 uv=faceUV(p,axis,positive,tag);
            vec2 footprint=abs(planeUV(dx,axis,p[axis],positive,tag,uv)-uv)+abs(planeUV(dy,axis,p[axis],positive,tag,uv)-uv);
            bool repeatArt=tag<20;
            float nearby=repeatArt?1.-smoothstep(24.,50.,distanceToEye):0.;
            float artFilter=1.-smoothstep(mix(.035,.075,nearby),mix(.11,.26,nearby),max(footprint.x,footprint.y));
            float detail=(1.-smoothstep(25.,105.,distanceToEye))*artFilter;
            if(detail>0.)color=veilreachMaterialArt(color,repeatArt?fract(uv):uv,tag,detail);
          }
        }
        color=mix(color*uSkyLight,uFog,.88*smoothstep(55.,460.,distanceToEye));
      }
      outColor=vec4(color,1.);
      return;
    }
    priorSolid=slot!=0u;
    float nt=min(nextT.x,min(nextT.y,nextT.z));
    if(nt>=leave)discard;
    axis=nextT.x==nt?0:nextT.y==nt?1:2;
    for(int i=0;i<3;i++)if(nextT[i]==nt){c[i]+=stepDir[i];nextT[i]=(float(c[i])+float(d[i]>0.)-o[i])/d[i];}
    t=nt;
  }
  discard;
}`;

// Independent WebGL2 prototype. The caller owns render state and matrices.
// No shared terrain shader modifications. GPU allocations are transactional.
export function createVeilreachVolumeGpu(gl,{fixedCapacity=0}={}){
  if(!Number.isInteger(fixedCapacity)||fixedCapacity<0||fixedCapacity>VEILREACH_VOLUME_MAX_OWNERS)throw Error('invalid fixed volume capacity');
  const compile=(type,source)=>{
    const s=gl.createShader(type);if(!s)throw Error('native volume shader allocation');
    gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(log);}
    return s;
  };
  let vs,fs,program;
  try{
    vs=compile(gl.VERTEX_SHADER,VEILREACH_VOLUME_VERTEX_SHADER);fs=compile(gl.FRAGMENT_SHADER,VEILREACH_VOLUME_FRAGMENT_SHADER);
    program=gl.createProgram();if(!program)throw Error('native volume program allocation');
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  }catch(e){if(program)gl.deleteProgram(program);throw e;}
  finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
  const u=Object.fromEntries(['uOrigins','uCells','uColors','uVP','uEye','uViewport','uDebug','uLayerBase','uTightBounds','uProduction','uSkyLight','uFog','uArtQuality','uFastReject'].map(k=>[k,gl.getUniformLocation(program,k)]));
  let textures=[],count=0,bytes=0,allocated=0;
  let keys=[];
  const destroy=list=>{for(const t of list)gl.deleteTexture(t);};
  function upload(bank){
    const width=bank.paletteWidth??16;
    if(bank.count<1||bank.count>VEILREACH_VOLUME_MAX_OWNERS||![16,16+VEILREACH_VOLUME_RETAINED_RECTS].includes(width)||
      (fixedCapacity&&width!==16+VEILREACH_VOLUME_RETAINED_RECTS)||bank.bytes!==bank.count*(2048+width*4+16)||
      bank.cells.byteLength!==bank.count*2048||bank.colors.byteLength!==bank.count*width*4||bank.origins.byteLength!==bank.count*16)
      throw Error('invalid packed volume bank');
    if(fixedCapacity&&bank.count>fixedCapacity)throw Error('fixed volume capacity exceeded');
    const staged=[];
    const tex=(target,unit)=>{
      const t=gl.createTexture();if(!t)throw Error('native volume texture allocation');staged.push(t);
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,t);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    };
    const bind=(i,target)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(target,textures[i]);};
    if(fixedCapacity&&textures.length){
      bind(0,gl.TEXTURE_2D_ARRAY);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,0,16,128,bank.count,gl.RED_INTEGER,gl.UNSIGNED_BYTE,bank.cells);
      bind(1,gl.TEXTURE_2D_ARRAY);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,0,width,1,bank.count,gl.RGBA,gl.UNSIGNED_BYTE,bank.colors);
      bind(2,gl.TEXTURE_2D);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,1,bank.count,gl.RGBA_INTEGER,gl.INT,bank.origins);
      if(gl.getError()!==gl.NO_ERROR)throw Error('fixed volume update failed');
      count=bank.count;bytes=bank.bytes;keys=bank.keys.slice();return;
    }
    const capacity=fixedCapacity||bank.count;
    try{
      tex(gl.TEXTURE_2D_ARRAY,0);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.R8UI,16,128,capacity);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,0,16,128,bank.count,gl.RED_INTEGER,gl.UNSIGNED_BYTE,bank.cells);
      tex(gl.TEXTURE_2D_ARRAY,1);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,width,1,capacity);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,0,width,1,bank.count,gl.RGBA,gl.UNSIGNED_BYTE,bank.colors);
      tex(gl.TEXTURE_2D,2);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32I,1,capacity);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,1,bank.count,gl.RGBA_INTEGER,gl.INT,bank.origins);
      if(gl.getError()!==gl.NO_ERROR)throw Error('native volume texture upload failed');
    }catch(e){destroy(staged);throw e;}
    destroy(textures);textures=staged;count=bank.count;bytes=bank.bytes;allocated=capacity*(2048+width*4+16);keys=bank.keys.slice();
  }
  function draw(vp,eye,debug=0,masked=new Set(),tightBounds=true,appearance=null){
    if(!count)return;
    gl.useProgram(program);
    for(const [i,target] of [gl.TEXTURE_2D_ARRAY,gl.TEXTURE_2D_ARRAY,gl.TEXTURE_2D].entries()){
      gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(target,textures[i]);
    }
    gl.uniform1i(u.uCells,0);gl.uniform1i(u.uColors,1);gl.uniform1i(u.uOrigins,2);
    gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform3fv(u.uEye,eye);gl.uniform4f(u.uViewport,...gl.getParameter(gl.VIEWPORT));gl.uniform1i(u.uDebug,debug);gl.uniform1i(u.uTightBounds,tightBounds?1:0);
    const production=veilreachProductionAppearance(appearance);
    gl.uniform1i(u.uProduction,production?1:0);
    if(production){gl.uniform3fv(u.uSkyLight,production.skyLight);gl.uniform3fv(u.uFog,production.fog);gl.uniform1i(u.uArtQuality,production.artQuality);gl.uniform1i(u.uFastReject,Number(production.fastReject));}
    let calls=0,drawn=0;
    for(let i=0;i<count;){
      if(masked.has(keys[i])){i++;continue;}
      let end=i+1;while(end<count&&!masked.has(keys[end]))end++;
      gl.uniform1i(u.uLayerBase,i);gl.drawArraysInstanced(gl.TRIANGLES,0,6,end-i);
      calls++;drawn+=end-i;i=end;
    }
    return {calls,drawn};
  }
  return {upload,draw,clear(){count=bytes=0;keys=[];},allocatedBytes:()=>allocated,
    stats:()=>({count,bytes,triangleVertices:count*36}),dispose(){if(!gl.isContextLost()){if(gl.getParameter(gl.CURRENT_PROGRAM)===program)gl.useProgram(null);destroy(textures);gl.deleteProgram(program);}textures=[];count=bytes=allocated=0;keys=[];}};
}
