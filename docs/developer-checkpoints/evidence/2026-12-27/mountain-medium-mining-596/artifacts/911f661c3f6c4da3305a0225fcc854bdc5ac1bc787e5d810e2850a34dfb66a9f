// Source shape from the pinned Living Underworld interlayer candidate.
const ring=[];for(let x=-2;x<=2;x++)ring.push([x,-2]);
for(let z=-1;z<=2;z++)ring.push([2,z]);
for(let x=1;x>=-2;x--)ring.push([x,2]);
for(let z=1;z>=-1;z--)ring.push([-2,z]);
// Fixed new shape candidates from geometry-only offline enumeration.
// [lift, topGap, direction, rotation, stepIndices, ox, oz, driftBefore, delay]
export const DRIFTING_STAIR_SPECS=[
 [4,3,1,14,[2,7,10,14,15],0,1,false,0],
 [5,3,1,11,[1,2,3,5,10,11,15],0,1,true,2],
 [4,2,-1,3,[1,2,5,6,10,14],1,1,true,-2],
 [3,4,-1,12,[5,6,10,11,13,14,15],0,0,true,2],
 [5,2,1,9,[3,6,10,14,15],0,1,true,2],
 [5,3,-1,12,[1,2,5,9,13,14],1,1,true,-2],
 [4,4,-1,11,[2,5,9,11,13,14],0,0,true,1],
 [5,4,1,11,[3,6,7,10,14],0,0,true,0],
 [4,4,1,6,[2,3,7,10,14,15],0,1,false,-1],
 [4,4,-1,7,[2,5,6,11,13,14],1,-1,true,1],
 [4,4,-1,7,[1,5,6,11,13,15],1,0,true,2],
 [4,2,-1,5,[1,5,9,10,14],0,0,false,-2]
];
export function turnDriftingStairSpec(spec, quarterTurns){
 const [lift,top,dir,rot,raises,ox,oz,before,delay]=spec;
 const [dx,dz]=[[ox,oz],[-oz,ox],[-ox,-oz],[oz,-ox]][quarterTurns];
 const steps=quarterTurns*4;
 return [lift,top,dir,(rot+steps)%16,raises.map(index=>(index+steps)%16),dx,dz,before,delay];
}
export const DRIFTING_STAIR_QUARTER_TURNS=Object.freeze([1,2,3]);
export function driftingStairBody(lo,hi,spec){
 const [lift,top,dir,rot,raises,ox,oz,before,delay]=spec;
 let y=lo.y+lift,terminal=hi.y-top,firstTop=-1,route=[];
 const center=y=>{const t=(y-lo.y)/(hi.y-lo.y);return [Math.round(lo.x+(hi.x-lo.x)*t)+ox,Math.round(lo.z+(hi.z-lo.z)*t)+oz];};
 let [cx,cz]=center(y);
 for(let i=0;i<300;i++){
  const j=(rot+dir*i+16000)%16,nextY=y+Number(i>0&&raises.includes(j));
  if(nextY>terminal)break;
  const [x,z]=ring[j];
  if(i){
   const [px,pz]=ring[(j-dir+16)%16],dx=x-px,dz=z-pz,[tx,tz]=center(nextY+delay);
   if(dx&&(tx-cx)*dx>0||dz&&(tz-cz)*dz>0){
    if(before){cx+=dx;cz+=dz;route.push({x:cx+px,y,z:cz+pz});}
    else{route.push({x:cx+x,y:nextY,z:cz+z});cx+=dx;cz+=dz;}
   }
  }
  y=nextY;route.push({x:cx+x,y,z:cz+z});
  if(y===terminal){if(firstTop<0)firstTop=i;if(i-firstTop>=2)break;}
 }
 return route;
}
