// Builder 7 S19 isolated mesh/targeting witness. No engine registration or native approval.
export function qualifyStargroveSurfaceABI(blueprint,producer,states,cube){
 const eps=1e-6,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),near=(a,b)=>Math.abs(a-b)<eps,key=a=>a.join(",");
 if(blueprint.cells.length!==34892||blueprint.navigation.length!==9642||states.length!==89)throw Error("wrong cohort");
 const cells=new Map(blueprint.cells.map(c=>[key(c.at),c])),counts={states:0,triangles:0,vertices:0,faceAreas:0,rayHits:0,edgeRayMisses:0,placementRefusals:0,selectionBoxes:0,collisionBoxes:0,lateralNeighborFaces:0,solidLateralFaces:0,unresolvedLateralFaces:0},rows=[];
 for(const s of states){
  const restored=producer.restore(JSON.parse(JSON.stringify(s))),shape=producer.shape(restored),preview=producer.preview(restored),v=preview.liner.opaque;
  if(!eq(restored,s)||!eq(producer.save(s.at),s)||shape.nativeMountApproved||preview.nativeMountApproved||preview.liner.stride!==10||v.length!==720||preview.liner.translucent.length!==0)throw Error("invalid isolated ABI");
  if(!cube.validateShape({boxes:shape.selection})||!cube.validateShape({boxes:shape.collision})||!eq(shape.selection.slice(-2),s.liners)||!eq(shape.collision.slice(-2),s.liners))throw Error("descriptor mismatch");
  counts.states++;counts.selectionBoxes+=shape.selection.length;counts.collisionBoxes+=shape.collision.length;
  const get=(x,y,z)=>x===0&&y===0&&z===0?{boxes:shape.selection}:null;
  for(let i=0;i<2;i++){
   const box=s.liners[i],area=new Map();
   for(let j=0;j<12;j++){
    const off=(i*12+j)*30,a=Array.from(v.slice(off,off+3)),b=Array.from(v.slice(off+10,off+13)),c=Array.from(v.slice(off+20,off+23)),n=Array.from(v.slice(off+3,off+6)),axes=n.map((x,k)=>Math.abs(x)>.5?k:-1).filter(k=>k>=0);
    if(axes.length!==1||Math.abs(n[axes[0]])!==1)throw Error("bad normal");
    const axis=axes[0],side=n[axis]>0?1:0,face=axis+":"+side,u=b.map((x,k)=>x-a[k]),w=c.map((x,k)=>x-a[k]),cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    if(cross.reduce((sum,x,k)=>sum+x*n[k],0)<=0)throw Error("wrong winding");
    for(let q=0;q<3;q++){const z=Array.from(v.slice(off+10*q,off+10*q+10));if(!z.every(Number.isFinite)||!near(z[axis],box[axis+3*side])||z.slice(0,3).some((x,k)=>x<box[k]-eps||x>box[k+3]+eps)||!eq(z.slice(3,6),n)||z[9]!==1)throw Error("vertex outside exact liner");counts.vertices++;}
    area.set(face,(area.get(face)||0)+Math.hypot(...cross)/2);counts.triangles++;
   }
   for(let axis=0;axis<3;axis++)for(let side=0;side<2;side++){const expect=[0,1,2].filter(k=>k!==axis).reduce((q,k)=>q*(box[k+3]-box[k]),1);if(!near(area.get(axis+":"+side),expect))throw Error("face area mismatch");counts.faceAreas++;}
   const axis=(box[3]-box[0])<(box[5]-box[2])?0:2;
   for(const side of [-1,1]){
    const start=box.slice(0,3).map((x,k)=>(x+box[k+3])/2),dir=[0,0,0];start[axis]=side<0?-.25:1.25;dir[axis]=-side;
    const expect=side<0?box[axis]+.25:1.25-box[axis+3],hit=cube.raycastShapes(start,dir,get,2);
    if(!hit||!near(hit.distance,expect)||hit.normal[axis]!==side)throw Error("selection ray missed liner");counts.rayHits++;
   }
   if(cube.canPlaceShape({boxes:[box]},[0,0,0],()=>({boxes:shape.collision})))throw Error("overlap admitted");counts.placementRefusals++;
  }
  const axis=(s.liners[0][3]-s.liners[0][0])>(s.liners[0][5]-s.liners[0][2])?0:2,normal=axis===0?2:0,lateral=[];
  for(const side of [-1,1]){
   const at=[...s.at];at[axis]+=side;const c=cells.get(key(at)),solid=!!c&&c.asset.startsWith("live:")&&["wall","column","beam","partition"].includes(c.role);
   counts.lateralNeighborFaces++;if(solid)counts.solidLateralFaces++;else counts.unresolvedLateralFaces++;
   const start=[.5,.5,.5],dir=[0,0,0];start[axis]=side<0?.001:.999;start[normal]=-.25;dir[normal]=1;
   const clear=!cube.raycastShapes(start,dir,get,2);if(clear)counts.edgeRayMisses++;
   lateral.push({side,at,neighbor:c?{asset:c.asset,role:c.role}:null,solidCoordinate:solid,inset:side<0?s.liners[0][axis]:1-s.liners[0][axis+3],edgeRayClear:clear});
  }
  rows.push({at:s.at,rotation:s.rotation,lateral});
 }
 return {counts,rows,nativeApproved:false,loadApproved:false,weatherApproved:false,scope:"Actual isolated producer winding, face area, selection ray and placement tests; lateral coordinate and edge-ray witness, not enclosure closure."};
}
