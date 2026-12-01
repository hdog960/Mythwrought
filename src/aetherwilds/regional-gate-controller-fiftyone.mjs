import {undergroundStaging49,issuedOverlay49} from './packed-staging-fortynine.mjs';
const AIR='aw:air',center=v=>({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]),active=new WeakMap();
const variants=new Set(['regional-portal46','compact-portal48','trial-portal49','sparse-portal47','portal-chamber']);
// Terminal local controller starts from an issued, already-open predecessor, not canonical player authority.
export function regionalGateController51(w,prior,steps,{experimental=false,revision=0,byteCap=2097152}={}){
 if(experimental!==true||!prior?.plan||!Array.isArray(steps)||steps.length!==2||!Number.isSafeInteger(revision)||revision<0||revision>Number.MAX_SAFE_INTEGER-8||!Number.isSafeInteger(byteCap)||byteCap<1||byteCap>2097152||!['dreadmire','prismatic-valley','golden-savannah'].includes(prior.plan.biome))return null;
 const [vault,retreat]=steps;if(vault?.plan?.kind!=='vault'||retreat?.plan?.kind!=='retreat'||retreat.plan.edge.from!==vault.plan.edge.to||!steps.every(v=>variants.has(v.variant)))return null;
 const p=prior.plan,claims=active.get(w)??new Set();if(claims.has(p.id)||claims.size>=128||!issuedOverlay49(w,prior))return null;
 const wrap=(b,q,on)=>Object.freeze({plan:p,approach:prior.approach,base:b,open:b.open,variant:q.variant,chamber:q.plan,chamberOpen:on});
 const vOpen=wrap(prior,vault,true),rOpen=wrap(vOpen,retreat,true),vClosed=wrap(prior,vault,false),rClosed=wrap(vOpen,retreat,false);
 // All issued geometry must be admissible before claiming a controller.
 if(![vOpen,rOpen,vClosed,rClosed].every(r=>issuedOverlay49(w,r)))return null;
 const stage=undergroundStaging49(w,{experimental:true,byteCap}),first=stage.replace(0,[vClosed]);if(!first.ok)return null;
 claims.add(p.id);active.set(w,claims);
 let current=Object.freeze({revision,phase:'vault-ready',vault:false,retreat:false,stageRevision:1}),closed=false,request=vClosed;
 const state=()=>current;
 return Object.freeze({snapshot:state,request(s){return !closed&&s===current?request:null;},staging(s){return !closed&&s===current?stage.snapshot():null;},
 advance(s,e){if(closed||s!==current||!e||e.expectedRevision!==s.revision||e.expectedStageRevision!==s.stageRevision||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false)return null;
 let next,req;if(s.phase==='vault-open'&&e.kind==='prepare-retreat'){req=rClosed;next={phase:'retreat-ready',vault:true,retreat:false};}
 else if(e.kind==='gate'&&['vault-ready','retreat-ready'].includes(s.phase)){
 const v=s.phase==='vault-ready'?vault:retreat,q=v.plan;if(e.from!==q.edge.from||e.to!==q.edge.to||e.chamber!==q.id)return null;const i=q.route.findIndex(a=>same(a,q.gate[0]));if(i<1||i>=q.route.length-1)return null;const path=q.route.slice(i-1,i+2),[a,g,b]=path;if(!same(e.start,center(a))||!same(e.end,center(b))||a.y!==g.y||g.y!==b.y||Math.abs(a.x-b.x)+Math.abs(a.z-b.z)!==2||a.x!==b.x&&a.z!==b.z)return null;
 req=s.phase==='vault-ready'?vOpen:rOpen;const view=issuedOverlay49(w,req);if(!view||path.some(c=>view.cell(c.x,c.y-1,c.z)===AIR||view.cell(c.x,c.y,c.z)!==AIR||view.cell(c.x,c.y+1,c.z)!==AIR))return null;
 next={phase:s.phase==='vault-ready'?'vault-open':'complete',vault:true,retreat:s.phase==='retreat-ready'};
 }else return null;
 const result=stage.replace(s.stageRevision,[req]);if(!result.ok)return null;request=req;current=Object.freeze({...next,revision:s.revision+1,stageRevision:s.stageRevision+1});return current;
 },close(s){if(closed||s!==current||!stage.release(s.stageRevision,true).ok)return false;closed=true;return true;}});
}
