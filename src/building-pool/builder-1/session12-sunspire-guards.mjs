// Builder 1 S12 — same-ID integer guard candidate. S11 preserved; no runtime admission.
import {joineryShape} from '../../block-packs/pack-2/joinery.mjs';
import {pack2Shape} from '../../block-packs/pack-2/definitions.mjs';
import {pack3RoofById} from '../../block-packs/pack-3/roofing-materials.mjs';
import {windowShape} from '../../block-packs/pack-4/windows.mjs';
import {furnishingShape} from '../../block-packs/pack-4/furnishings.mjs';
const K=p=>p.join(','),eps=1e-8,dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],rot={north:0,east:1,south:2,west:3,none:0},add=(a,b)=>a.map((v,i)=>v+b[i]),over=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-eps&&a[i+3]>b[i]+eps);
function boxes(p){let b;if(p.asset.startsWith('live:'))b=[[0,0,0,1,1,1]];else if(p.asset==='pack2:013')b=pack2Shape(59,0).boxes;else if(p.asset==='pack2:017')b=joineryShape(64,{rotation:p.joineryRotation,variant:p.variant,open:false}).boxes;else if(p.asset==='pack3:023')b=pack3RoofById(109).collision.boxes;else if(p.asset==='pack4:030')b=windowShape(159,rot[p.orientation]).collision;else if({'pack4:057':170,'pack4:058':171,'pack4:059':172}[p.asset])b=furnishingShape({'pack4:057':170,'pack4:058':171,'pack4:059':172}[p.asset],rot[p.orientation]).collision;else throw Error('unknown '+p.asset);return b.map(q=>q.map((v,i)=>v+p.at[i%3]));}
function body(a,b=a){return [Math.min(a[0],b[0])-.28,Math.min(a[1],b[1]),Math.min(a[2],b[2])-.28,Math.max(a[0],b[0])+.28,Math.max(a[1],b[1])+1.78,Math.max(a[2],b[2])+.28];}
function face(a,b){for(let i=0;i<3;i++)if(Math.abs(a[i+3]-b[i])<eps||Math.abs(b[i+3]-a[i])<eps){if([0,1,2].filter(j=>j!==i).every(j=>Math.min(a[j+3],b[j+3])-Math.max(a[j],b[j])>eps))return true;}return false;}
export function buildSunspireGuardCandidate(bp){
 if(bp.id!=='r1:lighthouse:desert:medium:003'||bp.placements.length!==5513)throw Error('wrong S11 version');
 const map=new Map(bp.placements.map(p=>[K(p.at),p])),newCells=[];
 // Low two stair columns left unchanged to preserve headroom. Existing backing and roof remain unchanged.
 for(const z of [27,30])for(const [x,ys] of [[32,[3,4]],[33,[4,5]],[34,[5]],[35,[8]],[36,[8,9]],[37,[8,9]]])for(const y of ys){const at=[x,y,z];if(map.has(K(at)))throw Error('guard occupied '+K(at));const p={at,role:'support',asset:'live:stone',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]},guardCandidate:true};newCells.push(p);map.set(K(at),p);}
 return {out:{...bp,placements:[...bp.placements,...newCells],architecturalIdentity:{...bp.architecturalIdentity,upperGuardCandidate:true},upperNavigation:{...bp.upperNavigation,guardCandidate:true,controllerQualified:false}},newCells};
}
export function auditSunspireGuardDelta(bp,e){
 const {out,newCells}=buildSunspireGuardCandidate(bp),old=new Map(bp.placements.map(p=>[K(p.at),p])),all=new Map(out.placements.map(p=>[K(p.at),p])),physical=new Map(out.placements.map(p=>[K(p.at),boxes(p)])),newBoxes=newCells.flatMap(boxes),issues=[],counts={ground:0,upper:0,alternateUpper:0,door:0,priorSolids:0,guardPairs:0,bearingFace:0,crossing:0};
 function compare(q,kind){for(const b of newBoxes){counts[kind]++;if(over(q,b))issues.push({kind,body:q,guard:b});}}
 for(const p of bp.walkable)compare(body([p[0]+.5,p[1],p[2]+.5]),'ground');
 for(const s of e.upper.segments){compare(body(s.a,s.b),'upper');if(s.a[0]<=38.5&&s.b[0]<=38.5&&s.a[2]===28.5&&s.b[2]===28.5)compare(body([s.a[0],s.a[1],29.5],[s.b[0],s.b[1],29.5]),'alternateUpper');}
 for(const d of e.doors.rows)if(d.body)compare(d.body,'door');
 for(let i=0;i<newBoxes.length;i++){for(const p of bp.placements)for(const b of physical.get(K(p.at))){counts.priorSolids++;if(over(newBoxes[i],b))issues.push({kind:'prior solid',guard:newBoxes[i],other:p.at});}for(let j=0;j<i;j++){counts.guardPairs++;if(over(newBoxes[i],newBoxes[j]))issues.push({kind:'guard overlap',i,j});}}
 // Positive-area face graph of structural source cells, excluding roof/fixtures from bearing paths.
 const supportRoles=new Set(['foundation','floor','support','wall','partition','stair']),graph=new Map(),q=[],dist=new Map();
 for(const p of out.placements){if(!supportRoles.has(p.role))continue;const k=K(p.at);graph.set(k,[]);if(p.role==='foundation'&&p.at[1]===0){dist.set(k,0);q.push(k);}}
 for(const [k,edges] of graph){const p=all.get(k);for(const d of dirs){const nk=K(add(p.at,d));if(!graph.has(nk))continue;let touching=false;for(const a of physical.get(k))for(const b of physical.get(nk)){counts.bearingFace++;if(face(a,b))touching=true;}if(touching)edges.push(nk);}}
 for(let i=0;i<q.length;i++)for(const n of graph.get(q[i]))if(!dist.has(n)){dist.set(n,dist.get(q[i])+1);q.push(n);}
 const anchors=newCells.map(p=>({at:p.at,connected:dist.has(K(p.at)),hops:dist.get(K(p.at))??null}));if(anchors.some(x=>!x.connected))issues.push({kind:'unanchored guards',anchors:anchors.filter(x=>!x.connected)});
 const drops=[];for(let i=0;i<8;i++)for(const phase of [.2,.7])for(const side of [-1,1]){const x=30+i+phase,y=1+i+(phase===.2?.5:1),z=side<0?28.5:29.5,toZ=side<0?27.5:30.5,box=body([x,y,z],[x,y,toZ]);let before=0,added=0;for(const p of out.placements){for(const b of physical.get(K(p.at))){counts.crossing++;if(over(box,b)){if(p.guardCandidate)added++;else before++;}}}drops.push({x,y,side,before,added,blockedBefore:before>0,blockedAfter:before+added>0});}
 // Roof backing and deck reach to continuous full-cell grounded columns; horizontal same-level graph, no structural capacity.
 const full=p=>p&&(p.asset.startsWith('live:')||p.asset==='pack2:013'),grounded=new Set();for(const p of out.placements){if(!full(p))continue;const [x,y,z]=p.at;let ok=true;for(let j=0;j<=y;j++)if(!full(all.get(K([x,j,z])))){ok=false;break;}if(ok)grounded.add(K(p.at));}
 const roofBearing=[];for(const y of [6,8,13]){const layer=new Set(out.placements.filter(p=>p.at[1]===y&&full(p)&&supportRoles.has(p.role)).map(p=>K(p.at))),d=new Map(),qq=[];for(const k of layer)if(grounded.has(k)){d.set(k,0);qq.push(k);}for(let i=0;i<qq.length;i++){const p=all.get(qq[i]);for(const v of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){const k=K(add(p.at,v));if(layer.has(k)&&!d.has(k)){d.set(k,d.get(qq[i])+1);qq.push(k);}}}const target=[...layer].filter(k=>{const p=all.get(k);return y===8?p.role==='floor':all.get(K(add(p.at,[0,1,0])))?.role==='roof';});roofBearing.push({y,targets:target.length,connected:target.filter(k=>d.has(k)).length,overFive:target.filter(k=>(d.get(k)??Infinity)>5).length,max:Math.max(0,...target.filter(k=>d.has(k)).map(k=>d.get(k))),residual:target.filter(k=>(d.get(k)??Infinity)>5).map(k=>({at:all.get(k).at,distance:d.get(k)??null}))});}
 return {id:bp.id,oldCells:bp.placements.length,newCells:newCells.map(p=>p.at),effectiveCells:out.placements.length,counts,issues,anchors,drops,roofBearing,limitations:'Integer candidate guards, positive-area contact and crossing proxy only; no load, live attachment/controller or full fall-safety certification. Existing S11 source and witnesses unchanged.'};
}
