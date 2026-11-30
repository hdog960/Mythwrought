// AS2 original source plans, no terrain placement or global IDs.
function buildFourthShrines(){
 const specs=[
 {slug:"gambler",name:"The Court of Unequal Chances",site:"surface",statue:[0,1,-7],entry:[0,1,9],equipment:[6,1,1],rects:[[-3,3,-9,9],[-9,-3,-5,1],[3,9,-2,5]],posts:[[-8,-4,5],[-8,0,3],[-4,-4,6],[8,-1,7],[8,4,4],[2,-8,6],[-2,-8,4]],lintels:[[-2,2,-4,4]],wall:2},
 {slug:"assassin",name:"The Needle's Silence",site:"underground",statue:[-7,1,-7],entry:[7,1,9],equipment:[6,1,-3],rects:[[4,10,-6,9],[-9,8,-9,-5],[-9,-4,-5,0],[-4,4,-2,1]],posts:[[9,7,5],[9,0,4],[8,-8,6],[0,-8,5],[-8,-8,7],[-8,-1,3]],lintels:[[5,9,4,4]],wall:3},
 {slug:"artificer",name:"The Crucible of Silent Gears",site:"mountain",statue:[0,1,-7],entry:[0,1,10],equipment:[-6,1,0],rects:[[-4,4,-9,10],[-9,9,-3,4],[-7,7,-7,-3]],posts:[[-8,-2,6],[-8,3,6],[8,-2,6],[8,3,6],[-6,-6,7],[6,-6,7],[-2,-8,4],[2,-8,4]],lintels:[[-2,2,-5,5],[-2,2,5,5]],wall:2},
 {slug:"oceanborn",name:"The Tidebreak Nautilus",site:"surface",statue:[-5,1,-5],entry:[0,1,10],equipment:[5,1,2],rects:[[-2,2,8,10]],posts:[[-7,-4,5],[-4,-7,6],[0,-8,7],[4,-7,6],[7,-4,5],[-7,4,3],[7,4,3]],lintels:[[-2,2,-6,5]],wall:1}
 ];
 return Object.freeze(specs.map(d=>{
 const {slug,name,site,statue,entry,equipment}=d;const m=new Map(),floor=new Set(),key=(x,y,z)=>`${x},${y},${z}`,xz=(x,z)=>`${x},${z}`;const [ex,,ez]=equipment,[sx,,sz]=statue,[ax,,az]=entry;
 const clear=(x,z)=>Math.abs(x-ex)<=1&&Math.abs(z-ez)<=1||x===sx&&z===sz||Math.abs(x-ax)<=1&&z===az;
 const put=(x,y,z,mat)=>m.set(key(x,y,z),[x,y,z,mat]);
 for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++)if(d.rects.some(([a,b,c,e])=>x>=a&&x<=b&&z>=c&&z<=e)||(slug==="oceanborn"&&x*x+z*z<=90&&!(x>=-1&&x<=2&&z>=-3&&z<=1))){floor.add(xz(x,z));put(x,-1,z,8);put(x,0,z,slug==="assassin"||z<0?8:3)}
 const post=(x,z,h,mat)=>{if(!floor.has(xz(x,z))||clear(x,z))throw Error("post "+slug+" "+xz(x,z));for(let y=1;y<=h;y++)put(x,y,z,mat)};
 for(const p of floor){const [x,z]=p.split(",").map(Number);if(!clear(x,z)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!floor.has(xz(x+a,z+b))))post(x,z,d.wall,8)}
 for(const [x,z,h] of d.posts){post(x,z,h,slug==="oceanborn"?4:3);put(x,h+1,z,5)}
 for(const [a,b,z,y] of d.lintels){post(a,z,y,8);post(b,z,y,8);for(let x=a+1;x<b;x++)put(x,y,z,4)}
 for(let x=ex-1;x<=ex+1;x++)for(let z=ez-1;z<=ez+1;z++)if(!floor.has(xz(x,z)))throw Error("pad "+slug);
 return Object.freeze({slug,name,site,statue,entry,equipment,shrineId:"ancients:shrine:"+slug,statueId:"ancients:statue:"+slug,statuePlacement:"reserved-unmounted",cells:Object.freeze([...m.values()].sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[0]-b[0]).map(Object.freeze)),footprintCells:floor.size})
 }))
}
export const fourthShrines=buildFourthShrines();
