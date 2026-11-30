import {BIOMES} from './provider.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
import {puzzleStart22,puzzleStep22} from './puzzles-twentytwo.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),issued=new WeakMap(),cache=new Map(),arrivals=new WeakMap();
const fail=reason=>Object.freeze({reason,plan:null});
function rotate(u,v,r){for(let i=0;i<r;i++)[u,v]=[-v,u];return [u,v];}
export function diagnoseCompact33(w,x,y,z,{experimental=false,kind='three',rotation=0}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||!['three','four'].includes(kind)||![x,y,z,rotation].every(Number.isSafeInteger)||rotation<0||rotation>3||Math.abs(x)>1e7||Math.abs(z)>1e7||y< -150||y> -25)return fail('boundary');
 const b=BIOMES.indexOf(w.surface(x,z).biome);if(b<0)return fail('biome');
 if(w.cell(x,y,z)!==AIR||w.cell(x,y+1,z)!==AIR||w.cell(x,y-1,z)===AIR)return fail('anchor');
 const bk=b+':'+kind;if(!cache.has(bk)){const rows=roomCatalog19(b);rows[1]=deviceTrial23(b);const a=rows[0];const rx=Math.max(...a.cells.map(c=>Math.abs(c.x)))+1,rz=Math.max(...a.cells.map(c=>Math.abs(c.z)))+1,h=Math.max(...a.cells.map(c=>c.y))+1;let rooms=[{a,offset:rz+1,rx,rz,h}],B=2*rz+1,R=rx,H=h;
 for(let index=1;index<(kind==='three'?3:4);index++){const t=rows[index],tx=Math.max(...t.cells.map(c=>Math.abs(c.x)))+1,tz=Math.max(...t.cells.map(c=>Math.abs(c.z)))+1,th=Math.max(...t.cells.map(c=>c.y))+1;rooms.push({a:t,offset:B+5+tz,rx:tx,rz:tz,h:th});B+=5+2*tz;R=Math.max(R,tx);H=Math.max(H,th);}
 const authored=new Map();for(const {a,offset} of rooms)for(const c of a.cells)authored.set(key(c.x,c.y,c.z+offset),c.material);
 const profiles=Array.from({length:B+1},(_,v)=>{const room=rooms.find(r=>Math.abs(v-r.offset)<=r.rz);return room?{R:room.rx,H:room.h}:{R:2,H:4};});
 cache.set(bk,{rooms,R,B,H,authored,profiles});}
 const {rooms,R,B,H,authored,profiles}=cache.get(bk),mat=allocation17()[b].ids.at(-1),cy=y-1,volume=profiles.slice(1).reduce((n,p)=>n+(2*p.R+1)*(p.H+1),0),rectangularVolume=(R*2+1)*B*(H+1);
 if(volume>96000)return fail('volume');
 const world=(u,v)=>{const [dx,dz]=rotate(u,v,rotation);return [x+dx,z+dz];};
 const corners=[world(-R,1),world(R,1),world(-R,B),world(R,B)],L=Math.min(...corners.map(q=>q[0])),right=Math.max(...corners.map(q=>q[0])),F=Math.min(...corners.map(q=>q[1])),back=Math.max(...corners.map(q=>q[1]));
 if(!arrivals.has(w))arrivals.set(w,w.arrival());const ar=arrivals.get(w);if(Math.floor(ar.x)+8>=L&&Math.floor(ar.x)-8<=right&&Math.floor(ar.z)+8>=F&&Math.floor(ar.z)-8<=back)return fail('arrival');
 for(let j=Math.floor((F-2)/256);j<=Math.floor((back+2)/256);j++)for(let i=Math.floor((L-2)/256);i<=Math.floor((right+2)/256);i++){const e=w.entrance(i,j);if(e&&e.start-2<=right&&e.end+5>=L&&e.z-4<=back&&e.z+4>=F-1)return fail('ramp');}
 for(let j=Math.floor((F-2)/128);j<=Math.floor((back+2)/128);j++)for(let i=Math.floor((L-2)/128);i<=Math.floor((right+2)/128);i++)for(const q of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(q.x>=L-2&&q.x<=right+2&&q.z>=F-2&&q.z<=back+2)return fail('deep-route');
 for(let j=Math.floor(F/192);j<=Math.floor(back/192);j++)for(let i=Math.floor(L/192);i<=Math.floor(right/192);i++)if(w.wonderSite(i,j))return fail('wonder');
 const changes=new Map();let carved=0,lined=0;
 // Preflight columns before expensive cell loop.
 for(let v=1;v<=B;v++)for(let u=-profiles[v].R;u<=profiles[v].R;u++){const [xx,zz]=world(u,v),s=w.surface(xx,zz);if(s.biome!==BIOMES[b])return fail('mixed-biome');if(s.height<cy+profiles[v].H+8)return fail('cover');if(w.cell(xx,cy+profiles[v].H+1,zz)===AIR)return fail('roof-void');if(w.cell(xx,cy-1,zz)===AIR)return fail('floor-void');}
 for(let v=1;v<=B;v++)for(let u=-profiles[v].R;u<=profiles[v].R;u++){const [xx,zz]=world(u,v),s=w.surface(xx,zz);for(let dy=0;dy<=profiles[v].H;dy++){const yy=cy+dy,old=w.cell(xx,yy,zz);if(old!==AIR&&old!==s.stone)return fail('non-rock');const boundary=Math.abs(u)===profiles[v].R||v===1||v===B||[profiles[v-1],profiles[v+1]].some(q=>!q||Math.abs(u)>q.R||dy>q.H),opening=u===0&&v===1&&dy>=1&&dy<=3;
 const next=authored.get(key(u,dy,v))??(dy===0||dy===profiles[v].H||boundary&&!opening?mat:AIR);if(next===old)continue;if(next===AIR)carved++;else lined++;changes.set(key(xx,yy,zz),Object.freeze({x:xx,y:yy,z:zz,old,material:next}));}}
 const cell=(xx,yy,zz)=>changes.get(key(xx,yy,zz))?.material??w.cell(xx,yy,zz),route=[];
 for(let v=0;v<=rooms.at(-1).offset;v++){const [xx,zz]=world(0,v);if(cell(xx,y-1,zz)===AIR||cell(xx,y,zz)!==AIR||cell(xx,y+1,zz)!==AIR)return fail('route');route.push(Object.freeze({x:xx,y,z:zz}));}
 const plan=Object.freeze({id:'aw:compact33:'+kind+':'+w.metadata.seed+':'+[x,y,z,rotation].join(':'),kind,biome:BIOMES[b],rotation,roomIds:Object.freeze(rooms.map(q=>q.a.id)),anchors:Object.freeze(rooms.map(q=>{const [xx,zz]=world(0,q.offset);return Object.freeze({x:xx,y,z:zz});})),bounds:Object.freeze({L,R:right,F,B:back,minY:cy,maxY:cy+H}),route:Object.freeze(route),volume,rectangularVolume,carved,lined,changes:changes.size});issued.set(plan,{w,changes,rooms,R,B,H,profiles,mat,x,y,z,b});return Object.freeze({reason:'admitted',plan});
}

