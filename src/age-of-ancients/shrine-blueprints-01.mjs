// AS2 original shrine blueprints; material IDs from released src/voxel.mjs BLOCK (STONE=3,WOOD=4,CRYSTAL=5,DEEPSTONE=8). No natural generation or builder quota admission.
function buildShrines(){
 const designs=[
 {slug:"warrior",name:"The Ring of Broken Spears",site:"surface",footprint:"octagonal arena",materials:[3,4,8],statue:[0,1,-4],entry:[0,1,7],equipment:[-5,1,0],shape:"arena"},
 {slug:"guardian",name:"The Last Bastion",site:"mountain",footprint:"offset barbican and keep",materials:[3,8,4],statue:[1,1,-5],entry:[-4,1,8],equipment:[4,1,0],shape:"keep"},
 {slug:"scholar",name:"The Fourfold Observatory",site:"surface",footprint:"cross-shaped observatory",materials:[3,4,5],statue:[0,1,0],entry:[0,1,9],equipment:[-6,1,0],shape:"cross"},
 {slug:"vital",name:"The Rootbound Sanctuary",site:"underground",footprint:"asymmetric terraced grove",materials:[3,4,8],statue:[3,1,-5],entry:[-3,1,8],equipment:[-4,1,-3],shape:"grove"}
 ];
 return Object.freeze(designs.map(d=>{
  const m=new Map(),floor=new Set();const k=(x,y,z)=>`${x},${y},${z}`,f=(x,z)=>`${x},${z}`;
  const put=(x,y,z,mat)=>m.set(k(x,y,z),[x,y,z,mat]);const del=(x,y,z)=>m.delete(k(x,y,z));
  const rect=(a,b,c,e,fn)=>{for(let x=a;x<=b;x++)for(let z=c;z<=e;z++)fn(x,z)};
  const slab=(a,b,c,e,mat=3)=>rect(a,b,c,e,(x,z)=>{floor.add(f(x,z));put(x,0,z,mat)});
  const col=(x,z,h,mat=8)=>{for(let y=1;y<=h;y++)put(x,y,z,mat)};
  const wall=(a,b,c,e,h,mat=3)=>rect(a,b,c,e,(x,z)=>col(x,z,h,mat));
  const open=(x,z)=>{del(x,1,z);del(x,2,z);del(x,3,z)};
  if(d.shape==="arena"){
   rect(-7,7,-7,7,(x,z)=>{if(Math.abs(x)+Math.abs(z)<=11){floor.add(f(x,z));put(x,0,z,Math.max(Math.abs(x),Math.abs(z))===7?8:3)}});
   for(const p of floor){const [x,z]=p.split(",").map(Number);if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!floor.has(f(x+a,z+b)))&&!(z===7&&Math.abs(x)<=1))col(x,z,2,8)}
   for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]]){col(x,z,4,3);put(x,5,z,4)}
   for(const x of [-2,2])col(x,-5,3,8);
  }else if(d.shape==="keep"){
   slab(-7,7,-7,4,8);slab(-6,-2,5,8,3);slab(-3,4,-9,-8,3);
   wall(-7,-7,-7,4,5,3);wall(7,7,-7,4,5,3);wall(-6,6,-7,-7,5,3);wall(-6,6,4,4,4,3);
   for(let x=-5;x<=-3;x++)open(x,4);
   wall(-6,-6,5,8,3,8);wall(-2,-2,5,8,3,8);wall(-3,4,-9,-9,4,8);wall(-3,-3,-8,-8,4,8);wall(4,4,-8,-8,4,8);
   for(let x=0;x<=2;x++)open(x,-7);
   for(const x of [-6,6])for(const z of [-6,3])col(x,z,7,8);
   for(let x=-1;x<=3;x++){put(x,4,-7,8);put(x,5,-7,8)}
   for(const [x,z] of [[-2,-4],[4,-4],[-2,-6],[4,-6]])col(x,z,4,3);
  }else if(d.shape==="cross"){
   slab(-3,3,-9,9);slab(-9,9,-3,3);
   for(const p of floor){const [x,z]=p.split(",").map(Number);if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!floor.has(f(x+a,z+b)))&&!(z===9&&Math.abs(x)<=1))col(x,z,3,3)}
   for(const [x,z] of [[-3,-3],[3,-3],[-3,3],[3,3]]){col(x,z,6,4);put(x,7,z,5)}
   for(const z of [-7,7])for(const x of [-2,2])col(x,z,4,4);
   for(const x of [-7,7])for(const z of [-2,2]){col(x,z,2,4);put(x,3,z,5)}
   for(let x=-2;x<=2;x++)put(x,6,-3,4);
   for(let z=-2;z<=2;z++)put(3,6,z,4);
  }else{
   slab(-6,5,-6,2,8);slab(-5,0,3,8,3);slab(1,8,-8,-3,3);slab(6,8,-2,0,3);
   for(const p of floor){const [x,z]=p.split(",").map(Number);if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!floor.has(f(x+a,z+b)))&&!(z===8&&x>=-4&&x<=-2))col(x,z,2,8)}
   for(const [x,z,h] of [[-5,1,5],[0,1,4],[7,-7,6],[7,-4,4],[1,-7,5]]){col(x,z,h,4);put(x,h+1,z,3)}
   for(let x=1;x<=5;x++)put(x,4,-7,4);
   for(let z=-6;z<=-4;z++)put(7,4,z,4);
  }
  // Preserve a clear, 3x3 machine assembly pad with two-block headroom and one-cell buffer.
  const [ex,,ez]=d.equipment;for(let x=ex-1;x<=ex+1;x++)for(let z=ez-1;z<=ez+1;z++){if(!floor.has(f(x,z)))throw Error("pad outside floor");for(let y=1;y<=3;y++)del(x,y,z)}
  const [sx,sy,sz]=d.statue;for(let y=1;y<=3;y++)del(sx,y,sz);
  return Object.freeze({...d,shrineId:"ancients:shrine:"+d.slug,statueId:"ancients:statue:"+d.slug,cells:Object.freeze([...m.values()].sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[0]-b[0]).map(Object.freeze)),statuePlacement:"reserved-unmounted",footprintCells:floor.size});
 }));
}
export const originalShrines=buildShrines();
