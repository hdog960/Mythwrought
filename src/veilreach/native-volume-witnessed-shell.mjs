// R22 owner-local shell successor. Derived from exact distance.mjs
// blob 83e05c10836709bb7989be4c48755bc25394a42c; shared source untouched.
// The normal shell is still tried first. This alternative is restricted to
// explicitly prioritized owners and subjected to the unchanged full hybrid
// edge/root/fidelity/partition/capacity gates.
import {BLOCK,voxelTerrainAppearance} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as G} from '../environment-ground.mjs';
import {runtimeSectionBounds,runtimeSectionForY,runtimeMeshKey} from '../world-height.mjs';
import {veilreachShellRectangles,veilreachCompactRow,VEILREACH_DISTANCE_OFFSET} from './distance.mjs';
const light=[[.73,.77],[.48,1],[.67,.85]];
const planes=[
  {axis:0,axes:[1,2]}, {axis:1,axes:[0,2]}, {axis:2,axes:[0,1]}
];
const leaves=new Set([BLOCK.LEAVES,G.coldNeedles,G.moonLeaves]);
const trunks=new Set([BLOCK.WOOD,G.aetherBark]);

function appearance(id){
  const value=voxelTerrainAppearance(id);
  return leaves.has(id)?{...value,tag:18}:trunks.has(id)?{...value,tag:4}:value;
}

function pushFace(vertices,axis,positive,plane,[u0,v0,u1,v1],id){
  const [u,v]=planes[axis].axes;
  const {rgb,tag}=appearance(id);
  const color=rgb.map(n=>n*light[axis][Number(positive)]);
  const indices=positive===(axis!==1)?[0,1,2,0,2,3]:[0,3,2,0,2,1];
  const corners=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
  for(const index of indices){
    const [a,b]=corners[index],position=[];
    position[axis]=plane;
    position[u]=a;
    position[v]=b;
    const [x,y,z]=position;
    // World-space geology keeps its continuous grain. Legacy block artwork
    // repeats the same local UV orientation as each physical cube face.
    const uv=tag>=40?[axis===0?z:x,axis===1?z:y]:
      axis===0?[positive?z:-z,y]:axis===1?[positive?-z:z,x]:[positive?-x:x,y];
    vertices.push(...position,...color,...uv,tag+VEILREACH_DISTANCE_OFFSET);
  }
}


function shellQuad(v,i){
  const p=v.slice(i,i+3),q=v.slice(i+9,i+12),r=v.slice(i+18,i+21);
  const a=q.map((n,j)=>n-p[j]),b=r.map((n,j)=>n-p[j]);
  const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const axis=n.findIndex(k=>k!==0);
  if(axis<0||n.some((k,j)=>j!==axis&&k!==0))return null;
  const positive=n[axis]>0,plane=p[axis],[u,w]=planes[axis].axes;
  const color=v.slice(i+3,i+6),material=v[i+8],tag=material-VEILREACH_DISTANCE_OFFSET;
  const rect=[Math.min(p[u],q[u],r[u]),Math.min(p[w],q[w],r[w]),Math.max(p[u],q[u],r[u]),Math.max(p[w],q[w],r[w])];
  if(![plane,...rect].every(Number.isSafeInteger)||rect[0]>=rect[2]||rect[1]>=rect[3])return null;
  const decoded={axis,positive,plane,rect,color,material,tag};
  const canonical=[];
  writeShellQuad(canonical,decoded,rect);
  if(canonical.some((n,j)=>n!==v[i+j]))return null;
  return decoded;
}
function writeShellQuad(out,{axis,positive,plane,color,material,tag},[u0,v0,u1,v1]){
  const [u,v]=planes[axis].axes,corners=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
  for(const j of positive===(axis!==1)?[0,1,2,0,2,3]:[0,3,2,0,2,1]){
    const p=[];p[axis]=plane;p[u]=corners[j][0];p[v]=corners[j][1];
    const [x,y,z]=p;
    const uv=tag>=40?[axis===0?z:x,axis===1?z:y]:
      axis===0?[positive?z:-z,y]:axis===1?[positive?-z:z,x]:[positive?-x:x,y];
    out.push(x,y,z,...color,...uv,material);
  }
}

// A local proof for a column whose complete contour is not closed.
// Two adjacent, unique, oppositely oriented events must agree on the
// occupancy of every required old collar cell. The solid style comes
// from the exact lower entering face, as in the original shell.
// Missing, conflicting, repeated, or one-sided evidence fails closed.
export function witnessVeilreachColumn(events,minY,maxY,side){
  const byY=new Map();
  for(const e of events){if(!byY.has(e.y))byY.set(e.y,[]);byY.get(e.y).push(e);}
  const levels=[...byY.keys()].sort((a,b)=>a-b),cells=[];
  for(let y=minY;y<=maxY;y++){
    if(!side&&y!==minY&&y!==maxY)continue;
    const lower=levels.findLast(v=>v<=y),upper=levels.find(v=>v>y);
    if(lower===undefined||upper===undefined)return {accepted:false,reason:'unbracketed',y};
    const a=byY.get(lower),b=byY.get(upper);
    if(a.length!==1||b.length!==1||Math.abs(a[0].delta)!==1||a[0].delta!==-b[0].delta)return {accepted:false,reason:'conflicting-bracket',y,lower,upper};
    const id=a[0].delta===1?a[0].id:0;
    if(a[0].delta===1&&(!Number.isInteger(id)||id<=0))return {accepted:false,reason:'missing-style',y};
    cells.push({y,id});
  }
  return {accepted:true,cells};
}


