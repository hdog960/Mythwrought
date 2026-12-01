import {foldedTwelveOverlay62} from './folded-twelve-controller-sixtytwo.mjs';
import {dungeonGraph15} from './dungeon-fifteen.mjs';
const AIR='aw:air',EPS=1e-8,claims=new WeakMap(),point=v=>Object.freeze({x:v.x+.5,y:v.y,z:v.z+.5}),same=(a,b)=>!!a&&!!b&&['x','y','z'].every(k=>a[k]===b[k]);
const integer=v=>v&&['x','y','z'].every(k=>Number.isSafeInteger(v[k]));
const finite=v=>v&&['x','y','z'].every(k=>Number.isFinite(v[k]));
const key=v=>[v.x,v.y,v.z].join(',');
function sweep(read,a,b,width,height){
 if(!finite(a)||!finite(b))return false;
 const o=[a.x,a.y,a.z],d=[b.x-a.x,b.y-a.y,b.z-a.z],ext=[width/2,0,width/2],top=[width/2,height,width/2];
 const low=o.map((v,i)=>Math.floor(Math.min(v,v+d[i])-ext[i])),high=o.map((v,i)=>Math.floor(Math.max(v,v+d[i])+top[i]));
 for(let z=low[2];z<=high[2];z++)for(let y=low[1];y<=high[1];y++)for(let x=low[0];x<=high[0];x++){
 if(read(x,y,z)===AIR)continue;const c=[x,y,z];let enter=0,exit=1;
 for(let i=0;i<3;i++){const lo=c[i]-top[i]+EPS,hi=c[i]+1+ext[i]-EPS;if(d[i]===0){if(o[i]<lo||o[i]>hi){enter=2;break;}}else{const s=(lo-o[i])/d[i],t=(hi-o[i])/d[i];enter=Math.max(enter,Math.min(s,t));exit=Math.min(exit,Math.max(s,t));if(enter>exit)break;}}
 if(enter<=exit&&enter<=1&&exit>=0)return false;
 }return true;
}
function segment(read,a,b,width,height){
 if(!integer(a)||!integer(b)||Math.abs(a.x-b.x)+Math.abs(a.z-b.z)!==1||Math.abs(a.y-b.y)>1)return null;
 if(read(a.x,a.y-1,a.z)===AIR||read(b.x,b.y-1,b.z)===AIR)return null;
 const A=point(a),B=point(b),mid=a.y<b.y?Object.freeze({...A,y:B.y}):a.y>b.y?Object.freeze({...B,y:A.y}):null;
 const poses=Object.freeze(mid?[A,mid,B]:[A,B]);
 for(let i=1;i<poses.length;i++)if(!sweep(read,poses[i-1],poses[i],width,height))return null;
 return Object.freeze({from:A,to:B,poses,kind:a.y<b.y?'rise':a.y>b.y?'drop':'walk'});
}
function steps(read,route,width,height){
 if(!Array.isArray(route)||route.length<2||route.length>512)return null;
 const seen=new Set(),out=[];
 for(let i=0;i<route.length;i++){const v=route[i];if(!integer(v)||v.y<-209||v.y>254||seen.has(key(v)))return null;seen.add(key(v));if(i){const s=segment(read,route[i-1],v,width,height);if(!s)return null;out.push(s);}}
 return Object.freeze(out);
}

// Existing physical corridors only; return edges are retraces, not new shortcuts.
// Exact issued plan objects and a valid local gate sequence are mandatory.
function view62(w,p,bs,a,x,v,primary,open){return foldedTwelveOverlay62(w,p,bs,a,x,v,{experimental:true,primary,open});}
function join(a,b){if(!same(a.at(-1),b[0]))return null;const result=[],seen=new Map();for(const q of [...a,...b.slice(1)]){const k=key(q);if(seen.has(k)){const n=seen.get(k);for(const d of result.splice(n+1))seen.delete(key(d));}else{seen.set(k,result.length);result.push(q);}}return result;}
function make(w,p,bs,a,x,v,primary,open,id,route,kind,edge,width,height){
 const view=view62(w,p,bs,a,x,v,primary,open);if(!view)return null;const s=steps(view.cell,route,width,height);if(!s)return null;
 const rise=s.filter(t=>t.kind==='rise').length,drop=s.filter(t=>t.kind==='drop').length,cert=Object.freeze({id,kind,edge,route:Object.freeze(route.map(q=>Object.freeze({...q}))),steps:s,rise,drop,walk:s.length-rise-drop,segments:s.reduce((n,t)=>n+t.poses.length-1,0),width,height,requiresLiveMovement:true,shortcut:false});
 claims.set(cert,{w,p,bs:Object.freeze([...bs]),a,x:Object.freeze([...x]),v:Object.freeze([...v]),primary:Object.freeze([...primary]),open:Object.freeze([...open])});return cert;
}
export function certifyStacked62(w,p,bs,a,x,v,{experimental=false,primary=[],open=[],kind,reverse=false}={}){
 if(experimental!==true||typeof reverse!=='boolean'||!Array.isArray(v)||!Array.isArray(open)||!Array.isArray(primary))return null;
 const q=v.find(t=>t.kind===kind);if(!q||!open.includes(q.id))return null;
 return make(w,p,bs,a,x,v,primary,open,q.id,reverse?[...q.route].reverse():q.route,reverse?'vertical-reverse':'vertical-forward',q.edge,.6,1.8);
}
export function certifyReturn62(w,p,bs,a,x,v,{experimental=false,primary=[],open=[],from,to}={}){
 if(experimental!==true||!Array.isArray(bs)||bs.length!==2||!Array.isArray(x)||x.length!==2||!Array.isArray(v)||v.length!==3||!Array.isArray(open)||!Array.isArray(primary))return null;
 const edge=dungeonGraph15(1).edges.find(e=>e.gate==='return-verified'&&e.from===from&&e.to===to);if(!edge)return null;
 const all=[...bs,a,...x,...v],q=all.find(q=>q.edge.to===from),parent=q&&all.find(t=>t.edge.to===q.edge.from);if(!q||!parent||parent.edge.from!==to||!open.includes(q.id)||!open.includes(parent.id))return null;
 const route=join([...q.route].reverse(),[...parent.route].reverse());if(!route)return null;
 return make(w,p,bs,a,x,v,primary,open,q.id+':return:'+to,route,'return-retrace',edge,.6,1.8);
}
// Revision-bound ordered observations, never a durable owner receipt or teleport.
export function foldedRoutePreview62(w,cert,{experimental=false,revision=0}={}){
 const q=claims.get(cert);if(experimental!==true||q?.w!==w||!Number.isSafeInteger(revision)||revision<0||revision>Number.MAX_SAFE_INTEGER-cert.segments)return null;
 let current=Object.freeze({revision,index:0,substep:0,position:cert.steps[0].from,complete:false}),closed=false;
 return Object.freeze({snapshot:()=>current,advance(s,e){
 if(closed||s!==current||s.complete||!e||e.expectedRevision!==s.revision||e.dimension!=='aetherwilds_v1'||e.resident!==true||e.pending!==false||e.certificate!==cert||!same(e.from,s.position))return null;
 const step=cert.steps[s.index],next=step.poses[s.substep+1];if(!same(e.to,next))return null;
 const end=s.substep+1===step.poses.length-1,index=end?s.index+1:s.index;
 current=Object.freeze({revision:s.revision+1,index,substep:end?0:s.substep+1,position:next,complete:index===cert.steps.length});return current;
 },close(s){if(closed||s!==current)return false;closed=true;return true;}});
}
