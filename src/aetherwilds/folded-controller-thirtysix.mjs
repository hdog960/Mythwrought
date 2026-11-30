import {compactController34,compactBody34,compactSweep34} from './compact-interaction-thirtyfour.mjs';
import {foldedSanctumOverlay35} from './folded-sanctum-thirtyfive.mjs';
import {approachAllows33} from './compact-approach-thirtythree.mjs';
import {branchBody35,branchPassage35} from './branch-interaction-thirtyfive.mjs';
const center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>a&&b&&['x','y','z'].every(k=>a[k]===b[k]);
export function foldedController36(w,p,wing,approach,{experimental=false,revision=0}={}){
 if(experimental!==true||!Number.isSafeInteger(revision)||revision<0||p?.roomIds?.length!==3||!approachAllows33(w,p,approach,[],{experimental:true})||!foldedSanctumOverlay35(w,p,wing,{experimental:true}))return null;
 const core=compactController34(w,p,{experimental:true,revision});if(!core)return null;
 let cs=core.snapshot(),current=Object.freeze({revision:cs.revision,open:cs.open,puzzle:cs.puzzle,room:cs.room,sanctumOpen:false}),closed=false;
 const request=s=>({plan:p,wing,approach,variant:'folded-sanctum',open:s.open,sanctumOpen:s.sanctumOpen});
 return Object.freeze({snapshot:()=>current,request(expected){return !closed&&expected===current?Object.freeze(request(current)):null;},
 advance(expected,e){
 if(closed||expected!==current||!e||e.expectedRevision!==current.revision||current.revision===Number.MAX_SAFE_INTEGER||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false)return null;
 if(e.kind==='sanctum'){
 if(current.sanctumOpen||cs.room!==2||!cs.puzzle.complete||cs.open.length!==2||e.from!==wing.edge.from||e.to!==wing.edge.to)return null;
 const preview=branchBody35(w,{...request(current),sanctumOpen:true},{experimental:true});if(!preview||!branchPassage35(preview,'sanctum',e.start,e.end))return null;
 current=Object.freeze({...current,revision:current.revision+1,room:3,sanctumOpen:true});return current;
 }
 if(current.sanctumOpen)return null;
 if(e.kind==='gate'){
 const i=cs.open.length,body=compactBody34(w,p,{experimental:true,open:[...cs.open,i]}),g=body?.view.gates[i];if(!g)return null;
 const v=g.cells[0],j=p.route.findIndex(q=>same(q,v));if(j<1||j>=p.route.length-1||!same(e.start,center(p.route[j-1]))||!same(e.end,center(p.route[j+1]))||!compactSweep34(body,e.start,e.end))return null;
 }
 const next=core.advance(cs,e);if(!next)return null;cs=next;current=Object.freeze({revision:cs.revision,open:cs.open,puzzle:cs.puzzle,room:cs.room,sanctumOpen:false});return current;
 },close(expected){if(closed||expected!==current||!core.close(cs))return false;closed=true;return true;}});
}
