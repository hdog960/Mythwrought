// Builder 7 isolated exact producer audit; does not certify native integration or structural loads.
export function qualifyStargrovePhysical(b,w,f,cube){
 const k=a=>a.join(","),turn={north:0,east:1,south:2,west:3},by=new Map(b.cells.map(c=>[k(c.at),c])),data=new Map(),issues=[],counts={live:0,pack4:0,states:0,previewTriangles:0,collisionBoxes:0,selectionBoxes:0,neighborPairs:0,bodyPairs:0,mounts:0,windowEdgeContacts:0};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),over=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>1e-8),world=(box,at)=>box.map((v,i)=>v+at[i%3]);
 for(const c of b.cells){let shape;
 if(c.asset.startsWith("live:")){shape={collision:cube.FULL_CUBE.boxes,selection:cube.FULL_CUBE.boxes};counts.live++;}
 else {const r=turn[c.facing],isWindow=c.asset==="pack4:030",id=isWindow?159:c.asset==="pack4:058"?171:c.asset==="pack4:059"?172:null;if(id===null||r===undefined)throw Error("unsupported physical asset "+c.asset);
 const producer=isWindow?w:f;const get=isWindow?w.windowShape:f.furnishingShape,save=isWindow?w.windowSaveState:f.furnishingSaveState,restore=isWindow?w.restoreWindowSaveState:f.restoreFurnishingSaveState,preview=isWindow?w.windowPreviewMesh:f.furnishingPreviewMesh;
 shape=get(id,r);const state=restore(JSON.parse(JSON.stringify(save(id,r))));if(!eq(state,{id,rotation:r})||!eq(get(state.id,state.rotation),shape))throw Error("producer restore mismatch");counts.states++;
 const mesh=preview(id,r);for(const arr of [mesh.opaque,mesh.translucent]){if(arr.length%(mesh.stride*3))throw Error("mesh stride");counts.previewTriangles+=arr.length/(mesh.stride*3);for(let i=0;i<arr.length;i+=mesh.stride)if([arr[i],arr[i+1],arr[i+2]].some(x=>x< -1e-6||x>1+1e-6))throw Error("mesh escapes cell");}
 counts.pack4++;const offset=isWindow?w.windowMountOffset(id,r):f.furnishingMountOffset(id,r);if(offset){counts.mounts++;const backing=by.get(k(c.at.map((v,i)=>v+offset[i])));if(!backing?.asset.startsWith("live:"))issues.push({kind:"missing floor or wall mount",at:c.at,asset:c.asset});}
 if(isWindow){const [x,y,z]=c.at,axis=r%2?2:0;for(const sign of [-1,1]){const p=[x,y,z];p[axis]+=sign;const other=by.get(k(p));counts.windowEdgeContacts++;if(!other||!(other.asset.startsWith("live:")||other.role==="window"))issues.push({kind:"window side backing absent",at:c.at,side:sign});}}
 }
 for(const a of [...shape.collision,...shape.selection])if(a.some(v=>!Number.isFinite(v)||v<0||v>1)||[0,1,2].some(i=>a[i]>=a[i+3]))throw Error("producer invalid box");
 counts.collisionBoxes+=shape.collision.length;counts.selectionBoxes+=shape.selection.length;data.set(k(c.at),shape);
 }
 for(const c of b.cells){if(c.asset.startsWith("live:"))continue;const A=data.get(k(c.at)).collision.map(q=>world(q,c.at));for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dy&&!dz)continue;const at=[c.at[0]+dx,c.at[1]+dy,c.at[2]+dz],other=data.get(k(at));if(!other)continue;for(const a of A)for(const q of other.collision){counts.neighborPairs++;if(over(a,world(q,at)))issues.push({kind:"producer neighbor overlap",at:c.at,other:at});}}}
 for(const n of b.navigation){const [x,y,z]=n.at,q=[x+.2,y,z+.2,x+.8,y+1.78,z+.8];for(let h=y;h<=y+1;h++){const at=[x,h,z],shape=data.get(k(at));if(!shape)continue;for(const box of shape.collision){counts.bodyPairs++;if(over(q,world(box,at)))issues.push({kind:"body overlap",at:n.at,other:at});}}}
 return {id:b.id,cells:b.cells.length,nav:b.navigation.length,counts,issues,scope:"exact Pack4 producer geometry plus legacy full-cube contract; local geometric body and neighbor checks only; door closure and native load/runtime not qualified",nativeApproved:false};
}