// Query a unit cell along each oriented axis. Incident faces prove the
// adjacent occupancy on their own. Remote faces only prove it when two
// unique, opposite bounds agree. Conflicting evidence never votes.
export function witnessVeilreachCell(lines,position){
  let found=null;
  for(let axis=0;axis<3;axis++){
    const events=lines[axis]??[],p=position[axis];
    const lower=events.filter(e=>e.plane<=p),upper=events.filter(e=>e.plane>p);
    const lo=lower.length?Math.max(...lower.map(e=>e.plane)):null,hi=upper.length?Math.min(...upper.map(e=>e.plane)):null;
    const A=lower.filter(e=>e.plane===lo),B=upper.filter(e=>e.plane===hi);
    const proposals=[];
    const add=(arr,occupied)=>{
      if(arr.length!==1)return false;
      const e=arr[0],solid=occupied(e);
      if(solid&&(!Number.isInteger(e.id)||e.id<=0))return false;
      proposals.push({solid,id:solid?e.id:0});return true;
    };
    if(lo===p&&!add(A,e=>!e.positive))return {accepted:false,reason:'duplicate-incident',axis};
    if(hi===p+1&&!add(B,e=>e.positive))return {accepted:false,reason:'duplicate-incident',axis};
    if(lo!==null&&hi!==null&&A.length===1&&B.length===1&&A[0].positive!==B[0].positive){
      if(!add(A,e=>!e.positive))return {accepted:false,reason:'missing-style',axis};
    }
    for(const proposal of proposals){
      if(found&&found.solid!==proposal.solid)return {accepted:false,reason:'conflicting-axis',axis};
      // Prefer the first literal source face style; occupancy must agree.
      if(!found)found=proposal;
    }
  }
  return found?{accepted:true,id:found.id}:{accepted:false,reason:'no-axis-witness'};
}

