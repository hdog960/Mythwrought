// AS2 final original source plans, no terrain placement or global IDs.
function buildFifthShrines(){
 const specs=[
 {slug:"hunter",name:"The Antlerwatch",site:"surface",statue:[0,1,-6],entry:[0,1,10],equipment:[-6,1,2],inside:(x,z)=>Math.abs(x)<=3&&z>=-8&&z<=10||x>=-9&&x<=-3&&z>=-1&&z<=5||x>=3&&x<=9&&z>=-6&&z<=-1||Math.abs(x)<=6&&z>=-8&&z<=-5,posts:[[-8,0,5],[-8,4,4],[8,-5,6],[8,-2,4],[-5,-7,7],[5,-7,7]],beams:[[-5,-1,-7,5],[1,5,-7,5]],wall:1},
 {slug:"enduring",name:"The Citadel of Patient Stone",site:"mountain",statue:[0,1,-8],entry:[0,1,11],equipment:[6,1,2],inside:(x,z)=>Math.abs(x)<=4&&z>=-10&&z<=11||Math.abs(x)<=9&&z>=-5&&z<=5||Math.abs(x)<=7&&z>=-9&&z<=-5,posts:[[-8,-4,8],[-8,4,7],[8,-4,8],[8,4,7],[-6,-8,9],[6,-8,9],[-3,-9,6],[3,-9,6]],beams:[[-2,2,6,4],[-2,2,-3,5]],wall:3},
 {slug:"bloodbound",name:"The Sanguine Labyrinth",site:"underground",statue:[-7,1,-7],entry:[0,1,10],equipment:[6,1,-5],inside:(x,z)=>Math.abs(x)<=3&&z>=3&&z<=10||x>=-3&&x<=9&&z>=0&&z<=4||x>=4&&x<=9&&z>=-9&&z<=1||x>=-9&&x<=9&&z>=-9&&z<=-4||x>=-9&&x<=-4&&z>=-4&&z<=2,posts:[[8,3,5],[8,-8,6],[-8,-8,7],[-8,1,5],[-2,-8,6],[2,-8,6]],beams:[[-2,2,7,4],[5,8,-1,4]],wall:2},
 {slug:"berserker",name:"The Shattered War Crown",site:"mountain",statue:[0,1,-5],entry:[0,1,10],equipment:[-5,1,2],inside:(x,z)=>Math.abs(x)<=2&&z>=7&&z<=10||Math.abs(x)<=10&&Math.abs(z)<=8&&Math.abs(x)+Math.abs(z)<=15&&!(x>=7&&z>=3),posts:[[-8,-4,6],[-5,-7,8],[0,-8,9],[5,-7,7],[8,-4,5],[8,1,4],[-8,4,4]],beams:[[-2,2,-3,4]],wall:2}
 ];return Object.freeze(specs.map(d=>{
 const {slug,name,site,statue,entry,equipment}=d,[ex,,ez]=equipment,[sx,,sz]=statue,[ax,,az]=entry;const m=new Map(),floor=new Set(),key=(x,y,z)=>`${x},${y},${z}`,xz=(x,z)=>`${x},${z}`;
 const clear=(x,z)=>Math.abs(x-ex)<=1&&Math.abs(z-ez)<=1||x===sx&&z===sz||Math.abs(x-ax)<=1&&z===az;
 const put=(x,y,z,mat)=>m.set(key(x,y,z),[x,y,z,mat]);
 for(let x=-11;x<=11;x++)for(let z=-11;z<=11;z++)if(d.inside(x,z)){floor.add(xz(x,z));put(x,-1,z,8);put(x,0,z,slug==="bloodbound"||z<0?8:3)}
 const post=(x,z,h,mat)=>{if(!floor.has(xz(x,z))||clear(x,z))throw Error("post "+slug+" "+xz(x,z));for(let y=1;y<=h;y++)put(x,y,z,mat)};
 for(const p of floor){const [x,z]=p.split(",").map(Number);if(!clear(x,z)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!floor.has(xz(x+a,z+b))))post(x,z,d.wall,8)}
 for(const [x,z,h] of d.posts){post(x,z,h,slug==="hunter"?4:3);put(x,h+1,z,5)}
 for(const [a,b,z,y] of d.beams){post(a,z,y,8);post(b,z,y,8);for(let x=a+1;x<b;x++)put(x,y,z,4)}
 for(let x=ex-1;x<=ex+1;x++)for(let z=ez-1;z<=ez+1;z++)if(!floor.has(xz(x,z)))throw Error("pad "+slug);
 return Object.freeze({slug,name,site,statue,entry,equipment,shrineId:"ancients:shrine:"+slug,statueId:"ancients:statue:"+slug,statuePlacement:"reserved-unmounted",cells:Object.freeze([...m.values()].sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[0]-b[0]).map(Object.freeze)),footprintCells:floor.size})
 }))
}
export const fifthShrines=buildFifthShrines();
