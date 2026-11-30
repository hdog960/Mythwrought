import {BIOMES} from './provider.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {architecture9} from './architecture-nine.mjs';
import {allocation17} from './materials-seventeen.mjs';
import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
const key=(x,y,z)=>[x,y,z].join(','),issued=new WeakMap(),blueprints=new Map(),arrivals=new WeakMap();
const AIR='aw:air';
// Explicit bounded rock-only excavation in an isolated natural provider, never a save edit.
// Anchor is an already natural supported cave walking position, immediately outside the shell.
export function planUnderground24(w,x,y,z,{experimental=false,kind='dungeon-entry'}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||hasOverlay16(w.metadata)||!['dungeon-entry','crypt'].includes(kind)||![x,y,z].every(Number.isSafeInteger)||Math.abs(x)>1e7||Math.abs(z)>1e7||y< -150||y> -25)return null;
 const b=BIOMES.indexOf(w.surface(x,z).biome);if(b<0)return null;
 if(w.cell(x,y,z)!==AIR||w.cell(x,y+1,z)!==AIR||w.cell(x,y-1,z)===AIR)return null;
 const bk=b+':'+kind;if(!blueprints.has(bk))blueprints.set(bk,kind==='crypt'?architecture9(b,true):roomCatalog19(b)[0]);const a=blueprints.get(bk),mat=allocation17()[b].ids.at(-1);
 const rx=Math.max(...a.cells.map(v=>Math.abs(v.x)))+1,rz=Math.max(...a.cells.map(v=>Math.abs(v.z)))+1,h=Math.max(...a.cells.map(v=>v.y))+1,cy=y-1,cz=z+rz+1;
 const L=x-rx,R=x+rx,F=cz-rz,B=cz+rz;
 if(!arrivals.has(w))arrivals.set(w,w.arrival());const ar=arrivals.get(w);if(Math.floor(ar.x)+8>=L&&Math.floor(ar.x)-8<=R&&Math.floor(ar.z)+8>=F&&Math.floor(ar.z)-8<=B)return null;
 for(let j=Math.floor((F-2)/256);j<=Math.floor((B+2)/256);j++)for(let i=Math.floor((L-2)/256);i<=Math.floor((R+2)/256);i++){const e=w.entrance(i,j);if(e&&e.start-2<=R&&e.end+5>=L&&e.z-4<=B&&e.z+4>=F-1)return null;}
 for(let j=Math.floor((F-2)/128);j<=Math.floor((B+2)/128);j++)for(let i=Math.floor((L-2)/128);i<=Math.floor((R+2)/128);i++)for(const q of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(q.x>=L-2&&q.x<=R+2&&q.z>=F-2&&q.z<=B+2)return null;
 for(let j=Math.floor(F/192);j<=Math.floor(B/192);j++)for(let i=Math.floor(L/192);i<=Math.floor(R/192);i++)if(w.wonderSite(i,j))return null;
 const authored=new Map(a.cells.map(v=>[key(v.x,v.y,v.z),v.material])),changes=new Map(),volume=(R-L+1)*(B-F+1)*(h+1);if(volume>24000)return null;
 let carved=0,lined=0;
 for(let zz=F;zz<=B;zz++)for(let xx=L;xx<=R;xx++){
 const s=w.surface(xx,zz);if(s.biome!==BIOMES[b]||s.height<cy+h+8||w.cell(xx,cy+h+1,zz)===AIR||w.cell(xx,cy-1,zz)===AIR)return null;
 for(let dy=0;dy<=h;dy++){const yy=cy+dy,old=w.cell(xx,yy,zz);if(old!==AIR&&old!==s.stone)return null;
 const boundary=xx===L||xx===R||zz===F||zz===B,opening=xx===x&&zz===F&&dy>=1&&dy<=3;
 const next=authored.get(key(xx-x,dy,zz-cz))??(dy===0||dy===h||boundary&&!opening?mat:AIR);
 if(next===old)continue;if(next===AIR)carved++;else lined++;changes.set(key(xx,yy,zz),Object.freeze({x:xx,y:yy,z:zz,old,material:next}));}}
 const cell=(xx,yy,zz)=>changes.get(key(xx,yy,zz))?.material??w.cell(xx,yy,zz);
 const route=[];for(let zz=z;zz<=cz;zz++){if(cell(x,y-1,zz)===AIR||cell(x,y,zz)!==AIR||cell(x,y+1,zz)!==AIR)return null;route.push(Object.freeze({x,y,z:zz}));}
 const plan=Object.freeze({id:'aw:underground24:'+kind+':'+w.metadata.seed+':'+x+':'+y+':'+z,kind,building:a.id,biome:BIOMES[b],x,y,z,center:Object.freeze({x,y:cy,z:cz}),bounds:Object.freeze({L,R,F,B,minY:cy,maxY:cy+h}),route:Object.freeze(route),volume,carved,lined,changes:changes.size});issued.set(plan,{w,changes});return plan;
}
export function undergroundOverlay24(w,p,{experimental=false}={}){const q=issued.get(p);if(experimental!==true||q?.w!==w)throw Error('exact issued plan required');return Object.freeze({metadata:Object.freeze({...w.metadata,structureExperiment:1}),changes:Object.freeze([...q.changes.values()]),cell:(x,y,z)=>q.changes.get(key(x,y,z))?.material??w.cell(x,y,z)});}