export function* prepareVeilreachWitnessedShell(terrain,cx,cz,previous,section,vertexLimit=36864,diagnostic={},local=true){
  const refuse=(reason,detail={})=>{Object.assign(diagnostic,{reason,...detail});return null;};
  diagnostic.reason='in-progress';diagnostic.localColumns=0;
  const old=previous.find(r=>r.section===section);
  if(!old)return refuse('missing-owner');
  const x0=cx*16,z0=cz*16,{minY,maxY}=runtimeSectionBounds(section);
  const lo=minY+1,hi=maxY,H=maxY-minY+1;
  if(hi<=lo)return refuse('section-height');
  const lower=[x0+1,lo,z0+1],upper=[x0+15,hi,z0+15];
  const inside=p=>p.every((v,i)=>v>=lower[i]&&v<upper[i]);
  const idx=(x,y,z)=>((x-x0)*16+z-z0)*H+y-minY;
  const cells=new Uint16Array(256*H),styles=[null],events=Array.from({length:256},()=>[]);
  const groups=new Map(),out=[],styleIds=new Map(),lines=[new Map(),new Map(),new Map()];
  const lineKey=(axis,p)=>planes[axis].axes.map(a=>p[a]).join(',');
  let axisEvents=0;
  let eventCount=0;
  const count=()=>out.length/9;
  const rockClass=n=>n===BLOCK.STONE||n===BLOCK.DEEPSTONE||n===G.slate||n===G.scree||n===G.gneiss;
  function styleFor(face){
    const rgb=face.color.map(n=>n/light[face.axis][Number(face.positive)]);
    const key=face.tag+'|'+rgb.join(',');
    if(!styleIds.has(key)){styleIds.set(key,styles.length);styles.push({rgb,tag:face.tag});}
    return styleIds.get(key);
  }
  // Read oriented horizontal faces across the entire old tile to recover
  // its boundary occupancy. Only retain the selected section's cell data.
  for(const {values:v} of previous){
    for(let i=0;i<v.length;i+=54){
      if(v[i+8]===516||v[i+8]===530)continue;
      const f=shellQuad(v,i);
      if(!f)return refuse('noncanonical-quad',{offset:i});
      const [a,b,c,d]=f.rect,id=styleFor(f);
      if(local==='axes'){
        const [u,w]=planes[f.axis].axes;
        // Only lines crossing the selected section's box are retained.
        const mins=[x0,minY,z0],maxs=[x0+16,maxY+1,z0+16];
        for(let U=Math.max(a,mins[u]);U<Math.min(c,maxs[u]);U++)for(let V=Math.max(b,mins[w]);V<Math.min(d,maxs[w]);V++){
          const p=[];p[u]=U;p[w]=V;const k=lineKey(f.axis,p);
          if(++axisEvents>32768)return refuse('axis-event-cap',{axisEvents});
          if(!lines[f.axis].has(k))lines[f.axis].set(k,[]);
          lines[f.axis].get(k).push({plane:f.plane,positive:f.positive,id});
        }
      }
      if(f.axis!==1)continue;
      for(let x=a;x<c;x++)for(let z=b;z<d;z++){
        if(x<x0||x>=x0+16||z<z0||z>=z0+16)return refuse('outside-tile',{x,z});
        if(++eventCount>16384)return refuse('event-cap',{eventCount});
        events[(x-x0)*16+z-z0].push({y:f.plane,delta:f.positive?-1:1,id});
      }
    }
    yield;
  }
  for(let x=0;x<16;x++)for(let z=0;z<16;z++){
    const list=events[x*16+z].sort((a,b)=>a.y-b.y||a.delta-b.delta);
    let depth=0,start=0,id=0,bad=null;
    const intervals=[];
    for(let i=0;i<list.length;){
      const y=list[i].y;let delta=0,style=0;
      while(i<list.length&&list[i].y===y){delta+=list[i].delta;if(list[i].delta>0)style=list[i].id;i++;}
      const next=depth+delta;
      if(next<0||next>1){bad={reason:'column-depth',y,depth,delta};break;}
      if(!depth&&next){start=y;id=style;}
      else if(depth&&!next)intervals.push({start,end:y,id});
      depth=next;
    }
    if(!bad&&depth)bad={reason:'column-open',depth};
    if(!bad){
      for(const interval of intervals)for(let h=Math.max(interval.start,minY);h<Math.min(interval.end,maxY+1);h++)cells[idx(x0+x,h,z0+z)]=interval.id;
      continue;
    }
    if(!local)return refuse(bad.reason,{x:x0+x,z:z0+z,...bad});
    // Only the old one-cell collar is read by the replacement. Every used
    // cell in an otherwise invalid column needs two agreeing oriented faces
    // bracketing it, with no event between. No guessed occupancy or style.
    if(local==='axes'){
      // Corners are never neighbors of the 14x14 interior. Neither are
      // vertical endpoints on the lateral collar. Prove only used cells.
      const side=(x===0||x===15)!==(z===0||z===15),interior=x>0&&x<15&&z>0&&z<15;
      if(side||interior){
        for(let y=minY;y<=maxY;y++){
          if(side?(y===minY||y===maxY):(y!==minY&&y!==maxY))continue;
          const p=[x0+x,y,z0+z],proof=witnessVeilreachCell(lines.map((m,axis)=>m.get(lineKey(axis,p))),p);
          if(!proof.accepted)return refuse('axis-'+proof.reason,{position:p,global:bad,proof,axisEvents});
          cells[idx(...p)]=proof.id;diagnostic.axisCells=(diagnostic.axisCells??0)+1;
        }
      }
      diagnostic.localColumns++;if(!diagnostic.firstGlobalFailure)diagnostic.firstGlobalFailure={x:x0+x,z:z0+z,...bad};
      continue;
    }
    const witness=witnessVeilreachColumn(list,minY,maxY,x===0||x===15||z===0||z===15);
    if(!witness.accepted)return refuse('local-'+witness.reason,{x:x0+x,z:z0+z,global:bad,witness});
    for(const {y,id} of witness.cells)cells[idx(x0+x,y,z0+z)]=id;
    diagnostic.localColumns++;
    if(!diagnostic.firstGlobalFailure)diagnostic.firstGlobalFailure={x:x0+x,z:z0+z,...bad};
  }
  // Separate native source ids from old collar style ids.
  const native=new Uint16Array(256*H);
  for(let x=lower[0];x<upper[0];x++){
    for(let z=lower[2];z<upper[2];z++){
      const span=terrain.rockSpan(x,z);
      if(!span)continue;
      for(let y=Math.max(lo,span.minY);y<Math.min(hi,span.maxY+1);y++)native[idx(x,y,z)]=terrain.rock(x,y,z);
    }
    if((x-x0)%3===0)yield;
  }
  const sample=p=>inside(p)?native[idx(...p)]:cells[idx(...p)];
  // Remove only old faces incident to the native patch. Split crossing
  // rectangles, retaining the exact color, UV, winding and owner outside.
  for(let i=0;i<old.values.length;i+=54){
    const v=old.values;
    if(v[i+8]===516||v[i+8]===530){out.push(...v.slice(i,i+54));continue;}
    const f=shellQuad(v,i);if(!f)return refuse('noncanonical-owner-quad',{offset:i});
    const {axis,plane,rect}=f,[u,w]=planes[axis].axes;
    if(plane<lower[axis]||plane>upper[axis]){out.push(...v.slice(i,i+54));continue;}
    const [a,b,c,d]=rect,A=Math.max(a,lower[u]),B=Math.max(b,lower[w]),C=Math.min(c,upper[u]),D=Math.min(d,upper[w]);
    if(A>=C||B>=D){out.push(...v.slice(i,i+54));continue;}
    for(const q of [[a,b,A,d],[C,b,c,d],[A,b,C,B],[A,D,C,d]])
      if(q[0]<q[2]&&q[1]<q[3])writeShellQuad(out,f,q);
    if(count()>vertexLimit)return refuse('retained-vertex-cap');
  }
  let rectCount=0;
  function add(p,axis,positive,id,collar){
    const [u,w]=planes[axis].axes,plane=p[axis]+Number(positive);
    // Deep-rock color is selected from native source at final face midpoint.
    const material=!collar&&axis!==1&&rockClass(id)?-1:id;
    const key=[axis,positive,plane,collar?1:0,material].join('|');
    if(!groups.has(key))groups.set(key,{axis,positive,plane,id:material,collar,rects:[]});
    groups.get(key).rects.push([p[u],p[w],p[u]+1,p[w]+1]);rectCount++;
  }
  for(let x=lower[0];x<upper[0];x++){
    for(let z=lower[2];z<upper[2];z++)for(let y=lo;y<hi;y++){
      const p=[x,y,z],id=sample(p);
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        const n=p.slice();n[axis]+=sign;const neighbor=sample(n);
        if(id&&!neighbor)add(p,axis,sign>0,id,false);
        else if(!id&&neighbor&&!inside(n))add(n,axis,sign<0,neighbor,true);
      }
    }
    if(rectCount>12288)return refuse('rectangle-cap',{rectCount});
    if((x-x0)%2===0)yield;
  }
  for(const {axis,positive,plane,id,collar,rects} of groups.values()){
    const merged=veilreachShellRectangles(rects);
    if(count()+merged.length*6>vertexLimit)return refuse('shell-vertex-cap',{vertices:count()+merged.length*6});
    for(const rect of merged){
      if(collar){
        const style=styles[id];if(!style)return refuse('missing-collar-style');
        writeShellQuad(out,{axis,positive,plane,color:style.rgb.map(n=>n*light[axis][Number(positive)]),
          material:style.tag+VEILREACH_DISTANCE_OFFSET,tag:style.tag},rect);
      }else{
        let material=id;
        if(id===-1){
          const [u,w]=planes[axis].axes,p=[];
          p[axis]=plane-Number(positive);p[u]=Math.floor((rect[0]+rect[2]-1)/2);p[w]=Math.floor((rect[1]+rect[3]-1)/2);
          material=sample(p);if(!rockClass(material))return refuse('rock-material');
        }
        pushFace(out,axis,positive,plane,rect,material);
      }
    }
  }
  if(!out.length||count()>vertexLimit)return refuse('empty-or-cap');
  diagnostic.reason='accepted';
  return {...veilreachCompactRow({...old,values:out}),nativeSectionShell:true};
}


