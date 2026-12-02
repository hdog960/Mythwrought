// Isolated S18 liner geometry consumer contract; not a runtime host or save ABI.
const eps=1e-7,validBox=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]<b[i+3]);
const faces=[
[[0,0,-1],[0,3,2,1]],[[0,0,1],[4,5,6,7]],[[0,-1,0],[0,1,5,4]],[[0,1,0],[3,7,6,2]],[[-1,0,0],[0,4,7,3]],[[1,0,0],[1,2,6,5]]];
const expected=[[0,0,.477,.045,1,.523],[.955,0,.477,1,1,.523],[.045,0,.477,.955,.045,.523],[.045,.955,.477,.955,1,.523]];
const rot={north:0,east:1,south:2,west:3};
function turn(b,r){let [x,y,z,X,Y,Z]=b;for(let i=0;i<r;i++)[x,z,X,Z]=[1-Z,x,1-z,X];return [x,y,z,X,Y,Z].map(v=>Math.round(v*1e6)/1e6);}
export function buildLinerGeometry(record){
 if(!record||!Array.isArray(record.at)||record.at.length!==3||!record.at.every(Number.isSafeInteger)||!Object.hasOwn(rot,record.facing)||record.state?.id!==159||record.state.rotation!==rot[record.facing]||!Array.isArray(record.liner)||record.liner.length!==4)throw Error('invalid liner record');
 const canonical=expected.map(b=>turn(b,rot[record.facing]).map((v,i)=>v+record.at[i%3]));
 if(!record.liner.every((b,i)=>validBox(b)&&b.every((v,j)=>Math.abs(v-canonical[i][j])<eps)))throw Error('noncanonical liner geometry');
 const vertices=[];for(const [x,y,z,X,Y,Z] of canonical){const points=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]];for(const [n,q] of faces)for(const i of [0,1,2,0,2,3])vertices.push(...points[q[i]],...n);}
 return {collision:canonical.map(b=>[...b]),selection:canonical.map(b=>[...b]),vertices:new Float64Array(vertices),stride:6,material:'candidate:window-liner',worldRegistered:false};
}
export function auditLinerGeometry(record){const out=buildLinerGeometry(record),v=out.vertices;let triangles=0,checks=0;for(let i=0;i<v.length;i+=18){const a=Array.from(v.slice(i,i+3)),b=Array.from(v.slice(i+6,i+9)),c=Array.from(v.slice(i+12,i+15)),n=Array.from(v.slice(i+3,i+6)),u=b.map((x,k)=>x-a[k]),w=c.map((x,k)=>x-a[k]),cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(cross.reduce((s,x,k)=>s+x*n[k],0)<=0)throw Error('invalid triangle winding');triangles++;const box=out.collision[Math.floor(i/(36*6))];for(const p of [a,b,c])for(let k=0;k<3;k++){checks++;if(p[k]<box[k]-eps||p[k]>box[k+3]+eps)throw Error('vertex outside collision box');}}return {triangles,vertices:v.length/6,checks};}
