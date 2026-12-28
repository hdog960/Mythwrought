import assert from 'node:assert/strict';
// Read-only nomination: one shared measured stock scan; separate exact source windows.
// No authority or biome allowance. Stock landmark index incorporates generated surface halo.
export function prefixMask(size, at) { assert(Number.isSafeInteger(size)&&size>0);
 const stride=size+1,table=new Uint32Array(stride*stride);
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){const i=(z+1)*stride+x+1;table[i]=table[i-1]+table[i-stride]-table[i-stride-1]+Number(Boolean(at(x,z)));}
 return table;
}
function assertTerrainContract(terrain,contract){
 const {size,stride,startX,startZ,missing}=terrain;const setback=contract.setbacks??1;
 assert(Number.isSafeInteger(size)&&size>0&&stride===size+1&&Number.isSafeInteger(startX)&&Number.isSafeInteger(startZ)&&missing?.length===stride*stride,'Invalid terrain stride or dimensions');
 assert(contract.dimensions?.length===3&&contract.dimensions.every(n=>Number.isSafeInteger(n)&&n>0)&&Number.isSafeInteger(setback)&&setback>=0,'Invalid contract dimensions or margin');
}
export function selectMeasuredSpatialWindows({terrain,contract,ranked,index,occupied,biomeAt,inRegion,biome,basePick,priorCenters=[],max=3}){
 assert(Number.isInteger(max)&&max>=1&&max<=3);
 assertTerrainContract(terrain,contract); assert(index&&index.marks?.length===terrain.stride*terrain.stride&&typeof index.sum==="function"&&terrain.top?.length===terrain.size*terrain.size,"Invalid landmark or bearing index");
 const {size,startX,startZ}=terrain,[W,,D]=contract.dimensions,margin=(contract.setbacks??1)+1;
 const own=prefixMask(size,(x,z)=>occupied(startX+x,startZ+z));
 const wrong=prefixMask(size,(x,z)=>!inRegion(startX+x,startZ+z)||biomeAt(startX+x,startZ+z)!==biome);
 const count=(m,l,t,r,b)=>index.sum(m,l,t,r,b);
 const spacing=Math.max(W,D)+2*margin,denied={old:0,spacing:0,landmark:0,owner:0,biome:0,bearing:0,road:0};
 const chosen=[];
 for(const p of ranked?.poses??[]){
  assert(p.center?.length===3&&p.center.every(Number.isSafeInteger)&&[0,1,2,3].includes(p.turns),"Invalid ranked pose"); const [cx,base,cz]=p.center,[w,d]=p.turns%2?[D,W]:[W,D],x=cx-Math.floor(w/2),z=cz-Math.floor(d/2),u=x-startX,v=z-startZ,l=u-margin,t=v-margin,r=u+w+margin,b=v+d+margin;
  if(priorCenters.some(([a,c])=>Math.max(Math.abs(a-cx),Math.abs(c-cz))<spacing)){denied.old++;continue;}
  if(chosen.some(q=>Math.max(Math.abs(q.center[0]-cx),Math.abs(q.center[1]-cz))<spacing)){denied.spacing++;continue;}
  if(l<0||t<0||r>size||b>size||count(index.marks,l,t,r,b)){denied.landmark++;continue;}
  if(count(own,l,t,r,b)){denied.owner++;continue;}
  if(count(wrong,l,t,r,b)){denied.biome++;continue;}
  if(count(terrain.missing,u-1,v-1,u+w+1,v+d+1)){denied.bearing++;continue;}
  const h=basePick({x,z,width:w,depth:d,preferredBaseY:base,permitSparse:false});
  if(!h||h.unknown!==0||!Number.isSafeInteger(h.baseY)||!Number.isFinite(h.maxCut)||!Number.isFinite(h.maxFill)||h.maxCut<0||h.maxCut>5||h.maxFill<0||h.maxFill>10){denied.bearing++;continue;}
  if(!Number.isFinite(p.road)||p.road<0){denied.road++;continue;}
  // Explicit exact nine-cell entrance course, no missing bearing or landmark/foreign/biome read.
  const course=[];let bad=false;
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]],faces=['north','east','south','west'];
  for(const e of contract.entrances){
   const [a,,c]=e.at,turn=p.turns,rot=[[a,c],[D-1-c,a],[W-1-a,D-1-c],[c,W-1-a]][turn],f=faces.indexOf(e.facing);
   assert(f>=0);const [dx,dz]=dirs[(f+turn)%4];
   for(let i=1;i<=9;i++){const A=x+rot[0]+dx*i,B=z+rot[1]+dz*i,U=A-startX,V=B-startZ;
    if(U<0||V<0||U>=size||V>=size||[index.marks,own,wrong,terrain.missing].some(m=>count(m,U,V,U+1,V+1))){bad=true;break;}
    course.push([A,terrain.top[V*size+U],B]);
   }
  }
  if(bad){denied.road++;continue;}
  chosen.push({origin:[x,h.baseY,z],center:[cx,cz],turns:p.turns,measured:h,advisoryRoad:p.road,course,actualNativeRoadAndGroveProofRequired:true,placementAuthority:false});
  if(chosen.length===max)break;
 }
 return {chosen,denied,rankedCount:ranked?.poses?.length??0,placementAuthority:false,biomeAllowance:0};
}
/** Reject-only before stock rank truncates candidates. No authorizations. */
export function completeCoreNegativePredicate(terrain,contract,priorCenters=[]){ assertTerrainContract(terrain,contract);
 const {startX,startZ,stride:S,size,missing:M}=terrain,[W,,D]=contract.dimensions,spacing=Math.max(W,D)+2*((contract.setbacks??1)+1),rejected={old:0,missingCore:0};
 const screenPose=({origin:[x,y,z],turns})=>{assert([x,y,z].every(Number.isSafeInteger)&&[0,1,2,3].includes(turns),"Invalid stock pose");const [w,d]=turns%2?[D,W]:[W,D],u=x-startX,v=z-startZ,l=u-1,t=v-1,r=u+w+1,b=v+d+1;
  if(priorCenters.some(([cx,cz])=>Math.max(Math.abs(x+Math.floor(w/2)-cx),Math.abs(z+Math.floor(d/2)-cz))<spacing)){rejected.old++;return true;}
  if(l<0||t<0||r>size||b>size||M[b*S+r]-M[b*S+l]-M[t*S+r]+M[t*S+l]){rejected.missingCore++;return true;}
  return false;
 };
 return {screenPose,rejected};
}
