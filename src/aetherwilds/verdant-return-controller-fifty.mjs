import {verdantChamberController43} from './verdant-chamber-controller-fortythree.mjs';
import {diagnoseRetreatReturn44,retreatReturnComposite44} from './retreat-return-fortyfour.mjs';
import {undergroundStaging49} from './packed-staging-fortynine.mjs';
const AIR='aw:air',center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]);
// Local terminal transition on the exact issued complete predecessor, not persistent owner authority.
export function verdantReturnController50(w,p,a,wing,archive,res,council,workshop,observatory,ret,tr,vault,retreat,{experimental=false,revision=0}={}){
 if(experimental!==true||!Number.isSafeInteger(revision)||revision<0||revision>Number.MAX_SAFE_INTEGER-32)return null;
 const c=verdantChamberController43(w,p,a,wing,archive,res,council,workshop,observatory,ret,tr,vault,retreat,{experimental:true,revision});if(!c)return null;
 let core=c.snapshot(),current=Object.freeze({...core,retreatReturn:false}),closed=false,base=null,plan=null,stage=null;
 function terminal(s){return s.open.length===3&&['crossing','archive','reservoir','council','workshop','observatory','return','trialReturn','vault','retreat'].every(k=>s[k]===true);}
 const wrap=on=>Object.freeze({plan:p,approach:a,base,open:base.open,variant:'retreat-return44',retreatReturn:plan,returnOpen:on});
 return Object.freeze({snapshot:()=>current,request(s){if(closed||s!==current)return null;return plan?wrap(current.retreatReturn):c.request(core);},
 prepare(s){if(closed||s!==current||plan||!terminal(core))return null;const b=c.request(core),q=diagnoseRetreatReturn44(w,b,{experimental:true}).plan;if(!q)return null;const st=undergroundStaging49(w,{experimental:true}),req={plan:p,approach:a,base:b,open:b.open,variant:'retreat-return44',retreatReturn:q,returnOpen:false};const next=st.replace(0,[req]);if(!next.ok)return null;base=b;plan=q;stage=st;current=Object.freeze({...current,revision:current.revision+1});return Object.freeze({state:current,plan,stage:next.state});},
 advance(s,e){if(closed||s!==current||!e||e.expectedRevision!==current.revision||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false)return null;
 if(e.kind==='retreat-return'){if(!plan||current.retreatReturn||e.expectedStageRevision!==stage.snapshot().revision||e.from!==plan.edge.from||e.to!==plan.edge.to)return null;const i=plan.route.findIndex(v=>same(v,plan.gate[0]));if(i<1||i>=plan.route.length-1)return null;const path=plan.route.slice(i-1,i+2),[u,g,v]=path;if(!same(e.start,center(u))||!same(e.end,center(v))||u.y!==g.y||g.y!==v.y||Math.abs(u.x-v.x)+Math.abs(u.z-v.z)!==2||u.x!==v.x&&u.z!==v.z)return null;const view=retreatReturnComposite44(w,base,plan,{experimental:true,open:true});if(!view||path.some(q=>view.cell(q.x,q.y-1,q.z)===AIR||view.cell(q.x,q.y,q.z)!==AIR||view.cell(q.x,q.y+1,q.z)!==AIR))return null;const next=stage.replace(e.expectedStageRevision,[wrap(true)]);if(!next.ok)return null;current=Object.freeze({...current,revision:current.revision+1,retreatReturn:true});return current;}
 if(plan)return null;const next=c.advance(core,{...e,expectedRevision:core.revision});if(!next)return null;core=next;current=Object.freeze({...core,retreatReturn:false});return current;},
 staging(s){return !closed&&s===current&&stage?stage.snapshot():null;},
 close(s){if(closed||s!==current)return false;if(stage&&!stage.release(stage.snapshot().revision,true).ok)return false;if(!c.close(core))return false;closed=true;return true;}});
}
