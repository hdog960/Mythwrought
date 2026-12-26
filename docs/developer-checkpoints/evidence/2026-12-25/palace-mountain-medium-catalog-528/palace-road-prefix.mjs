import assert from 'node:assert/strict';
export function palaceRoadPrefix(accepted,road){
 const w=accepted.publicApproachCourse.winner, [rx,ry,rz]=road[0].at, start=w.roadStart, distance=Math.abs(rx-start.x)+Math.abs(rz-start.z);
 if(distance===1)return [];
 const seq=accepted.institutionRoad?.course; assert(Array.isArray(seq)&&seq.length>=2&&seq.length<=128,'Missing signed institution road connector');
 assert.deepEqual(seq[0],[start.x,start.feet,start.z]);const i=seq.findIndex(p=>p[0]===rx&&p[2]===rz&&p[1]>ry&&p[1]<=ry+1.01);assert(i>=1,'Signed route does not reach actual first paver');
 const path=seq.slice(0,i+1).reverse();for(let j=1;j<path.length;j++){const p=path[j-1],q=path[j];assert(Math.abs(p[0]-q[0])+Math.abs(p[2]-q[2])===1&&Math.abs(p[1]-q[1])<=1,'Noncontiguous grounded connector');}
 return path.map(([x,y,z])=>[x+.5,y,z+.5]);
}