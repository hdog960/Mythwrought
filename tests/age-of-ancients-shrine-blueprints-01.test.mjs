import {test} from 'node:test';
import {originalShrines} from '../src/age-of-ancients/shrine-blueprints-01.mjs';
function qualifyShrines(list){let checks=0,cells=0,walks=0,pairs=0;const stats=[],signatures=[];const ok=(v,m)=>{if(!v)throw Error(m);checks++};const k=(x,y,z)=>`${x},${y},${z}`;
 for(const d of list){
  const m=new Map();for(const [x,y,z,mat] of d.cells){ok([x,y,z].every(Number.isSafeInteger)&&y>=0&&y<=8,"coordinate");ok([3,4,5,8].includes(mat),"legacy BLOCK provenance");ok(!m.has(k(x,y,z)),"duplicate");m.set(k(x,y,z),mat);cells++}
  const [sx,sy,sz]=d.statue, [ex,ey,ez]=d.equipment;const walk=(x,z)=>m.has(k(x,0,z))&&!m.has(k(x,1,z))&&!m.has(k(x,2,z))&&!(x===sx&&z===sz);
  ok(m.has(k(sx,0,sz))&&!m.has(k(sx,1,sz)),"statue pedestal vacancy");
  const [ax,ay,az]=d.entry;ok(walk(ax,az),"entry clear "+d.slug);
  const q=[[ax,az]],seen=new Set([`${ax},${az}`]);for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,key=`${X},${Z}`;if(walk(X,Z)&&!seen.has(key)){seen.add(key);q.push([X,Z])}}}
  ok([[1,0],[-1,0],[0,1],[0,-1]].some(([x,z])=>seen.has(`${sx+x},${sz+z}`)),"statue reachable "+d.slug);
  for(let x=ex-1;x<=ex+1;x++)for(let z=ez-1;z<=ez+1;z++){ok(seen.has(`${x},${z}`),"equipment reachable "+d.slug);ok(!m.has(k(x,3,z)),"equipment headroom")}
  for(const [x,y,z] of d.cells)if(y>0)ok(m.has(k(x,y-1,z))||[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>m.has(k(x+a,y,z+b))),"local contact "+d.slug);
  const variants=[];for(let t=0;t<8;t++){const a=d.cells.map(([x,y,z])=>{if(t>=4)x=-x;for(let i=0;i<t%4;i++)[x,z]=[-z,x];return [x,y,z]});const low=[0,1,2].map(i=>Math.min(...a.map(p=>p[i])));variants.push(a.map(p=>p.map((v,i)=>v-low[i]).join(",")).sort().join(";"))}const sig=variants.sort()[0];for(const s of signatures){ok(s!==sig,"D4 duplicate");pairs++}signatures.push(sig);
  walks+=seen.size;stats.push({slug:d.slug,cells:d.cells.length,walks:seen.size,floor:d.footprintCells});
 }return {checks,cells,walks,pairs,stats}
}
test('AS2 candidate local routes, materials, contact and D4',()=>qualifyShrines(originalShrines));