// Exact source replacement patch. At the six cut planes, compare signed
// unit edge incidence of removed old faces and new native faces. This
// preserves the existing retained mesh's seam, including multiplicity.
// No inference of original collar occupancy is required.
export function veilreachPatchSeam(values,lower,upper,clip){
  const edges=new Map();
  const add=(a,b)=>{
    const axis=a.findIndex((v,i)=>v!==b[i]);if(axis<0)return;
    const sign=Math.sign(b[axis]-a[axis]),start=Math.min(a[axis],b[axis]),end=Math.max(a[axis],b[axis]);
    if(![...a,...b].every(Number.isSafeInteger)||a.some((v,i)=>i!==axis&&v!==b[i]))throw Error('invalid seam edge');
    if(![0,1,2].some(i=>i!==axis&&(a[i]===lower[i]||a[i]===upper[i])))return;
    const p=a.slice();for(let i=start;i<end;i++){p[axis]=i;const k=axis+'|'+p.join(',');const n=(edges.get(k)??0)+sign;if(n)edges.set(k,n);else edges.delete(k);}
  };
  for(let i=0;i<values.length;i+=54){
    if(values[i+8]===516||values[i+8]===530)continue;
    const f=shellQuad(values,i);if(!f)return null;
    const {axis,plane,rect,positive}=f,[u,w]=planes[axis].axes;
    if(plane<lower[axis]||plane>upper[axis])continue;
    const [a,b,c,d]=rect,A=Math.max(a,lower[u]),B=Math.max(b,lower[w]),C=Math.min(c,upper[u]),D=Math.min(d,upper[w]);
    if(A>=C||B>=D)continue;
    const corners=[[A,B],[C,B],[C,D],[A,D]].map(([a,b])=>{const p=[];p[axis]=plane;p[u]=a;p[w]=b;return p;});
    if(positive!==(axis!==1))corners.reverse();
    for(let j=0;j<4;j++)add(corners[j],corners[(j+1)%4]);
  }
  return edges;
}
export function* prepareVeilreachDirectPatch(terrain,cx,cz,previous,section,vertexLimit=36864,diagnostic={}){
  const refuse=(reason,extra={})=>{Object.assign(diagnostic,{reason,...extra});return null;};
  const old=previous.find(r=>r.section===section);if(!old)return refuse('missing-owner');
  const {minY,maxY}=runtimeSectionBounds(section),lower=[cx*16+1,minY+1,cz*16+1],upper=[cx*16+15,maxY,cz*16+15];
  const oldSeam=veilreachPatchSeam(old.values,lower,upper,true);if(!oldSeam)return refuse('noncanonical-old');
  const retained=[],native=[],groups=new Map();
  for(let i=0;i<old.values.length;i+=54){
    if(i%3456===0)yield;
    const v=old.values;if(v[i+8]===516||v[i+8]===530){retained.push(...v.slice(i,i+54));continue;}
    const f=shellQuad(v,i);if(!f)return refuse('noncanonical-old');
    const {axis,plane,rect}=f,[u,w]=planes[axis].axes;
    if(plane<lower[axis]||plane>upper[axis]){retained.push(...v.slice(i,i+54));continue;}
    const [a,b,c,d]=rect,A=Math.max(a,lower[u]),B=Math.max(b,lower[w]),C=Math.min(c,upper[u]),D=Math.min(d,upper[w]);
    if(A>=C||B>=D){retained.push(...v.slice(i,i+54));continue;}
    for(const q of [[a,b,A,d],[C,b,c,d],[A,b,C,B],[A,D,C,d]])if(q[0]<q[2]&&q[1]<q[3])writeShellQuad(retained,f,q);
  }
  const inside=p=>p.every((v,i)=>v>=lower[i]&&v<upper[i]);
  // Exactly one bounded 16^3 source window, no dense world allocation.
  const source=new Uint16Array(4096),origin=[cx*16,minY,cz*16],index=p=>((p[0]-origin[0])*16+p[2]-origin[2])*16+p[1]-origin[1];
  for(let x=0;x<16;x++){
    for(let z=0;z<16;z++){const span=terrain.rockSpan(origin[0]+x,origin[2]+z);if(!span)continue;
      for(let y=Math.max(minY,span.minY);y<=Math.min(maxY,span.maxY);y++)source[index([origin[0]+x,y,origin[2]+z])]=terrain.rock(origin[0]+x,y,origin[2]+z);}
    yield;
  }
  let unitFaces=0;
  const add=(p,axis,positive,id)=>{const [u,w]=planes[axis].axes,plane=p[axis]+Number(positive),k=[axis,positive,plane,id].join('|');
    if(!groups.has(k))groups.set(k,{axis,positive,plane,id,rects:[]});groups.get(k).rects.push([p[u],p[w],p[u]+1,p[w]+1]);unitFaces++;};
  for(let x=lower[0];x<upper[0];x++){
    for(let z=lower[2];z<upper[2];z++)for(let y=lower[1];y<upper[1];y++){
      const p=[x,y,z],id=source[index(p)];
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        const n=p.slice();n[axis]+=sign;const neighbor=source[index(n)];
        if(id&&!neighbor)add(p,axis,sign>0,id);
        else if(!id&&neighbor&&!inside(n))add(n,axis,sign<0,neighbor);
      }
    }
    if(unitFaces>12288)return refuse('rectangle-cap',{unitFaces});yield;
  }
  for(const {axis,positive,plane,id,rects} of groups.values()){
    const merged=veilreachShellRectangles(rects);
    for(const rect of merged)pushFace(native,axis,positive,plane,rect,id);
    if((native.length+retained.length)/9>vertexLimit)return refuse('vertex-cap');yield;
  }
  const nextSeam=veilreachPatchSeam(native,lower,upper,false);
  if(!nextSeam)return refuse('noncanonical-native');
  let missing=0,extra=0;
  for(const [k,v] of oldSeam)if(nextSeam.get(k)!==v)missing++;
  for(const [k,v] of nextSeam)if(oldSeam.get(k)!==v)extra++;
  Object.assign(diagnostic,{oldSeam:oldSeam.size,newSeam:nextSeam.size,missing,extra,unitFaces});
  if(missing||extra)return refuse('seam-mismatch');
  if(!native.length)return refuse('empty-native');
  diagnostic.reason='accepted';return {...veilreachCompactRow({...old,values:retained.concat(native)}),nativeSectionShell:true};
}

