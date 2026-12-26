// Planning only. Test the complete area of the foremost face of each
// authored column/height, including recessed wings. Never infer draw credit.
import assert from 'node:assert/strict';
import {sourceOwnerKeys} from './civ-prestige-visual-views.mjs';

// 932 x 520 landscape runner. Exclude both 18vw grips and the bezels.
// Every observed frame is checked again using its own projection.
export const shopAspect=596/459;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);

export function storeFrontage(world,rows,door){
  const owners=sourceOwnerKeys(rows);
  const [axis,sign]={north:[2,1],south:[2,-1],west:[0,1],east:[0,-1]}[door.facing];
  const width=2-axis,sill=door.at[1],source=new Set(),layers=new Map();
  const xyz=(u,y,d)=>axis===2?[u,y,d]:[d,y,u];
  function face(u,y,d){
    if(!layers.has(y))layers.set(y,new Map());
    const line=layers.get(y);
    if(!line.has(u)||sign*(d-line.get(u))<0)line.set(u,d);
  }
  for(const {at} of rows){
    source.add(at.join());
    if(at[1]>=sill)face(at[width],at[1],at[axis]);
  }
  assert(layers.size,'No authored shop elevation');
  // Cover empty door leaves too. The backing wall may sit much farther in.
  for(const entry of door.entries??[door]){
    if(entry.facing===door.facing)for(const h of [0,1])face(entry.at[width],entry.at[1]+h,entry.at[axis]);
  }
  const panels=[];
  for(const [y,line] of layers){
    for(const u of [...line.keys()].sort((a,b)=>a-b)){
      const d=line.get(u),p=panels.at(-1);
      if(p&&p.y===y&&p.d===d&&p.hi===u)p.hi++;
      else panels.push({lo:u,hi:u+1,y,d});
    }
  }
  const left=Math.min(...panels.map(p=>p.lo)),right=Math.max(...panels.map(p=>p.hi));
  const top=Math.max(...layers.keys())+1;
  const span={axis:width,min:left,max:right,sill,top,panels:panels.length};
  const middle=(left+right)/2,center=door.at[width]+.5;
  const target=xyz(Math.abs(middle-center)>1.5?middle:center,
    top-sill>8?(sill+top)/2:sill+1.8,door.at[axis]+.5);
  const cache=new Map();
  function obstacle(at){
    const key=at.join();
    if(source.has(key))return false;
    if(!cache.has(key)){
      const [x,y,z]=at;
      // Conservative full cells. Empty space inside the plot is still tested.
      const block=world.get(x,y,z);
      assert(Number.isSafeInteger(block),'Unknown foreground voxel');
      cache.set(key,block|| (world.manual14Layer?.get(at)?'manual14':
        world.pack5Layer?.cell(at)?'pack5':world.pack3Runtime?.get(at)?'pack3':false));
    }
    return cache.get(key);
  }

  function inspect(camera,selected=panels){
    const {eye,forward,right:across,up,tan,aspect}=camera;
    assert([eye,forward,across,up].every(point)&&[tan,aspect].every(v=>Number.isFinite(v)&&v>0),'Invalid facade camera');
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const panel of selected){
      const {lo,hi,y,d}=panel,depth=d+(sign<0?1:0);
      if((depth-eye[axis])*sign<=0)return {reason:'behind-facade',panel};
      let high=-Infinity,side=-Infinity;
      for(const u of [lo,hi])for(const h of [y,y+1]){
        const corner=xyz(u,h,depth),v=corner.map((n,i)=>n-eye[i]);
        const w=dot(v,forward)*tan;
        const x=dot(v,across)/(w*aspect),vertical=dot(v,up)/w;
        if(!(w>0&&Math.abs(x)<=.96&&Math.abs(vertical)<=.96))
          return {reason:'clipped-facade',corner,x,vertical};
        high=Math.max(high,vertical);side=Math.max(side,x);
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,vertical);maxY=Math.max(maxY,vertical);
      }
      // Stock minimap occupies the top right 92 x 92 CSS pixels.
      if(side>.68&&high>.59)return {reason:'map-over-facade',panel};
    }
    for(const panel of selected){
      const {lo,hi,y,d}=panel,delta=d+(sign<0?1:0)-eye[axis];
      const a=eye[width],b=eye[1];
      // Sweep the entire eye-to-face cone through each intervening voxel
      // slab. The near/far bounds overestimate coverage between grid planes,
      // so even a thin ridge between two center rays cannot slip through.
      for(let k=Math.floor(eye[axis]);k!==d;k+=sign){
        const t=Math.max(0,(k+(sign<0?1:0)-eye[axis])/delta);
        const end=Math.min(1,(k+(sign>0?1:0)-eye[axis])/delta);
        const x0=Math.floor(a+Math.min(t*(lo-a),end*(lo-a))+1e-8);
        const x1=Math.ceil(a+Math.max(t*(hi-a),end*(hi-a))-1e-8);
        const y0=Math.floor(b+Math.min(t*(y-b),end*(y-b))+1e-8);
        const y1=Math.ceil(b+Math.max(t*(y+1-b),end*(y+1-b))-1e-8);
        for(let h=y0;h<y1;h++)for(let u=x0;u<x1;u++){
          const at=xyz(u,h,k),block=obstacle(at);
          if(block)return {reason:'foreground-obstruction',at,block,panel};
        }
      }
    }
    return {reason:'clear',minX,maxX,minY,maxY,panels:selected.length};
  }
  const units=panels.flatMap(p=>Array.from({length:p.hi-p.lo},(_,i)=>({...p,lo:p.lo+i,hi:p.lo+i+1})));return {target,span,owners,inspect,units};
}

// Called only after the unmodified four-frame pose, health and owner judge.
export function inspectFrontBurst(inspect,samples){
  assert.equal(samples.length,4);
  const checked=[];
  for(const {frame} of samples){
    const result=inspect(frame.camera);
    if(result.reason!=='clear')return {...result,frame:frame.frame};
    checked.push({frame:frame.frame,...result});
  }
  return {reason:'clear',checked};
}
