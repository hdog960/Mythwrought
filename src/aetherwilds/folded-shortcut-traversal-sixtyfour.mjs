import {foldedCompleteOverlay63} from './folded-complete-controller-sixtythree.mjs';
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


// Fixed player-sized body, source-issued geometry, exact gate stage.
// No arbitrary read callback, player teleport or canonical movement authority.
export function certifyShortcut64(w,p,bs,a,x,v,shortcuts,seal,{experimental=false,primary=[],open=[],returns=[],id,reverse=false}={}){
 if(experimental!==true||typeof reverse!=='boolean'||!Array.isArray(shortcuts)||!Array.isArray(returns)||!returns.includes(id))return null;
 const q=shortcuts.find(t=>t.id===id);if(!q)return null;
 const view=foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns});if(!view)return null;
 const route=reverse?[...q.route].reverse():q.route,s=steps(view.cell,route,.6,1.8);if(!s)return null;
 const rise=s.filter(t=>t.kind==='rise').length,drop=s.filter(t=>t.kind==='drop').length;
 const cert=Object.freeze({id,reverse,edge:q.edge,route:Object.freeze(route.map(t=>Object.freeze({...t}))),steps:s,rise,drop,walk:s.length-rise-drop,segments:s.reduce((n,t)=>n+t.poses.length-1,0),width:.6,height:1.8,requiresLiveMovement:true});
 claims.set(cert,{w,p,bs:Object.freeze([...bs]),a,x:Object.freeze([...x]),v:Object.freeze([...v]),shortcuts:Object.freeze([...shortcuts]),seal,primary:Object.freeze([...primary]),open:Object.freeze([...open]),returns:Object.freeze([...returns])});return cert;
}
// Explicit closed gate witness: both crossing directions must collide at the
// actual gate, and opening it must permit the identical swept segments.
export function shortcutGateWitness64(w,p,bs,a,x,v,shortcuts,seal,{experimental=false,index}={}){
 if(experimental!==true||!Number.isInteger(index)||index<0||index>=4||!Array.isArray(shortcuts)||shortcuts.length!==4)return null;
 const primary=[0,1,2],open=[...bs,a,...x,...v].map(q=>q.id),returns=shortcuts.slice(0,index).map(q=>q.id),q=shortcuts[index],before=foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns}),after=foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns:[...returns,q.id]});if(!before||!after)return null;
 const j=q.route.findIndex(c=>same(c,q.gate[0]));if(j<1||j>=q.route.length-1)return null;const a0=q.route[j-1],g=q.route[j],b=q.route[j+1];
 if(a0.y!==g.y||b.y!==g.y||Math.abs(a0.x-b.x)+Math.abs(a0.z-b.z)!==2||a0.x!==b.x&&a0.z!==b.z)return null;
 const A=point(a0),B=point(b);
 if(sweep(before.cell,A,B,.6,1.8)||sweep(before.cell,B,A,.6,1.8)||!sweep(after.cell,A,B,.6,1.8)||!sweep(after.cell,B,A,.6,1.8))return null;
 return Object.freeze({id:q.id,from:A,to:B,closedDenied:true,openBoth:true,gate:q.gate});
}
export function shortcutCertificateMatches64(w,cert,stage){
 const q=claims.get(cert);return !!q&&q.w===w&&stage?.siteId===q.p.id&&Array.isArray(stage.primary)&&Array.isArray(stage.open)&&Array.isArray(stage.returns)&&['primary','open','returns'].every(k=>q[k].length===stage[k].length&&q[k].every((v,i)=>v===stage[k][i]));
}