// Solve a bounded oriented unit-face plane. Internal edge equations fix
// every coefficient up to one constant. Native inside occupancy limits
// each cell to zero or its one physically consistent face direction.
// A unique solution is mandatory; no arbitrary filling of unknown space.
export function solveVeilreachSeamPlane(width,height,edgeU,edgeV,allowed){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>64||height>64||allowed.length!==width*height)return null;
  const at=(u,v)=>u*height+v,base=new Int16Array(width*height);
  for(let u=0;u<width;u++)for(let v=0;v<height;v++){
    if(u)base[at(u,v)]=base[at(u-1,v)]-edgeV(u,v);
    else if(v)base[at(u,v)]=base[at(u,v-1)]+edgeU(u,v);
    if(v&&base[at(u,v)]-base[at(u,v-1)]!==edgeU(u,v))return null;
  }
  let answer=null;
  for(const shift of [0,-1,1]){
    const result=Array.from(base,n=>n+shift);
    if(result.some((n,i)=>n!==0&&n!==allowed[i]))continue;
    if(answer)return null;answer=result;
  }
  return answer;
}
function unitEdgeKey(axis,p){return axis+'|'+p.join(',');}
function edgeDifference(a,b){
  const m=new Map(a);for(const [k,v] of b){const n=(m.get(k)??0)-v;if(n)m.set(k,n);else m.delete(k);}return m;
}
// Construct a native exact interior, keeping the existing visual collar.
// Unlike the R23 direct patch, solve the *difference* between the native
// interior and the old cut boundary on each of the six cut planes.
// The original outer faces and vegetation remain exact. Only the derived
// transition faces are proxy geometry, never physical authority.
export function* prepareVeilreachClosedPatch(terrain,cx,cz,previous,section,vertexLimit=36864,diagnostic={}){
  const refuse=(reason,extra={})=>{Object.assign(diagnostic,{reason,...extra});return null;};
  const old=previous.find(r=>r.section===section);if(!old)return refuse('missing-owner');
  const {minY,maxY}=runtimeSectionBounds(section),lower=[cx*16+1,minY+1,cz*16+1],upper=[cx*16+15,maxY,cz*16+15];
  const oldSeam=veilreachPatchSeam(old.values,lower,upper,true);if(!oldSeam)return refuse('noncanonical-old');
  const retained=[],interior=[],transition=[],groups=new Map(),oldFaces=[];
  for(let i=0;i<old.values.length;i+=54){
    if(i%3456===0)yield;const v=old.values;
    if(v[i+8]===516||v[i+8]===530){retained.push(...v.slice(i,i+54));continue;}
    const f=shellQuad(v,i);if(!f)return refuse('noncanonical-old');oldFaces.push(f);
    const {axis,plane,rect}=f,[u,w]=planes[axis].axes;
    if(plane<lower[axis]||plane>upper[axis]){retained.push(...v.slice(i,i+54));continue;}
    const [a,b,c,d]=rect,A=Math.max(a,lower[u]),B=Math.max(b,lower[w]),C=Math.min(c,upper[u]),D=Math.min(d,upper[w]);
    if(A>=C||B>=D){retained.push(...v.slice(i,i+54));continue;}
    for(const q of [[a,b,A,d],[C,b,c,d],[A,b,C,B],[A,D,C,d]])if(q[0]<q[2]&&q[1]<q[3])writeShellQuad(retained,f,q);
  }
  const inside=p=>p.every((v,i)=>v>=lower[i]&&v<upper[i]);
  const source=new Uint16Array(4096),origin=[cx*16,minY,cz*16],index=p=>((p[0]-origin[0])*16+p[2]-origin[2])*16+p[1]-origin[1];
  for(let x=0;x<16;x++){
    for(let z=0;z<16;z++){const span=terrain.rockSpan(origin[0]+x,origin[2]+z);if(!span)continue;
      for(let y=Math.max(minY,span.minY);y<=Math.min(maxY,span.maxY);y++)source[index([origin[0]+x,y,origin[2]+z])]=terrain.rock(origin[0]+x,y,origin[2]+z);}
    yield;
  }
  let unitFaces=0;
  const add=(p,axis,positive,id)=>{const [u,w]=planes[axis].axes,plane=p[axis]+Number(positive),k=[axis,positive,plane,id].join('|');
    if(!groups.has(k))groups.set(k,{axis,positive,plane,id,rects:[]});groups.get(k).rects.push([p[u],p[w],p[u]+1,p[w]+1]);unitFaces++;};
  for(let x=lower[0];x<upper[0];x++){
    for(let z=lower[2];z<upper[2];z++)for(let y=lower[1];y<upper[1];y++){
      const p=[x,y,z],id=source[index(p)];if(!id)continue;
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        const n=p.slice();n[axis]+=sign;if(inside(n)&&!source[index(n)])add(p,axis,sign>0,id);
      }
    }
    if(unitFaces>12288)return refuse('rectangle-cap',{unitFaces});yield;
  }
  for(const {axis,positive,plane,id,rects} of groups.values()){
    for(const rect of veilreachShellRectangles(rects))pushFace(interior,axis,positive,plane,rect,id);
    if((interior.length+retained.length)/9>vertexLimit)return refuse('vertex-cap');yield;
  }
  const interiorSeam=veilreachPatchSeam(interior,lower,upper,false);if(!interiorSeam)return refuse('noncanonical-native');
  const delta=edgeDifference(oldSeam,interiorSeam),planesSolved=[];
  for(let axis=0;axis<3;axis++)for(const high of [false,true]){
    const [u,w]=planes[axis].axes,plane=high?upper[axis]:lower[axis],width=upper[u]-lower[u],height=upper[w]-lower[w];
    const point=(a,b)=>{const p=[];p[axis]=plane;p[u]=lower[u]+a;p[w]=lower[w]+b;return p;};
    const allowed=[],materials=[];
    for(let a=0;a<width;a++)for(let b=0;b<height;b++){
      const p=point(a,b);if(high)p[axis]--;
      const id=source[index(p)],normal=id?(high?1:-1):(high?-1:1);
      allowed.push(normal*(axis===1?-1:1));materials.push(id);
    }
    const solved=solveVeilreachSeamPlane(width,height,(a,b)=>delta.get(unitEdgeKey(u,point(a,b)))??0,(a,b)=>delta.get(unitEdgeKey(w,point(a,b)))??0,allowed);
    if(!solved)return refuse('plane-unsolved',{axis,high,planesSolved,oldSeam:oldSeam.size,interiorSeam:interiorSeam.size});
    let faces=0;
    for(let a=0;a<width;a++)for(let b=0;b<height;b++){
      const i=a*height+b,sign=solved[i];if(!sign)continue;
      const positive=sign*(axis===1?-1:1)>0,rect=[lower[u]+a,lower[w]+b,lower[u]+a+1,lower[w]+b+1];
      if(materials[i])pushFace(transition,axis,positive,plane,rect,materials[i]);
      else {
        // Use a literal existing proxy style facing the same occupied
        // side on this cut plane, or a genuine adjacent source material.
        // No guessed material when neither witness exists.
        const p=point(a,b);if(!high)p[axis]--;const id=source[index(p)];
        const f=oldFaces.find(f=>f.axis===axis&&f.positive===positive&&f.plane===plane&&f.rect[0]<=rect[0]&&f.rect[1]<=rect[1]&&f.rect[2]>=rect[2]&&f.rect[3]>=rect[3]);
        if(f)writeShellQuad(transition,f,rect);else if(id)pushFace(transition,axis,positive,plane,rect,id);else return refuse('transition-style',{axis,high,position:p,planesSolved});
      }
      faces++;
    }
    planesSolved.push({axis,high,faces});yield;
  }
  const patch=interior.concat(transition),nextSeam=veilreachPatchSeam(patch,lower,upper,false);
  if(!nextSeam)return refuse('noncanonical-transition');
  const remaining=edgeDifference(oldSeam,nextSeam);
  Object.assign(diagnostic,{oldSeam:oldSeam.size,newSeam:nextSeam.size,remaining:remaining.size,unitFaces,planesSolved});
  if(remaining.size)return refuse('global-seam-mismatch');
  if((patch.length+retained.length)/9>vertexLimit)return refuse('vertex-cap');
  if(!patch.length)return refuse('empty-native');
  diagnostic.reason='accepted';return {...veilreachCompactRow({...old,values:retained.concat(patch)}),nativeSectionShell:true};
}

