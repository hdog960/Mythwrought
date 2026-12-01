import {startCompact33,advanceCompact33} from './compact-spine-thirtythree.mjs';
import {compactBody34,compactSweep34,compactRay34} from './compact-interaction-thirtyfour.mjs';
import {issuedOverlay55,undergroundStaging55} from './packed-staging-fiftyfive.mjs';
const AIR='aw:air',center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]),claims=new WeakMap(),finite=v=>v&&['x','y','z'].every(k=>Number.isFinite(v[k]));
const portal=new Set(['portal-chamber','regional-portal46','sparse-portal47','compact-portal48','trial-portal49','vertical-wing54','folded-level55']);
import {supportedStairRoute54} from './vertical-wing-fiftyfour.mjs';
export function frontierProgression55(w,template,{experimental=false,revision=0,byteCap=2097152}={}){
 const p=template?.plan;if(experimental!==true||!p||!['elderwood','fungal-expanse'].includes(p.biome)||!Number.isSafeInteger(revision)||revision<0||revision>Number.MAX_SAFE_INTEGER-40||!issuedOverlay55(w,template))return null;
 const ids=new Set(),plans=[];let root=template;
 for(let i=0;portal.has(root?.variant);i++){if(i>=8||!root.chamber||ids.has(root.chamber.id))return null;ids.add(root.chamber.id);plans.push(root.chamber);root=root.base;}
 let returnPlan=null;const expectedRooms=p.biome==='elderwood'?8:template.variant==='folded-level55'&&template.chamber?.kind==='retreat'&&template.base?.variant==='vertical-wing54'?12:template.variant==='vertical-wing54'?11:10;
 if(root?.variant==='compact-wing'&&p.biome==='elderwood')plans.push(root.wing);
 else if(root?.variant==='bent-council'&&root.base?.variant==='compact-return'&&p.biome==='fungal-expanse'){plans.push(root.base.wing,root.base.archive,root.reservoir,root.council);returnPlan=root.base.returnPlan;}else return null;
 if(plans.length!==expectedRooms-p.roomIds.length||plans.some(q=>!q?.edge||!q.route||!q.gate)||new Set(plans.map(q=>q.edge.to)).size!==plans.length||p.roomIds.length!==4)return null;
 if(returnPlan){if(!returnPlan.edge||!returnPlan.route||!returnPlan.gate)return null;plans.push(returnPlan);}
 const claim=claims.get(w)??new Set();if(claim.has(p.id)||claim.size>=128)return null;
 let core=startCompact33(w,p,revision);if(!core)return null;
 function capture(r){if(portal.has(r.variant))return Object.freeze({...r,base:capture(r.base)});if(r.variant==='bent-council')return Object.freeze({...r,base:Object.freeze({...r.base})});return Object.freeze({...r});}
 template=capture(template);
 function request(r,open,opened){const has=q=>opened.includes(q.id);if(portal.has(r.variant))return Object.freeze({...r,open,base:request(r.base,open,opened),chamberOpen:has(r.chamber)});
 if(r.variant==='bent-council')return Object.freeze({...r,open,base:request(r.base,open,opened),reservoirOpen:has(r.reservoir),councilOpen:has(r.council)});
 return Object.freeze({...r,open,branchOpen:has(r.wing),...(r.variant==='compact-return'?{archiveOpen:has(r.archive),returnOpen:has(r.returnPlan)}:{})});}
 let req=request(template,core.open,[]),stage=undergroundStaging55(w,{experimental:true,byteCap});if(!stage||!stage.replace(0,[req]).ok)return null;claim.add(p.id);claims.set(w,claim);
 let current=Object.freeze({revision,open:core.open,puzzle:core.puzzle,room:core.room,opened:Object.freeze([]),stageRevision:1,connectedRooms:1,missingRooms:11,frontierComplete:false,complete:false}),closed=false;
 return Object.freeze({snapshot:()=>current,request:s=>!closed&&s===current?req:null,staging:s=>!closed&&s===current?stage.snapshot():null,
 advance(s,e){if(closed||s!==current||!e||e.expectedRevision!==s.revision||e.expectedStageRevision!==s.stageRevision||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false||s.frontierComplete)return null;
 let n=core,opened=s.opened,geometry=false;
 if(e.kind==='puzzle'){
 const body=compactBody34(w,p,{experimental:true,open:core.open}),d=body?.view.devices.find(v=>v.id===e.device);if(!d||!finite(e.position)||!finite(e.origin)||!finite(e.target)||!same(e.position,d.approach)||Math.abs(e.origin.x-e.position.x-.5)>.3||Math.abs(e.origin.z-e.position.z-.5)>.3||e.origin.y<e.position.y+1||e.origin.y>e.position.y+1.8)return null;
 const hit=compactRay34(body,e.origin,e.target);if(!same(hit,d.interaction))return null;n=advanceCompact33(w,p,core,{...e,hit,expectedRevision:core.revision});if(!n)return null;
 }else if(e.kind==='gate'){
 const i=core.open.length,body=compactBody34(w,p,{experimental:true,open:[...core.open,i]}),g=body?.view.gates[i];if(!g)return null;const j=p.route.findIndex(v=>same(v,g.cells[0]));if(j<1||j>=p.route.length-1||!same(e.start,center(p.route[j-1]))||!same(e.end,center(p.route[j+1]))||!compactSweep34(body,e.start,e.end))return null;
 n=advanceCompact33(w,p,core,{...e,expectedRevision:core.revision});if(!n)return null;geometry=true;
 }else if(e.kind==='branch'){
 const q=plans.find(v=>v.id===e.chamber);if(!q||opened.includes(q.id)||!core.puzzle.complete||core.open.length<2||e.from!==q.edge.from||e.to!==q.edge.to)return null;
 const reachable=new Set([...p.roomIds.slice(0,core.open.length+1),...plans.filter(v=>opened.includes(v.id)).map(v=>v.edge.to)]);if(!reachable.has(q.edge.from)||q===returnPlan&&!reachable.has(q.edge.to))return null;
 const i=q.route.findIndex(v=>same(v,q.gate[0]));if(i<1||i>=q.route.length-1)return null;const path=q.route.slice(i-1,i+2),[a,g,b]=path;if(!same(e.start,center(a))||!same(e.end,center(b))||a.y!==g.y||g.y!==b.y||Math.abs(a.x-b.x)+Math.abs(a.z-b.z)!==2||a.x!==b.x&&a.z!==b.z)return null;
 opened=Object.freeze([...opened,q.id]);const view=issuedOverlay55(w,request(template,n.open,opened));if(!view||q.rise!==undefined&&!supportedStairRoute54(view.cell,q.route)||path.some(c=>view.cell(c.x,c.y-1,c.z)===AIR||view.cell(c.x,c.y,c.z)!==AIR||view.cell(c.x,c.y+1,c.z)!==AIR))return null;geometry=true;
 }else return null;
 let sr=s.stageRevision;if(geometry){const next=request(template,n.open,opened),result=stage.replace(sr,[next]);if(!result.ok)return null;req=next;sr++;}
 core=n;current=Object.freeze({revision:s.revision+1,open:n.open,puzzle:n.puzzle,room:n.room,opened,stageRevision:sr,connectedRooms:n.open.length+1+plans.filter(q=>q!==returnPlan&&opened.includes(q.id)).length,missingRooms:12-(n.open.length+1+plans.filter(q=>q!==returnPlan&&opened.includes(q.id)).length),frontierComplete:n.open.length===p.roomIds.length-1&&opened.length===plans.length,complete:expectedRooms===12&&n.open.length===p.roomIds.length-1&&opened.length===plans.length});return current;
 },close(s){if(closed||s!==current||!stage.release(s.stageRevision,true).ok)return false;closed=true;return true;}});
}
