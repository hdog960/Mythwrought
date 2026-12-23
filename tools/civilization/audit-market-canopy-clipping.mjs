import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {PACK4_FURNISHING_ASSETS} from '../../src/block-packs/pack-4/furnishings.mjs';

const output=process.argv[2];
assert.ok(output,'Pass a fresh original canopy clipping report path');
const [asset]=PACK4_FURNISHING_ASSETS.filter(row=>row.roster===62);
assert.equal(asset.parts.length,19);
assert.ok(asset.parts.every(({bounds})=>bounds.every(value=>Math.abs(value*1000-Math.round(value*1000))<1e-8)));
const parts=asset.parts.map(({bounds,material})=>({bounds:bounds.map(value=>Math.round(value*1000)),material}));
const rows=[];
function measureRectangle([minU,minV,maxU,maxV],covers){
  const width=maxU-minU,height=maxV-minV;
  const uCoordinates=[...new Set([minU,maxU,...covers.flatMap(cover=>[cover[0],cover[2]])])].sort((a,b)=>a-b);
  const vCoordinates=[...new Set([minV,maxV,...covers.flatMap(cover=>[cover[1],cover[3]])])].sort((a,b)=>a-b);
  let covered=0;
  for(let ui=1;ui<uCoordinates.length;ui++)for(let vi=1;vi<vCoordinates.length;vi++){
    const [fromU,toU]=uCoordinates.slice(ui-1,ui+1),[fromV,toV]=vCoordinates.slice(vi-1,vi+1);
    if(covers.some(([a,b,c,d])=>a<=fromU&&c>=toU&&b<=fromV&&d>=toV))covered+=(toU-fromU)*(toV-fromV);
  }
  return {area:width*height,covered};
}
for(const [part,{bounds,material}] of parts.entries())for(const axis of [0,1,2])for(const side of [-1,1]){
  const [u,v]=[0,1,2].filter(candidate=>candidate!==axis);
  const face=bounds[axis+(side===1?3:0)];
  const original=[bounds[u],bounds[v],bounds[u+3],bounds[v+3]];
  const covers=parts.flatMap(({bounds:other},index)=>{
    if(index===part)return [];
    if(side===1?other[axis]>face||other[axis+3]<=face:other[axis]>=face||other[axis+3]<face)return [];
    const hit=[Math.max(original[0],other[u]),Math.max(original[1],other[v]),
      Math.min(original[2],other[u+3]),Math.min(original[3],other[v+3])];
    return hit[2]>hit[0]&&hit[3]>hit[1]?[hit]:[];
  });
  rows.push({part,material,axis,side,face,original,covers,...measureRectangle(original,covers)});
}
const whole=rows.filter(row=>row.covered===row.area).length;
const partial=rows.filter(row=>row.covered>0&&row.covered<row.area).length;
const untouched=rows.length-whole-partial;
assert.equal(rows.length*6,684);
const originalBestSectionVertices=17100,sectionLimit=12000;
const largestOriginalSection=originalBestSectionVertices/(rows.length*6);
assert.ok(Number.isInteger(largestOriginalSection));
const groups=new Map();
for(const row of rows.filter(row=>row.covered<row.area)){
  const key=[row.axis,row.side,row.face,row.material].join('/');
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(row);
}
const contains=([a,b,c,d],u,v)=>a<u&&u<c&&b<v&&v<d;
function polygonBound(faces){
  const all=faces.flatMap(({original,covers})=>[original,...covers]);
  const axis=index=>[...new Set(all.flatMap(rect=>[rect[index],rect[index+2]]))].sort((a,b)=>a-b);
  const x=axis(0),y=axis(1),width=x.length-1,height=y.length-1;
  const visible=Array.from({length:height},(_,line)=>Array.from({length:width},(_,col)=>{
    const u=(x[col]+x[col+1])/2,v=(y[line]+y[line+1])/2;
    return faces.some(({original,covers})=>contains(original,u,v)&&!covers.some(rect=>contains(rect,u,v)));
  }));
  const seen=new Set(),components=[];
  const key=(a,b)=>b*width+a;
  for(let line=0;line<height;line++)for(let col=0;col<width;col++){
    if(!visible[line][col]||seen.has(key(col,line)))continue;
    const queue=[[col,line]],owned=new Set([key(col,line)]);
    seen.add(key(col,line));
    for(const [x0,y0] of queue)for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
      const a=x0+dx,b=y0+dy;
      if(!visible[b]?.[a]||seen.has(key(a,b)))continue;
      seen.add(key(a,b));
      owned.add(key(a,b));
      queue.push([a,b]);
    }
    const position=(a,b)=>a>=0&&a<width&&b>=0&&b<height&&owned.has(key(a,b));
    let vertices=0;
    // Each rectilinear boundary turn needs a vertex. Two opposite quadrants
    // count two corners even when they meet at the same grid point.
    for(let line=0;line<=height;line++)for(let col=0;col<=width;col++){
      const quadrants=[[col-1,line-1],[col,line-1],[col,line],[col-1,line]].map(([a,b])=>position(a,b));
      const count=quadrants.filter(Boolean).length;
      if(count===1||count===3)vertices++;
      else if(count===2&&quadrants[0]===quadrants[2])vertices+=2;
    }
    assert.ok(vertices>=4&&vertices%2===0);
    components.push({vertices,trianglesWithoutAnyHoleCost:vertices-2});
  }
  return components;
}
const planes=[...groups].map(([key,faces])=>({key,components:polygonBound(faces)}));
const geometricTriangleFloor=planes.flatMap(({components})=>components).reduce((n,{trianglesWithoutAnyHoleCost})=>n+trianglesWithoutAnyHoleCost,0);
const report={asset:asset.key,parts:parts.length,samplePrecision:'Source coordinates are exact at 0.001 in the authored canopy',
  exactFaceCoverage:{whole,partial,untouched},
  pureDeletionBound:{fullyHiddenOnly:largestOriginalSection*(rows.length-whole)*6,
    hypotheticallyDeleteEveryPartlyCoveredFace:largestOriginalSection*untouched*6,sectionLimit},
  exactClippedOpaqueSurface:{distinctMaterialPlanes:planes.length,componentCount:planes.flatMap(({components})=>components).length,
    geometricTriangleFloor,submittedVertexFloorFor25:geometricTriangleFloor*3*largestOriginalSection,
    assumption:'Use triangles contained in the exact exposed union, merge coplanar parts by source material, and omit the extra triangles needed for holes. This bound is for clipping geometry, not for GPU occlusion or analytic masks.'},planes};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,planes:undefined}));
