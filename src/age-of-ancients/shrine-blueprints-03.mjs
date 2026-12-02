// AS2 source-only original structures, released full cube IDs. No world generation authority.
function buildThirdShrines(){
 const specs=[
 ["mystic","The Ninefold Orrery","surface",[0,1,-1],[0,1,10],[-4,1,3],(x,z)=>x*x+z*z<=84||Math.abs(x)<=2&&z>=8&&z<=10,[[-7,-3,4],[-4,-7,6],[0,-8,8],[4,-7,6],[7,-3,4],[7,3,5],[4,7,4],[-4,7,4],[-7,3,3]],1],
 ["wanderer","The Wayfarer's Broken Bridge","mountain",[7,1,-7],[-8,1,10],[-4,1,6],(x,z)=>x>=-10&&x<=-6&&z>=2&&z<=10||x>=-10&&x<=-1&&z>=3&&z<=7||x>=-3&&x<=1&&z>=-4&&z<=5||x>=-2&&x<=9&&z>=-8&&z<=-2||x>=5&&x<=10&&z>=-10&&z<=-5,[[-10,4,3],[-6,4,3],[-3,2,4],[1,2,4],[0,-7,4],[4,-7,4],[9,-9,5]],1],
 ["shadow","The Sunless Cloister","underground",[-4,1,-7],[6,1,8],[6,1,-2],(x,z)=>x>=4&&x<=8&&z>=-7&&z<=8||x>=-7&&x<=8&&z>=-9&&z<=-5||x>=-8&&x<=-1&&z>=-4&&z<=5||x>=-2&&x<=5&&z>=1&&z<=5,[[-7,-8,5],[-1,-8,5],[7,-8,5],[-7,4,5],[-2,4,5],[-1,-4,4],[-1,0,4]],3],
 ["phoenix","The Ember Crown","surface",[0,1,-5],[0,1,9],[5,1,2],(x,z)=>Math.abs(x)<=2&&z>=5&&z<=9||Math.abs(x)<=9&&z>=-8&&z<=6&&Math.abs(x)+Math.abs(z)<=12&&!(Math.abs(x)>=7&&z>=3),[[-7,-2,5],[-4,-5,7],[0,-7,9],[4,-5,7],[7,-2,5],[-5,4,4],[5,4,4]],2]
 ];
 return Object.freeze(specs.map(([slug,name,site,statue,entry,equipment,inside,posts,wallHeight])=>{
 const m=new Map(),floor=new Set(),key=(x,y,z)=>`${x},${y},${z}`,xz=(x,z)=>`${x},${z}`;const [ex,,ez]=equipment,[sx,,sz]=statue,[ax,,az]=entry;
 const clear=(x,z)=>Math.abs(x-ex)<=1&&Math.abs(z-ez)<=1||x===sx&&z===sz||Math.abs(x-ax)<=1&&z===az;
 const put=(x,y,z,mat)=>m.set(key(x,y,z),[x,y,z,mat]);
 for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++)if(inside(x,z)){floor.add(xz(x,z));put(x,-1,z,8);put(x,0,z,slug==="shadow"||z<0?8:3)}
 const post=(x,z,h,mat)=>{if(!floor.has(xz(x,z)))throw Error("base "+slug);if(clear(x,z))return;for(let y=1;y<=h;y++)put(x,y,z,mat);};
 for(const p of floor){const [x,z]=p.split(",").map(Number);if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!floor.has(xz(x+a,z+b))))post(x,z,wallHeight,8)}
 for(const [x,z,h] of posts){if(clear(x,z))throw Error("post crosses reserved pad "+slug);post(x,z,h,slug==="mystic"||slug==="wanderer"?4:3);put(x,h+1,z,5)}
 // Supported lintels across a pair of grounded columns, away from reserved interaction sites.
 if(slug==="mystic"||slug==="phoenix"){const z=slug==="mystic"?-4:-3;for(const x of [-2,2])post(x,z,5,4);for(let x=-1;x<=1;x++)put(x,5,z,4)}
 if(slug==="wanderer"){for(let x=-9;x<=-7;x++)put(x,3,4,4)}
 if(slug==="shadow"){for(const x of [-5,-2])post(x,-8,4,8);for(let x=-4;x<=-3;x++)put(x,4,-8,8)}
 for(let x=ex-1;x<=ex+1;x++)for(let z=ez-1;z<=ez+1;z++)if(!floor.has(xz(x,z)))throw Error("pad "+slug);
 return Object.freeze({slug,name,site,statue,entry,equipment,shrineId:"ancients:shrine:"+slug,statueId:"ancients:statue:"+slug,statuePlacement:"reserved-unmounted",cells:Object.freeze([...m.values()].sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[0]-b[0]).map(Object.freeze)),footprintCells:floor.size})
 }))
}
export const thirdShrines=buildThirdShrines();
export function bodyRoute(plan,r=.28,h=1.78){
 const key=(x,y,z)=>`${x},${y},${z}`,m=new Set(plan.cells.map(c=>key(...c.slice(0,3)))),[sx,,sz]=plan.statue;let samples=0;
 function clear(x,z){samples++;const eps=1e-6;for(let a=Math.floor(x-r+eps);a<=Math.floor(x+r-eps);a++)for(let b=Math.floor(z-r+eps);b<=Math.floor(z+r-eps);b++){if(!m.has(key(a,0,b)))return false;for(let y=1;y<=Math.floor(1+h-eps);y++)if(m.has(key(a,y,b))||a===sx&&b===sz&&y===1)return false}return true}
 const [ax,,az]=plan.entry,seen=new Set(),q=[];if(clear(ax+.5,az+.5)){seen.add(`${ax},${az}`);q.push([ax,az])}
 for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,k=`${a},${b}`;if(seen.has(k))continue;let valid=true;for(let t=1;t<=8;t++)if(!clear(x+.5+dx*t/8,z+.5+dz*t/8)){valid=false;break}if(valid){seen.add(k);q.push([a,b])}}}
 return {seen,samples,statueApproach:[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>seen.has(`${sx+a},${sz+b}`))}
}
