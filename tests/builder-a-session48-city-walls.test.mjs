import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession48CityWall,PROSPERITY_S48_CITY_WALL_PLANS} from '../src/building-pool/builder-a/session48-city-walls.mjs';
import {validateBlueprint} from '../src/building-pool/roadmap-3b/contract.mjs';
import {ASSET_CATALOG} from '../src/building-pool/roadmap-3b/assets.mjs';
export function checkWall(b,p){
 const cells=b.modules.flatMap(m=>m.cells), K=(x,y,z)=>[x,y,z].join(','), occ=new Set(cells.map(c=>K(...c))), by=new Map(b.navigation.nodes.map(n=>[n.id,n]));let supports=0,clearance=0,edges=0,roof=0,stair=0;
 assert.equal(occ.size,cells.length);assert.equal(b.activated,false);assert.equal(b.status,'theoretical');
 for(const c of b.clearances)for(let x=c.x;x<c.x+c.width;x++)for(let z=c.z;z<c.z+c.depth;z++){assert.ok(occ.has(K(x,c.y-1,z)),'support '+K(x,c.y-1,z));supports++;for(let y=c.y;y<c.y+c.height;y++){assert.ok(!occ.has(K(x,y,z)),'clearance '+K(x,y,z));clearance++;}}
 for(const e of b.navigation.edges){const a=by.get(e.from),v=by.get(e.to);assert.ok(a.x===v.x||a.z===v.z);if(e.kind==='stair'){assert.equal(Math.abs(a.z-v.z),1);assert.equal(Math.abs(v.y-a.y),1);continue;}for(let x=Math.min(a.x,v.x);x<=Math.max(a.x,v.x)+1;x++)for(let z=Math.min(a.z,v.z);z<=Math.max(a.z,v.z);z++){assert.ok(occ.has(K(x,a.y-1,z)),'edge support '+e.from+' '+e.to);for(let y=a.y;y<a.y+3;y++)assert.ok(!occ.has(K(x,y,z)),'edge obstruction '+e.from+' '+e.to+' '+K(x,y,z));edges++;}}
 for(const run of [p.run,...(p.secondRun===undefined?[]:[p.secondRun])])for(let j=0;j<p.steps;j++)for(let x=run;x<run+2;x++)for(let y=0;y<=j+1;y++){assert.ok(occ.has(K(x,y,8+j)),'stair column');stair++;}
 for(const s of b.spaces.filter(s=>s.kind.startsWith('covered'))){const q=s.bounds;for(let x=q.x;x<q.x+q.width;x++)for(let z=q.z;z<q.z+q.depth;z++){assert.ok(occ.has(K(x,q.y+3,z)),'cover '+s.id);roof++;}}
 const traced=new Set();for(let j=1;j<p.path.length;j++){let [x,z]=p.path[j-1];const [ex,ez]=p.path[j],dx=Math.sign(ex-x),dz=Math.sign(ez-z);assert.ok((dx===0)!==(dz===0));while(x!==ex||z!==ez){const k=[x,z].join(',');assert.ok(!traced.has(k),'self-intersection');traced.add(k);x+=dx;z+=dz;}}
 assert.deepEqual(p.path[0],p.path.at(-1));
 const blocked=new Set(cells.filter(c=>c[1]===2).map(c=>c[0]+','+c[2]));function flood(close){const q=[[-1,-1]],seen=new Set(['-1,-1']);for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,c=z+dz,k=a+','+c;if(a< -1||c< -1||a>p.w||c>p.d||seen.has(k)||blocked.has(k)||(close&&c===2&&a>=p.gate&&a<p.gate+3))continue;seen.add(k);q.push([a,c]);}}return seen.has(p.inside.join(','));}
 assert.equal(flood(true),false,'closed gate leak');assert.equal(flood(false),true,'open gate inaccessible');
 if(p.secondRun!==undefined){const denied=id=>id==='stair-base'||id.startsWith('step-')||id==='landing'||id==='bridge-turn';const adj=new Map(b.navigation.nodes.map(n=>[n.id,[]]));for(const e of b.navigation.edges)if(!denied(e.from)&&!denied(e.to)){adj.get(e.from).push(e.to);adj.get(e.to).push(e.from);}const seen=new Set(['outer-gate']),q=['outer-gate'];for(let i=0;i<q.length;i++)for(const n of adj.get(q[i]))if(!seen.has(n)){seen.add(n);q.push(n);}for(const n of ['alternate-landing','perimeter-1','second-sentry','provision-end','annex-end','command-end'])assert.ok(seen.has(n),'alternate fails '+n);}
 return {id:b.id,cells:cells.length,supports,clearance,edges,roof,stair,perimeter:traced.size,spaces:b.spaces.length,modules:b.modules.length,alternate:p.secondRun!==undefined};
}
for(let i=0;i<PROSPERITY_S48_CITY_WALL_PLANS.length;i++)test('S48 large wall source / protected contract '+i,()=>{const p=PROSPERITY_S48_CITY_WALL_PLANS[i],b=getBuilderASession48CityWall(i);validateBlueprint(b,ASSET_CATALOG);checkWall(b,p);});
