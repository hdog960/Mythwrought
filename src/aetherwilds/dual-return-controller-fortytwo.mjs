import {compactController34,compactBody34,compactSweep34} from './compact-interaction-thirtyfour.mjs';
import {dualReturnComposite42} from './trial-return-fortytwo.mjs';
const AIR='aw:air',center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]);
export function dualReturnController42(w,p,approach,wing,archive,reservoir,council,workshop,observatory,interiorReturn,trialReturn,{experimental=false,revision=0}={}){
 if(experimental!==true||!Number.isSafeInteger(revision)||revision<0||p?.roomIds?.length!==4)return null;
 const base=s=>({plan:p,variant:'compact-archive',approach,wing,archive,open:s.open,branchOpen:s.crossing,archiveOpen:s.archive});
 const options=s=>({experimental:true,reservoir,reservoirOpen:s.reservoir,council,councilOpen:s.council,workshopOpen:s.workshop,observatoryOpen:s.observatory,returnOpen:s.return,trialReturnOpen:s.trialReturn});
 const view=s=>dualReturnComposite42(w,base(s),reservoir,council,workshop,observatory,trialReturn,interiorReturn,options(s));
 if(!view({open:[],crossing:false,archive:false,reservoir:false,council:false,workshop:false,observatory:false,return:false,trialReturn:false}))return null;
 const core=compactController34(w,p,{experimental:true,revision});if(!core)return null;
 let cs=core.snapshot(),current=Object.freeze({revision,open:cs.open,puzzle:cs.puzzle,room:cs.room,crossing:false,archive:false,reservoir:false,council:false,workshop:false,observatory:false,return:false,trialReturn:false}),closed=false;
 const plans={crossing:wing,archive,reservoir,council,workshop,observatory,return:interiorReturn,trialReturn};
 return Object.freeze({snapshot:()=>current,request(expected){if(closed||expected!==current)return null;const b=base(current);return Object.freeze({plan:p,variant:'dual-return',base:Object.freeze(b),approach,open:b.open,reservoir,reservoirOpen:current.reservoir,council,councilOpen:current.council,workshop,workshopOpen:current.workshop,observatory,observatoryOpen:current.observatory,interiorReturn,returnOpen:current.return,trialReturn,trialReturnOpen:current.trialReturn});},
 advance(expected,e){
 if(closed||expected!==current||!e||e.expectedRevision!==current.revision||current.revision===Number.MAX_SAFE_INTEGER||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false)return null;
 if(e.kind==='branch'){
 const kind=e.branch;if(!Object.hasOwn(plans,kind)||current[kind]||!cs.puzzle.complete||cs.open.length<2||kind==='archive'&&!current.crossing||kind==='council'&&!current.reservoir||kind==='workshop'&&!current.archive||kind==='observatory'&&!current.workshop||kind==='return'&&!(interiorReturn.kind==='council'?current.council:current.observatory)||kind==='trialReturn'&&!current.council)return null;
 const q=plans[kind];if(e.from!==q.edge.from||e.to!==q.edge.to)return null;
 const i=q.route.findIndex(v=>same(v,q.gate[0]));if(i<1||i>=q.route.length-1)return null;
 const path=q.route.slice(i-1,i+2),[a,g,b]=path;if(!same(e.start,center(a))||!same(e.end,center(b)))return null;
 // Exact centered horizontal body of width .6 and height 1.8 traverses only these three columns.
 if(a.y!==g.y||g.y!==b.y||Math.abs(a.x-b.x)+Math.abs(a.z-b.z)!==2||a.x!==b.x&&a.z!==b.z)return null;
 const next=Object.freeze({...current,[kind]:true,revision:current.revision+1}),v=view(next);if(!v)return null;
 for(const c of path)if(v.cell(c.x,c.y-1,c.z)===AIR||v.cell(c.x,c.y,c.z)!==AIR||v.cell(c.x,c.y+1,c.z)!==AIR)return null;
 current=next;return current;
 }
 if(e.kind==='gate'){
 const i=cs.open.length,q=compactBody34(w,p,{experimental:true,open:[...cs.open,i]}),g=q?.view.gates[i];if(!g)return null;
 const j=p.route.findIndex(v=>same(v,g.cells[0]));if(j<1||j>=p.route.length-1||!same(e.start,center(p.route[j-1]))||!same(e.end,center(p.route[j+1]))||!compactSweep34(q,e.start,e.end))return null;
 }
 const next=core.advance(cs,{...e,expectedRevision:cs.revision});if(!next)return null;cs=next;current=Object.freeze({...current,revision:current.revision+1,open:cs.open,puzzle:cs.puzzle,room:cs.room});return current;
 },close(expected){if(closed||expected!==current||!core.close(cs))return false;closed=true;return true;}});
}
