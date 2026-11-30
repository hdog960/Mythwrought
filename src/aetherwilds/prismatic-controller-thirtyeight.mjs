import {foldedController36} from './folded-controller-thirtysix.mjs';
import {prismaticComposite37} from './prismatic-wings-thirtyseven.mjs';
const AIR='aw:air',center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]);
export function prismaticController38(w,p,folded,approach,crossing,reservoir,{experimental=false,revision=0}={}){
 if(experimental!==true||!Number.isSafeInteger(revision)||revision<0||crossing?.edge?.from!==p?.roomIds?.[2]||reservoir?.edge?.from!==p?.roomIds?.[1]||!crossing?.edge?.to.endsWith(':crossing')||!reservoir?.edge?.to.endsWith(':reservoir'))return null;
 const plans={crossing,reservoir},wings=s=>Object.freeze(Object.entries(plans).map(([k,plan])=>Object.freeze({plan,open:s[k]})));
 const view=s=>prismaticComposite37(w,p,folded,approach,wings(s),{experimental:true,mainOpen:s.open,sanctumOpen:s.sanctumOpen});
 if(!view({open:[],sanctumOpen:false,crossing:false,reservoir:false}))return null;
 const core=foldedController36(w,p,folded,approach,{experimental:true,revision});if(!core)return null;
 let cs=core.snapshot(),current=Object.freeze({...cs,crossing:false,reservoir:false}),closed=false;
 return Object.freeze({snapshot:()=>current,request(expected){if(closed||expected!==current)return null;return Object.freeze({plan:p,variant:'prismatic-composite',approach,folded,open:current.open,sanctumOpen:current.sanctumOpen,wings:wings(current)});},
 advance(expected,e){
 if(closed||expected!==current||!e||e.expectedRevision!==current.revision||current.revision===Number.MAX_SAFE_INTEGER||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false)return null;
 if(e.kind==='branch'){
 const kind=e.branch;if(!Object.hasOwn(plans,kind)||current[kind]||!cs.puzzle.complete||cs.open.length!==2)return null;
 const q=plans[kind];if(e.from!==q.edge.from||e.to!==q.edge.to)return null;
 const i=q.route.findIndex(v=>same(v,q.gate[0]));if(i<1||i>=q.route.length-1)return null;const [a,g,b]=q.route.slice(i-1,i+2);
 if(!same(e.start,center(a))||!same(e.end,center(b))||a.y!==g.y||g.y!==b.y||Math.abs(a.x-b.x)+Math.abs(a.z-b.z)!==2||a.x!==b.x&&a.z!==b.z)return null;
 const next=Object.freeze({...current,[kind]:true,revision:current.revision+1}),v=view(next);if(!v)return null;
 // Centered .6-wide, 1.8-high horizontal body intersects these three columns only.
 for(const c of [a,g,b])if(v.cell(c.x,c.y-1,c.z)===AIR||v.cell(c.x,c.y,c.z)!==AIR||v.cell(c.x,c.y+1,c.z)!==AIR)return null;
 current=next;return current;
 }
 const next=core.advance(cs,{...e,expectedRevision:cs.revision});if(!next)return null;cs=next;current=Object.freeze({...current,...cs,revision:current.revision+1});return current;
 },close(expected){if(closed||expected!==current||!core.close(cs))return false;closed=true;return true;}});
}
