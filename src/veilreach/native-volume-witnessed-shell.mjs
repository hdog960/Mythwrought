// R22 owner-local shell successor. Derived from exact distance.mjs
// blob 83e05c10836709bb7989be4c48755bc25394a42c; shared source untouched.
// The normal shell is still tried first. This alternative is restricted to
// explicitly prioritized owners and subjected to the unchanged full hybrid
// edge/root/fidelity/partition/capacity gates.
import {BLOCK,voxelTerrainAppearance} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as G} from '../environment-ground.mjs';
import {runtimeSectionBounds} from '../world-height.mjs';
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
  const groups=new Map(),out=[],styleIds=new Map();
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
      if(f.axis!==1)continue;
      const [a,b,c,d]=f.rect,id=styleFor(f);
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