const views=new WeakMap(),states=new WeakMap();
export function compactOverlay33(w,p,{experimental=false,open=[]}={}){
 const q=issued.get(p);if(experimental!==true||q?.w!==w||!Array.isArray(open)||new Set(open).size!==open.length||open.some(i=>!Number.isInteger(i)||i<0||i>=q.rooms.length-1))return null;
 const changes=new Map(q.changes),gates=[],devices=[],y0=q.y-1,transform=(u,y,v)=>{const [dx,dz]=rotate(u,v,p.rotation);return {x:q.x+dx,y:y0+y,z:q.z+dz};};
 const read=(x,y,z)=>changes.get(key(x,y,z))?.material??w.cell(x,y,z);
 for(let i=0;i<q.rooms.length-1;i++){
 const r=q.rooms[i],v=r.offset+Math.max(...r.a.cells.map(c=>Math.abs(c.z)))+3,cells=[];
 for(let u=-q.profiles[v].R+1;u<q.profiles[v].R;u++)for(let y=1;y<q.profiles[v].H;y++){
 const c=transform(u,y,v);if(read(c.x,c.y,c.z)!==AIR)return null;
 const hole=u===0&&y<=3;if(hole)cells.push(Object.freeze(c));if(!hole||!open.includes(i))changes.set(key(c.x,c.y,c.z),Object.freeze({...c,old:w.cell(c.x,c.y,c.z),material:q.mat}));
 }
 gates.push(Object.freeze({id:i,from:p.roomIds[i],to:p.roomIds[i+1],cells:Object.freeze(cells)}));
 }
 for(const d of q.rooms[1].a.devices){const t=v=>Object.freeze(transform(v.x,v.y,v.z+q.rooms[1].offset));devices.push(Object.freeze({...d,approach:t(d.approach),interaction:t(d.interaction),cells:Object.freeze(d.cells.map(t))}));}
 const view=Object.freeze({metadata:Object.freeze({...w.metadata,structureExperiment:1}),plan:p,open:Object.freeze([...open]),cell:read,changes:Object.freeze([...changes.values()]),gates:Object.freeze(gates),devices:Object.freeze(devices)});views.set(view,q);return view;
}
// Local progression preview; only issued state can progress, no owner settlement.
export function startCompact33(w,p,revision){
 const q=issued.get(p);if(q?.w!==w)return null;const puzzle=puzzleStart22(q.b,revision);if(!puzzle)return null;
 const s=Object.freeze({revision,open:Object.freeze([]),puzzle,room:0});states.set(s,{w,p});return s;
}
export function advanceCompact33(w,p,s,e){
 const q=issued.get(p),ref=states.get(s);if(!q||ref?.w!==w||ref.p!==p||!e||e.expectedRevision!==s.revision||s.revision===Number.MAX_SAFE_INTEGER||e.resident!==true||e.pending!==false||e.dimension!=='aetherwilds_v1')return null;
 let next;
 if(e.kind==='gate'){
 const index=s.open.length;if(index>=q.rooms.length-1||e.gate!==index||e.from!==p.roomIds[index]||e.to!==p.roomIds[index+1]||index===1&&!s.puzzle.complete)return null;
 next=Object.freeze({...s,revision:s.revision+1,open:Object.freeze([...s.open,index]),room:index+1});
 }else if(e.kind==='puzzle'&&s.room===1){
 const view=compactOverlay33(w,p,{experimental:true,open:s.open}),d=view?.devices.find(v=>v.id===e.device);if(!d||!e.position||!e.hit||!['x','y','z'].every(k=>e.position[k]===d.approach[k]&&e.hit[k]===d.interaction[k]))return null;
 const a=p.anchors[1],[x,z]=rotate(e.position.x-a.x,e.position.z-a.z,(4-p.rotation)%4);
 const puzzle=puzzleStep22(q.b,s.puzzle,{...e,room:p.roomIds[1],expectedRevision:s.puzzle.revision,position:{x,y:e.position.y-a.y+1,z},marker:d.marker,observedMaterial:view.cell(e.position.x,e.position.y-1,e.position.z)});
 if(!puzzle)return null;next=Object.freeze({...s,revision:s.revision+1,puzzle});
 }else return null;
 states.set(next,ref);return next;
}
