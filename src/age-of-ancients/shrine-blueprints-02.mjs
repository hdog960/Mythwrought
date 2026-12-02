// AS2 original source plans; legacy BLOCK ids 3,4,5,8, not mounted. Foundation layer requires actual terrain admission.
function buildSecondShrines(){
 const rows=[
 ["arcanist","The Split Spire","mountain",[0,1,1],[0,1,10],[-4,1,3]],
 ["harvester","The Seedvault Terraces","surface",[5,1,-4],[-7,1,9],[-5,1,1]],
 ["prospector","The Veinward Galleries","underground",[0,1,-10],[0,1,8],[5,1,-4]],
 ["fortune","The Gilded Crescent","surface",[0,1,-5],[0,1,8],[7,1,2]]
 ];
 return Object.freeze(rows.map(([slug,name,site,statue,entry,equipment])=>{
 const m=new Map(), floor=new Set(),k=(x,y,z)=>[x,y,z].join(","),f=(x,z)=>[x,z].join(",");
 const put=(x,y,z,mat)=>m.set(k(x,y,z),[x,y,z,mat]);
 const rect=(a,b,c,d,fn)=>{for(let x=a;x<=b;x++)for(let z=c;z<=d;z++)fn(x,z)};
 const slab=(a,b,c,d,mat=3)=>rect(a,b,c,d,(x,z)=>{floor.add(f(x,z));put(x,0,z,mat);put(x,-1,z,8)});
 const pillar=(x,z,h,mat=8)=>{if(!floor.has(f(x,z)))throw Error("no foundation");for(let y=1;y<=h;y++)put(x,y,z,mat)};
 const rim=(h,mat,skip)=>{for(const p of floor){const [x,z]=p.split(",").map(Number);if(!skip(x,z)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!floor.has(f(x+dx,z+dz))))pillar(x,z,h,mat)}};
 if(slug==="arcanist"){
  slab(-2,2,-8,10,8);slab(-7,-3,-6,5);slab(3,7,-3,6);
  rim(2,3,(x,z)=>z===10&&Math.abs(x)<=1);
  for(const [x,z,h] of [[-6,-5,9],[-4,-5,7],[-6,-3,7],[6,-2,11],[4,-2,8],[6,0,8],[-2,-6,4],[2,-6,4]]){pillar(x,z,h,8);put(x,h+1,z,5)}
  for(const x of [-2,2]){pillar(x,-1,5,4);put(x,6,-1,5)}
  for(let x=-1;x<=1;x++)put(x,5,-1,4);
 }else if(slug==="harvester"){
  slab(-9,-3,-1,9);slab(-4,2,-5,5,8);slab(1,8,-8,-1);slab(3,8,0,2);
  rim(1,8,(x,z)=>z===9&&x>=-8&&x<=-6);
  for(const [x,z] of [[-8,5],[-4,5],[-1,-4],[1,-4],[3,-7],[7,-7],[7,1]]){pillar(x,z,4,4);put(x,5,z,5)}
  for(let x=-7;x<=-5;x++)put(x,4,5,4);
  for(let x=4;x<=6;x++)put(x,4,-7,4);
  for(const [x,z] of [[-8,3],[-8,2],[-8,1],[2,-6],[3,-6],[7,-3]])pillar(x,z,1,4);
 }else if(slug==="prospector"){
  slab(-2,2,-12,8,8);slab(-8,-3,-7,-2);slab(3,8,-7,-2);slab(-5,5,2,5);
  rim(3,8,(x,z)=>z===8&&Math.abs(x)<=1);
  for(const z of [-9,-5,-1,3]){for(const x of [-2,2])pillar(x,z,4,8);for(let x=-1;x<=1;x++)put(x,4,z,3)}
  for(const [x,z] of [[-7,-6],[-7,-3],[7,-6],[7,-3]]){pillar(x,z,3,8);put(x,4,z,5)}
 }else{
  rect(-10,10,-8,8,(x,z)=>{const r=x*x+z*z;if(r<=112&&r>=25&&z<=5||Math.abs(x)<=2&&z>=4&&z<=8||Math.abs(x)<=2&&z>=-6&&z<=-2||z===-3&&Math.abs(x)<=4)slab(x,x,z,z)});
  slab(-2,2,-3,5); // central causeway joins crescent to statue niche
  rim(1,8,(x,z)=>z===8&&Math.abs(x)<=1||z===-3&&Math.abs(x)<=4);
  for(const [x,z] of [[-8,0],[8,0],[-6,-5],[6,-5],[-3,-8],[3,-8]]){pillar(x,z,5,3);put(x,6,z,5)}
  for(const x of [-2,2])pillar(x,-6,3,8);
 }
 const [ex,,ez]=equipment;for(let x=ex-1;x<=ex+1;x++)for(let z=ez-1;z<=ez+1;z++){if(!floor.has(f(x,z)))throw Error("pad outside "+slug+" "+f(x,z));for(let y=1;y<=3;y++)m.delete(k(x,y,z))}
 const [sx,,sz]=statue;for(let y=1;y<=3;y++)m.delete(k(sx,y,sz));
 return Object.freeze({slug,name,site,statue,entry,equipment,shrineId:"ancients:shrine:"+slug,statueId:"ancients:statue:"+slug,statuePlacement:"reserved-unmounted",cells:Object.freeze([...m.values()].sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[0]-b[0]).map(Object.freeze)),footprintCells:floor.size});
 }));
}
export const secondShrines=buildSecondShrines();
export function groundedAudit(d){
 const key=(x,y,z)=>[x,y,z].join(","),m=new Set(d.cells.map(c=>key(...c.slice(0,3)))),min=Math.min(...d.cells.map(c=>c[1])),max=Math.max(...d.cells.map(c=>c[1])),dist=new Map(),bad=[];let direct=0,span=0,checks=0;
 for(let y=min;y<=max;y++){
  const q=[];for(const [x,Y,z] of d.cells){if(Y!==y)continue;const k=key(x,y,z);if(y===min||dist.has(key(x,y-1,z))){dist.set(k,0);q.push([x,z]);direct++}}
  for(let i=0;i<q.length;i++){const [x,z]=q[i],n=dist.get(key(x,y,z));if(n>=2)continue;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=key(X,y,Z);if(m.has(k)&&!dist.has(k)){dist.set(k,n+1);q.push([X,Z]);span++}}}
  for(const [x,Y,z] of d.cells)if(Y===y){checks++;if(!dist.has(key(x,y,z)))bad.push([x,y,z])}
 }return {direct,span,bad,checks};
}
export function geometrySignature(cells){let keys=[];for(let t=0;t<8;t++){const a=cells.map(([x,y,z])=>{if(t>=4)x=-x;for(let i=0;i<t%4;i++)[x,z]=[-z,x];return [x,y,z]});const low=[0,1,2].map(i=>Math.min(...a.map(p=>p[i])));keys.push(a.map(p=>p.map((v,i)=>v-low[i]).join(",")).sort().join(";"))}return keys.sort()[0]}
