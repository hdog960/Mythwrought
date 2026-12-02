// Review-only detached side panel. Never allocates a block or changes a cell.
const eps=1e-9;
export const overlaps=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-eps&&a[i+3]>b[i]+eps);
// Exact continuous translation of an axis-aligned body via expanded obstacle.
export function crossesBox(p,q,b,{radius=.3,height=1.72}={}){
 const lo=[b[0]-radius,b[1]-height,b[2]-radius],hi=[b[3]+radius,b[4],b[5]+radius];let enter=0,exit=1;
 for(let i=0;i<3;i++){const d=q[i]-p[i];if(Math.abs(d)<eps){if(p[i]<=lo[i]+eps||p[i]>=hi[i]-eps)return false;continue;}let a=(lo[i]-p[i])/d,c=(hi[i]-p[i])/d;if(a>c)[a,c]=[c,a];enter=Math.max(enter,a);exit=Math.min(exit,c);if(enter>=exit-eps)return false;}return exit>0&&enter<1;
}
export function reviewSidePanel({foot,target,readBoxes,protectedAt,experimental=false}={}){
 if(experimental!==true||!Array.isArray(foot)||!Array.isArray(target)||foot.length!==3||target.length!==3||![...foot,...target].every(Number.isSafeInteger)||typeof readBoxes!=='function'||typeof protectedAt!=='function')return {reason:'boundary'};
 const [x,y,z]=foot,[u,v,w]=target,dx=u-x,dz=w-z;
 if(y!==v||Math.abs(dx)+Math.abs(dz)!==1||protectedAt(u,w)||y+2>110)return {reason:'boundary'};
 const support=readBoxes(x,y-1,z);if(!support.some(a=>a.solid&&a.box.every((n,i)=>n===[x,y-1,z,x+1,y,z+1][i])))return {reason:'support'};
 // Exact positive side-face contact with existing full cube, panel extends
 // outside walk cell. Contact does not establish real structural load rating.
 const box=[u,y-.25,w,u+1,y+1.25,w+1],thickness=1/16;
 if(dx===1)box[3]=u+thickness;else if(dx===-1)box[0]=u+1-thickness;
 if(dz===1)box[5]=w+thickness;else if(dz===-1)box[2]=w+1-thickness;
 let comparisons=0;
 for(let xx=Math.floor(box[0]);xx<=Math.floor(box[3]-eps);xx++)for(let yy=Math.floor(box[1]);yy<=Math.floor(box[4]-eps);yy++)for(let zz=Math.floor(box[2]);zz<=Math.floor(box[5]-eps);zz++)for(const a of readBoxes(xx,yy,zz)){comparisons++;if(overlaps(box,a.box))return {reason:'existing-geometry',material:a.material,comparisons};}
 return {reason:'review-only',box,foot,target,contactArea:.25,comparisons,writeAuthorized:false,loadQualified:false};
}
