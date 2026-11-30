import {rotateShape,validateShape,FULL_CUBE} from '../voxel-shape-interactions.mjs';
// Isolated transformed source geometry for released raycaster. No runtime registration.
export function worldGeometry(row,turn=0,offset=[0,0,0],blocker=null){
 const {plan,asset}=row;if(!Number.isInteger(turn)||turn<0||turn>3||!offset.every(Number.isSafeInteger))throw TypeError("invalid local transform");
 const cell=p=>{let [x,y,z]=p;for(let i=0;i<turn;i++)[x,z]=[-z-1,x];return [x+offset[0],y+offset[1],z+offset[2]]};
 const point=p=>{let [x,y,z]=p;for(let i=0;i<turn;i++)[x,z]=[-z,x];return [x+offset[0],y+offset[1],z+offset[2]]};
 const key=p=>p.join(","),solid=new Set(plan.cells.map(c=>key(cell(c.slice(0,3))))),statue=cell(plan.statue),shape=rotateShape({boxes:asset.collisionBoxes},turn);
 if(!validateShape(shape)||solid.has(key(statue)))throw Error("invalid statue source");
 return {statue,point,getShape:(x,y,z)=>{const k=key([x,y,z]);return k===key(statue)?shape:solid.has(k)||(blocker&&k===key(blocker))?FULL_CUBE:null}};
}