// Rectangular group of existing owners, with one unchanged exterior collar.
// Source geometry crosses internal owner planes without artificial cuts.
// No new owners; no missing rectangle cells; cap the entire working box.
export function veilreachConnectedBounds(rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>8)return null;
  const xs=rows.map(r=>r.cx),zs=rows.map(r=>r.cz),ys=rows.map(r=>r.section);
  if([...xs,...zs,...ys].some(n=>!Number.isSafeInteger(n))||Math.min(...ys)<1)return null;
  const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs),e=Math.min(...ys),f=Math.max(...ys);
  if(b-a>1||d-c>1||f-e>1||(b-a+1)*(d-c+1)*(f-e+1)!==rows.length)return null;
  const keys=new Set(rows.map(r=>r.key));
  if(keys.size!==rows.length)return null;
  for(let x=a;x<=b;x++)for(let z=c;z<=d;z++)for(let y=e;y<=f;y++)if(!keys.has(runtimeMeshKey(x,z,y)))return null;
  return {origin:[a*16,runtimeSectionBounds(e).minY,c*16],end:[(b+1)*16,runtimeSectionBounds(f).maxY+1,(d+1)*16]};
}
// Every signed plane solution satisfying local equations; global seam
// equations select the unique compatible combination, including corners.
export function veilreachSeamPlaneOptions(width,height,edgeU,edgeV,allowed){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>32||height>32||allowed.length!==width*height)return [];
  const at=(u,v)=>u*height+v,base=new Int16Array(width*height);
  for(let u=0;u<width;u++)for(let v=0;v<height;v++){
    if(u)base[at(u,v)]=base[at(u-1,v)]-edgeV(u,v);
    else if(v)base[at(u,v)]=base[at(u,v-1)]+edgeU(u,v);
    if(v&&base[at(u,v)]-base[at(u,v-1)]!==edgeU(u,v))return [];
  }
  return [0,-1,1].map(shift=>Array.from(base,n=>n+shift)).filter(result=>result.every((n,i)=>n===0||n===allowed[i]));
}
function planeEdgeMap(axis,plane,lower,upper,coeff){
  const [u,w]=planes[axis].axes,width=upper[u]-lower[u],height=upper[w]-lower[w],out=new Map();
  const add=(a,b,k,sign)=>{const p=[];p[axis]=plane;p[u]=lower[u]+a;p[w]=lower[w]+b;const key=unitEdgeKey(k,p),n=(out.get(key)??0)+sign;if(n)out.set(key,n);else out.delete(key);};
  for(let a=0;a<width;a++)for(let b=0;b<height;b++){
    const n=coeff[a*height+b];if(!n)continue;
    add(a,b,u,n);add(a+1,b,w,n);add(a,b+1,u,-n);add(a,b,w,-n);
  }
  return out;
}
export function chooseVeilreachGlobalSeam(options,delta){
  if(options.length!==6||options.some(p=>!p.length||p.length>2))return null;
  let solution=null,ambiguous=false,checked=0;
  function visit(i,remaining,chosen){
    if(i===options.length){checked++;if(remaining.size)return;if(solution)ambiguous=true;else solution=chosen.slice();return;}
    for(const opt of options[i]){if(ambiguous)break;visit(i+1,edgeDifference(remaining,opt.edges),[...chosen,opt]);}
  }
  visit(0,delta,[]);return ambiguous||!solution?null:{solution,checked};
}
export function* prepareVeilreachConnectedPatch(terrain,rows,vertexLimit=36864,diagnostic={}){
  const refuse=(reason,extra={})=>{Object.assign(diagnostic,{reason,...extra});return null;};
  const bounds=veilreachConnectedBounds(rows);if(!bounds)return refuse('invalid-connected-group');
  const {origin,end}=bounds,lower=origin.map(n=>n+1),upper=end.map(n=>n-1),dims=end.map((n,i)=>n-origin[i]);
  const [W,H,D]=dims;if(W*H*D>32768||dims.some(n=>n<3||n>32))return refuse('source-cap');
  const keys=new Map(rows.map(r=>[r.key,{...r,values:[]}]));
  const inside=p=>p.every((v,i)=>v>=lower[i]&&v<upper[i]);
  const inBox=p=>p.every((v,i)=>v>=origin[i]&&v<end[i]);
  const index=p=>((p[0]-origin[0])*D+p[2]-origin[2])*H+p[1]-origin[1];
  const owner=p=>keys.get(runtimeMeshKey(Math.floor(p[0]/16),Math.floor(p[2]/16),runtimeSectionForY(p[1])));
  const oldSeam=new Map(),oldFaces=[],groups=new Map(),source=new Uint16Array(W*H*D);
  let retainedVertices=0,unitFaces=0;
  const combine=(target,src)=>{for(const [k,v] of src){const n=(target.get(k)??0)+v;if(n)target.set(k,n);else target.delete(k);}};
  for(const row of rows){
    const seam=veilreachPatchSeam(row.values,lower,upper,true);if(!seam)return refuse('noncanonical-old');combine(oldSeam,seam);
    const out=keys.get(row.key).values;
    for(let i=0;i<row.values.length;i+=54){
      if(i%3456===0)yield;
      const v=row.values;
      if(v[i+8]===516||v[i+8]===530){out.push(...v.slice(i,i+54));continue;}
      const f=shellQuad(v,i);if(!f)return refuse('noncanonical-old');
      oldFaces.push(f);
      const {axis,plane,rect}=f,[u,w]=planes[axis].axes;
      if(plane<lower[axis]||plane>upper[axis]){out.push(...v.slice(i,i+54));continue;}
      const [a,b,c,d]=rect,A=Math.max(a,lower[u]),B=Math.max(b,lower[w]),C=Math.min(c,upper[u]),E=Math.min(d,upper[w]);
      if(A>=C||B>=E){out.push(...v.slice(i,i+54));continue;}
      for(const q of [[a,b,A,d],[C,b,c,d],[A,b,C,B],[A,E,C,d]])if(q[0]<q[2]&&q[1]<q[3])writeShellQuad(out,f,q);
    }
    retainedVertices+=out.length/9;
  }
  for(let x=origin[0];x<end[0];x++){
    for(let z=origin[2];z<end[2];z++){const span=terrain.rockSpan(x,z);if(!span)continue;
      for(let y=Math.max(origin[1],span.minY);y<=Math.min(end[1]-1,span.maxY);y++)source[index([x,y,z])]=terrain.rock(x,y,z);}
    yield;
  }
  const at=p=>inBox(p)?source[index(p)]:0;
  const add=(p,axis,positive,id,style=null)=>{
    const row=owner(p);if(!row)throw Error('connected owner missing');
    const [u,w]=planes[axis].axes,plane=p[axis]+Number(positive),k=[row.key,axis,positive,plane,id,style?style.color.join(','):''].join('|');
    if(!groups.has(k))groups.set(k,{row,axis,positive,plane,id,style,rects:[]});
    groups.get(k).rects.push([p[u],p[w],p[u]+1,p[w]+1]);unitFaces++;
  };
  for(let x=lower[0];x<upper[0];x++){
    for(let z=lower[2];z<upper[2];z++)for(let y=lower[1];y<upper[1];y++){
      const p=[x,y,z],id=at(p);if(!id)continue;
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        const n=p.slice();n[axis]+=sign;if(inside(n)&&!at(n))add(p,axis,sign>0,id);
      }
    }
    if(unitFaces>24576)return refuse('rectangle-cap',{unitFaces});yield;
  }
  const interiorSeam=new Map();
  let builtVertices=0;
  function* emit(){
    for(const {row,axis,positive,plane,id,style,rects} of groups.values()){
      const values=[];
      for(const rect of veilreachShellRectangles(rects)){
        if(style){const color=style.color.map(n=>n/light[style.axis][Number(style.positive)]*light[axis][Number(positive)]);
          writeShellQuad(values,{axis,positive,plane,color,material:style.material,tag:style.tag},rect);}
        else pushFace(values,axis,positive,plane,rect,id);
      }
      builtVertices+=values.length/9;if(builtVertices+retainedVertices>vertexLimit)return false;
      const seam=veilreachPatchSeam(values,lower,upper,false);if(!seam)return false;combine(interiorSeam,seam);
      row.values.push(...values);yield;
    }
    groups.clear();return true;
  }
  if(!(yield* emit()))return refuse('interior-cap');
  const delta=edgeDifference(oldSeam,interiorSeam),options=[],planeInfo=[];
  for(let axis=0;axis<3;axis++)for(const high of [false,true]){
    const [u,w]=planes[axis].axes,plane=high?upper[axis]:lower[axis],width=upper[u]-lower[u],height=upper[w]-lower[w];
    const point=(a,b)=>{const p=[];p[axis]=plane;p[u]=lower[u]+a;p[w]=lower[w]+b;return p;};
    const allowed=[];
    for(let a=0;a<width;a++)for(let b=0;b<height;b++){
      const p=point(a,b);if(high)p[axis]--;const id=at(p),normal=id?(high?1:-1):(high?-1:1);allowed.push(normal*(axis===1?-1:1));
    }
    const candidates=veilreachSeamPlaneOptions(width,height,(a,b)=>delta.get(unitEdgeKey(u,point(a,b)))??0,(a,b)=>delta.get(unitEdgeKey(w,point(a,b)))??0,allowed);
    if(!candidates.length)return refuse('plane-unsolved',{axis,high,planeInfo,oldSeam:oldSeam.size,interiorSeam:interiorSeam.size});
    planeInfo.push({axis,high,options:candidates.length});
    options.push(candidates.map(coeff=>({axis,high,plane,width,height,coeff,edges:planeEdgeMap(axis,plane,lower,upper,coeff)})));yield;
  }
  const global=chooseVeilreachGlobalSeam(options,delta);if(!global)return refuse('global-seam-unsolved',{planeInfo});
  let transitions=0,sourceStyles=0,proxyStyles=0;
  for(const {axis,high,plane,width,height,coeff} of global.solution){
    const [u,w]=planes[axis].axes;
    for(let a=0;a<width;a++)for(let b=0;b<height;b++){
      const sign=coeff[a*height+b];if(!sign)continue;
      const positive=sign*(axis===1?-1:1)>0,p=[];p[axis]=plane-Number(positive);p[u]=lower[u]+a;p[w]=lower[w]+b;
      const id=at(p);
      if(id){add(p,axis,positive,id);sourceStyles++;}
      else {
        // The global seam equations prove a proxy transition face, not
        // source occupancy. Recover its appearance from a literal old
        // face touching the same occupied-side column, never invent an id.
        const candidates=oldFaces.filter(f=>{
          const [U,V]=planes[f.axis].axes;
          return p[U]>=f.rect[0]&&p[U]<f.rect[2]&&p[V]>=f.rect[1]&&p[V]<f.rect[3]&&Math.abs(f.plane-p[f.axis])<=16;
        }).sort((a,b)=>Math.abs(a.plane-p[a.axis])-Math.abs(b.plane-p[b.axis]));
        if(!candidates.length)return refuse('transition-style',{position:p,planeInfo});
        add(p,axis,positive,candidates[0].material,candidates[0]);proxyStyles++;
      }
      transitions++;
    }
    yield;
  }
  if(!(yield* emit()))return refuse('transition-cap');
  const remaining=edgeDifference(oldSeam,interiorSeam);
  if(remaining.size)return refuse('global-seam-mismatch',{remaining:remaining.size});
  const result=rows.map(r=>({...veilreachCompactRow(keys.get(r.key)),nativeSectionShell:true,connectedNative:true}));
  if(result.some(r=>!r.values.length))return refuse('empty-owner');
  Object.assign(diagnostic,{reason:'accepted',owners:result.length,sourceBytes:source.byteLength,unitFaces,transitions,sourceStyles,proxyStyles,globalChecked:global.checked,oldSeam:oldSeam.size,newSeam:interiorSeam.size});
  return result;
}
