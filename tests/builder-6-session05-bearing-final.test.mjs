import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBuilder6BearingSuccessors} from '../src/building-pool/builder-6/session05-bearing.mjs';
import {auditS16RoofPaths} from '../src/building-pool/builder-c-bastions/session17-roof-support.mjs';
import {pack4BuilderPlacement} from '../src/block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture} from '../src/block-packs/pack-5/residential-furnishings.mjs';
import {getShopFixture} from '../src/block-packs/pack-5/shop-workshop.mjs';
import {orientedParts} from '../src/block-packs/pack-5/fixture.mjs';
// Builder C isolated incremental bearing reinforcement of S43 rotated versions.






import {getBuilder6FinalBearingSuccessors} from '../src/building-pool/builder-6/session05-bearing-final.mjs';
const k=(x,z)=>x+','+z,key=(x,y,z)=>[x,y,z].join(','),dirs=[[1,0],[-1,0],[0,1],[0,-1]],oak='pack2:013';
const shift=(b,at)=>b.map((v,i)=>v+at[i%3]),overlap=(a,b)=>a[3]>b[0]+1e-7&&a[0]<b[3]-1e-7&&a[4]>b[1]+1e-7&&a[1]<b[4]-1e-7&&a[5]>b[2]+1e-7&&a[2]<b[5]-1e-7;
function distances(deck,anchors){const d=new Map(),q=[...anchors];for(const a of q)d.set(a,0);for(let i=0;i<q.length;i++){const [x,z]=q[i].split(',').map(Number);for(const [a,b] of dirs){const p=k(x+a,z+b);if(deck.has(p)&&!d.has(p)){d.set(p,d.get(q[i])+1);q.push(p)}}}if(d.size!==deck.size)throw Error('disconnected deck');return d;}
const metrics=d=>({positions:d.size,over5:[...d.values()].filter(v=>v>5).length,max:Math.max(...d.values())});
function walk(bp,map,blocked){const e=bp.openings.find(o=>o.type==='entrance'),clear=(x,z)=>!blocked.has(k(x,z))&&map.get(key(x,1,z))?.kind==='floor'&&[2,3,4].every(y=>!map.has(key(x,y,z)));if(!clear(e.x,e.z))throw Error('entrance');let q=[[e.x,e.z]],seen=new Set([k(e.x,e.z)]);for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [a,b] of dirs){const p=k(x+a,z+b);if(!seen.has(p)&&clear(x+a,z+b)){seen.add(p);q.push([x+a,z+b])}}}return seen;}
function actualBoxes(bp){return bp.voxels.filter(v=>/^pack[45]:/.test(v.material)).map(v=>{const at=[v.x,v.y,v.z],yaw=v.orientation??0;if(v.material.startsWith('pack4:')){const p=pack4BuilderPlacement({at,asset:v.material,orientation:yaw});return p.physical.collision.map(b=>shift(b,at));}const d=v.material==='pack5:084'?getResidentialFurniture(v.material,'scholar-oak-stack'):getShopFixture(v.material,v.material==='pack5:086'?'ledger-service':'curio-arcade');return orientedParts(d,yaw).flatMap(p=>p.collisionBoxes.map(b=>shift(b,p.cell.map((n,j)=>n+at[j]))));}).flat();}
const TARGETS=['r2:pet-shop:enchanted-forest:large:02','r2:magic-shop:mountain:large:01'];
function closeBuilder6Bearing(shapes){
return getBuilder6BearingSuccessors().filter(b=>TARGETS.includes(b.id)).map(bp=>{
 const doors=shapes.find(d=>d.id===bp.id);if(!doors||doors.unresolved.length||!doors.exteriorClear)throw Error('door scope');
 const map=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),deck=new Set(bp.voxels.filter(v=>v.y===6&&v.material===oak).map(v=>k(v.x,v.z))),anchors=new Set([...deck].filter(p=>{const [x,z]=p.split(',').map(Number);return map.get(key(x,0,z))?.material==='pack1:002'&&[1,2,3,4,5].every(y=>map.get(key(x,y,z))?.material===oak)}));
 const blocked=new Set(),prior=walk(bp,map,blocked),fixtures=bp.voxels.filter(v=>['fixture','decor'].includes(v.kind)),openings=bp.openings.filter(o=>o.type!=='window'),boxes=actualBoxes(bp),before=auditS16RoofPaths(bp),piers=[],counts={fixture:0,door:0,sweep:0},rejections={physical:0,access:0},d0=distances(deck,anchors);let d=d0;
 if(metrics(d).over5!==before.over5)throw Error('audit parity');
 const conservative=(x,z)=>openings.every(v=>Math.max(Math.abs(v.x-x),Math.abs(v.z-z))>=3)&&fixtures.every(v=>Math.max(Math.abs(v.x-x),Math.abs(v.z-z))>=2); const safe=(x,z)=>bp.routeTargets.every(v=>v.x!==x||v.z!==z)&&map.get(key(x,0,z))?.material==='pack1:002'&&map.get(key(x,1,z))?.material===oak&&[2,3,4,5].every(y=>!map.has(key(x,y,z)));
 for(let n=0;n<32&&metrics(d).over5>0;n++){
 const candidates=[...prior].filter(p=>!blocked.has(p)&&!anchors.has(p)&&(d.get(p)>5||dirs.some(([a,b])=>{const [x,z]=p.split(',').map(Number);return d.get(k(x+a,z+b))>5}))).map(p=>{const [x,z]=p.split(',').map(Number);return {p,x,z,d:d.get(p)}}).filter(c=>safe(c.x,c.z)).sort((a,b)=>Number(conservative(b.x,b.z))-Number(conservative(a.x,a.z))||b.d-a.d||a.x-b.x||a.z-b.z);let picked=null;
 for(const c of candidates){const column=[c.x,2,c.z,c.x+1,6,c.z+1];let conflicts=0;for(const [group,items] of [['fixture',boxes],['door',doors.boxes],['sweep',doors.sweeps]])for(const b of items){counts[group]++;if(overlap(column,b))conflicts++;}if(conflicts){rejections.physical++;continue;}const trial=new Set([...blocked,c.p]),seen=walk(bp,map,trial);if(seen.size!==prior.size-trial.size||bp.routeTargets.some(t=>!seen.has(k(t.x,t.z)))||fixtures.some(v=>!dirs.some(([a,b])=>seen.has(k(v.x+a,v.z+b))))){rejections.access++;continue;}picked=c;break;}
 if(!picked)break;const old=metrics(d).over5;blocked.add(picked.p);anchors.add(picked.p);d=distances(deck,anchors);piers.push({x:picked.x,z:picked.z,previousDistance:picked.d,residualBefore:old,residualAfter:metrics(d).over5,alternate:!conservative(picked.x,picked.z)});
 }
 if(!piers.length||metrics(d).over5>=before.over5)return {blueprint:bp,evidence:{id:bp.id,before,after:before,piers:[],addedCells:0,counts,rejections,notAdmitted:true}};
 const added=piers.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:oak,role:'B6 S05 final roof bearing pier'}))),out={...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...piers.map(({x,z})=>({x,z,roofElevation:6}))]};const after=auditS16RoofPaths(out);if(after.over5!==metrics(d).over5)throw Error('final audit parity');const evidence={id:bp.id,predecessor:'B6 S05 bounded bearing successor',quotaDelta:0,piers,addedCells:added.length,priorReachable:prior.size,remainingReachable:walk(bp,map,blocked).size,before,after,counts,rejections,structuralStrengthQualified:false,terrainContactQualified:false,visualQualified:false};return {blueprint:{...out,roofBearingSuccessor:evidence},evidence};
});
}

test('S05 final actual bearing deltas',()=>{const shapes=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-6/session03-s47-door-shapes.json',import.meta.url),'utf8')).results;const expected=JSON.parse(readFileSync(new URL('../docs/building-pool/builder-6/session05-bearing-final.json',import.meta.url),'utf8')).results;const r=closeBuilder6Bearing(shapes);assert.deepEqual(r.map(v=>v.evidence),expected);assert.deepEqual(r.map(v=>v.blueprint.voxels),getBuilder6FinalBearingSuccessors().map(v=>v.voxels));});
