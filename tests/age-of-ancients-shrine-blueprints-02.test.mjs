import {test} from 'node:test';
import {originalShrines} from '../src/age-of-ancients/shrine-blueprints-01.mjs';
import {secondShrines,groundedAudit,geometrySignature} from '../src/age-of-ancients/shrine-blueprints-02.mjs';
function qualifySecond(list,prior){const stats=[];let checks=0,pairs=0;const ok=(v,msg)=>{if(!v)throw Error(msg);checks++};const key=(x,y,z)=>[x,y,z].join(","),sigs=prior.map(d=>geometrySignature(d.cells));
 for(const d of list){const m=new Map();for(const [x,y,z,mat] of d.cells){ok([x,y,z].every(Number.isSafeInteger)&&y>=-1&&y<=12,"coordinate");ok([3,4,5,8].includes(mat),"material");ok(!m.has(key(x,y,z)),"duplicate");m.set(key(x,y,z),mat)}
 const [sx,,sz]=d.statue,[ex,,ez]=d.equipment,[ax,,az]=d.entry;const walk=(x,z)=>m.has(key(x,0,z))&&!m.has(key(x,1,z))&&!m.has(key(x,2,z))&&!(x===sx&&z===sz);
 ok(walk(ax,az),"entry "+d.slug);ok(m.has(key(sx,0,sz))&&!m.has(key(sx,1,sz)),"statue "+d.slug);
 const seen=new Set([`${ax},${az}`]),q=[[ax,az]];for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,k=`${X},${Z}`;if(walk(X,Z)&&!seen.has(k)){seen.add(k);q.push([X,Z])}}}
 ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>seen.has(`${sx+dx},${sz+dz}`)),"statue reach "+d.slug);
 for(let x=ex-1;x<=ex+1;x++)for(let z=ez-1;z<=ez+1;z++){ok(seen.has(`${x},${z}`),"pad reach "+d.slug);ok(!m.has(key(x,3,z)),"pad headroom")}
 const support=groundedAudit(d);ok(support.bad.length===0,"support "+d.slug+" "+JSON.stringify(support.bad));checks+=support.checks;
 const sig=geometrySignature(d.cells);for(const s of sigs){ok(s!==sig,"D4 duplicate");pairs++}sigs.push(sig);
 stats.push({slug:d.slug,cells:d.cells.length,walks:seen.size,foundation:d.footprintCells,direct:support.direct,span:support.span})
 }return {checks,pairs,stats}}
test('AS2 second batch ground-connected support, routes and D4 comparisons',()=>qualifySecond(secondShrines,originalShrines));
