import {BIOMES} from './provider.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {architecture10} from './architecture-ten.mjs';
import {architecture11} from './architecture-eleven.mjs';
import {architecture12} from './architecture-twelve.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const AIR='aw:air',key=(x,y,z)=>[x,y,z].join(','),issued=new WeakMap(),cache=new Map(),arrivals=new WeakMap();
const fail=reason=>Object.freeze({reason,plan:null});
function rotate(u,v,r){for(let i=0;i<r;i++)[u,v]=[-v,u];return [u,v];}
export function diagnoseFamily28(w,x,y,z,{experimental=false,kind='family10',rotation=0}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||!['family10','family11','family12'].includes(kind)||![x,y,z,rotation].every(Number.isSafeInteger)||rotation<0||rotation>3||Math.abs(x)>1e7||Math.abs(z)>1e7||y< -150||y> -25)return fail('boundary');
 const b=BIOMES.indexOf(w.surface(x,z).biome);if(b<0)return fail('biome');
 if(w.cell(x,y,z)!==AIR||w.cell(x,y+1,z)!==AIR||w.cell(x,y-1,z)===AIR)return fail('anchor');
 const bk=b+':'+kind;if(!cache.has(bk)){const rows=roomCatalog19(b),a=kind==='family10'?architecture10(b,true):kind==='family11'?architecture11(b,true):architecture12(b,true);const rx=Math.max(...a.cells.map(c=>Math.abs(c.x)))+1,rz=Math.max(...a.cells.map(c=>Math.abs(c.z)))+1,h=Math.max(...a.cells.map(c=>c.y))+1;let rooms=[{a,offset:rz+1}],B=2*rz+1,R=rx,H=h;
 if(kind==='entry-trial'){const t=rows[1],tx=Math.max(...t.cells.map(c=>Math.abs(c.x)))+1,tz=Math.max(...t.cells.map(c=>Math.abs(c.z)))+1,th=Math.max(...t.cells.map(c=>c.y))+1;rooms.push({a:t,offset:B+5+tz});B+=5+2*tz;R=Math.max(R,tx);H=Math.max(H,th);}
 const authored=new Map();for(const {a,offset} of rooms)for(const c of a.cells)authored.set(key(c.x,c.y,c.z+offset),c.material);
 cache.set(bk,{rooms,R,B,H,authored});}
 const {rooms,R,B,H,authored}=cache.get(bk),mat=allocation17()[b].ids.at(-1),cy=y-1,volume=(R*2+1)*B*(H+1);
 if(volume>(kind==='entry-trial'?48000:24000))return fail('volume');
 const world=(u,v)=>{const [dx,dz]=rotate(u,v,rotation);return [x+dx,z+dz];};
 const corners=[world(-R,1),world(R,1),world(-R,B),world(R,B)],L=Math.min(...corners.map(q=>q[0])),right=Math.max(...corners.map(q=>q[0])),F=Math.min(...corners.map(q=>q[1])),back=Math.max(...corners.map(q=>q[1]));
 if(!arrivals.has(w))arrivals.set(w,w.arrival());const ar=arrivals.get(w);if(Math.floor(ar.x)+8>=L&&Math.floor(ar.x)-8<=right&&Math.floor(ar.z)+8>=F&&Math.floor(ar.z)-8<=back)return fail('arrival');
 for(let j=Math.floor((F-2)/256);j<=Math.floor((back+2)/256);j++)for(let i=Math.floor((L-2)/256);i<=Math.floor((right+2)/256);i++){const e=w.entrance(i,j);if(e&&e.start-2<=right&&e.end+5>=L&&e.z-4<=back&&e.z+4>=F-1)return fail('ramp');}
 for(let j=Math.floor((F-2)/128);j<=Math.floor((back+2)/128);j++)for(let i=Math.floor((L-2)/128);i<=Math.floor((right+2)/128);i++)for(const q of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(q.x>=L-2&&q.x<=right+2&&q.z>=F-2&&q.z<=back+2)return fail('deep-route');
 for(let j=Math.floor(F/192);j<=Math.floor(back/192);j++)for(let i=Math.floor(L/192);i<=Math.floor(right/192);i++)if(w.wonderSite(i,j))return fail('wonder');
 const changes=new Map();let carved=0,lined=0;
 // Preflight columns before expensive cell loop.
 for(let v=1;v<=B;v++)for(let u=-R;u<=R;u++){const [xx,zz]=world(u,v),s=w.surface(xx,zz);if(s.biome!==BIOMES[b])return fail('mixed-biome');if(s.height<cy+H+8)return fail('cover');if(w.cell(xx,cy+H+1,zz)===AIR)return fail('roof-void');if(w.cell(xx,cy-1,zz)===AIR)return fail('floor-void');}
 for(let v=1;v<=B;v++)for(let u=-R;u<=R;u++){const [xx,zz]=world(u,v),s=w.surface(xx,zz);for(let dy=0;dy<=H;dy++){const yy=cy+dy,old=w.cell(xx,yy,zz);if(old!==AIR&&old!==s.stone)return fail('non-rock');const boundary=Math.abs(u)===R||v===1||v===B,opening=u===0&&v===1&&dy>=1&&dy<=3;
 const next=authored.get(key(u,dy,v))??(dy===0||dy===H||boundary&&!opening?mat:AIR);if(next===old)continue;if(next===AIR)carved++;else lined++;changes.set(key(xx,yy,zz),Object.freeze({x:xx,y:yy,z:zz,old,material:next}));}}
 const cell=(xx,yy,zz)=>changes.get(key(xx,yy,zz))?.material??w.cell(xx,yy,zz),route=[];
 for(let v=0;v<=rooms.at(-1).offset;v++){const [xx,zz]=world(0,v);if(cell(xx,y-1,zz)===AIR||cell(xx,y,zz)!==AIR||cell(xx,y+1,zz)!==AIR)return fail('route');route.push(Object.freeze({x:xx,y,z:zz}));}
 const plan=Object.freeze({id:'aw:underground28:'+kind+':'+w.metadata.seed+':'+[x,y,z,rotation].join(':'),kind,biome:BIOMES[b],rotation,roomIds:Object.freeze(rooms.map(q=>q.a.id)),anchors:Object.freeze(rooms.map(q=>{const [xx,zz]=world(0,q.offset);return Object.freeze({x:xx,y,z:zz});})),bounds:Object.freeze({L,R:right,F,B:back,minY:cy,maxY:cy+H}),route:Object.freeze(route),volume,carved,lined,changes:changes.size});issued.set(plan,{w,changes});return Object.freeze({reason:'admitted',plan});
}
export function familyUnderground28(w,p,{experimental=false}={}){const q=issued.get(p);if(experimental!==true||q?.w!==w)throw Error('exact issued plan required');return Object.freeze({metadata:Object.freeze({...w.metadata,structureExperiment:1}),changes:Object.freeze([...q.changes.values()]),cell:(x,y,z)=>q.changes.get(key(x,y,z))?.material??w.cell(x,y,z)});}