// Cosmetic pitch only; canonical eye and gameplay actions are not modified.
const sameCell=(a,b)=>a==null&&b==null||Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&a.every((x,i)=>x===b[i]);
export function permitsRenderPitch({pitch,offset,maxPitch,clear,voxelPick,sceneryPick,furniturePick,creatureNear}={}){
 if(![pitch,offset,maxPitch].every(Number.isFinite)||Math.abs(offset)>Math.PI/360||Math.abs(pitch+offset)>maxPitch||[clear,voxelPick,sceneryPick,furniturePick,creatureNear].some(f=>typeof f!=='function'))return false;
 try{
  if(clear()!==true||creatureNear()!==false)return false;
  const next=pitch+offset;
  if(sceneryPick(pitch)||sceneryPick(next)||furniturePick(pitch)||furniturePick(next))return false;
  const a=voxelPick(pitch),b=voxelPick(next);
  return sameCell(a?.hit,b?.hit)&&sameCell(a?.adjacent,b?.adjacent);
 }catch{return false;}
}
