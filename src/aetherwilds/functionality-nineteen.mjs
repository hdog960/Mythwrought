import {dungeonRoom11} from './dungeon-morphology-eleven.mjs';
import {dungeonRoom12} from './dungeons-twelve.mjs';
import {dungeonRoom13} from './dungeon-thirteen.mjs';
import {dungeonRoom14} from './dungeon-fourteen.mjs';
import {dungeonRoom15,dungeonGraph15} from './dungeon-fifteen.mjs';
import {architecture18} from './architecture-eighteen.mjs';
import {architecture19} from './architecture-nineteen.mjs';
import {PEACEFUL_ROLES,RAIDER_ROLES,occupationIntent10} from './civilization-ten.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
export function roomCatalog19(b){return [dungeonRoom11(b),...[1,2,3].map(k=>dungeonRoom12(b,k)),...[0,1].map(k=>dungeonRoom13(b,k)),...[0,1].map(k=>dungeonRoom14(b,k)),...[0,1,2,3].map(k=>dungeonRoom15(b,k))];}
function floorRouter(room){
 const solid=new Set(room.cells.map(c=>key(c.x,c.y,c.z))),safe=new Set(room.cells.filter(c=>c.y===0&&!solid.has(key(c.x,1,c.z))&&!solid.has(key(c.x,2,c.z))).map(c=>key(c.x,1,c.z)));
 return (from,to)=>{
 if(!from||!to||!safe.has(key(from.x,from.y,from.z))||!safe.has(key(to.x,to.y,to.z)))return null;
 const start=key(from.x,from.y,from.z),goal=key(to.x,to.y,to.z),prev=new Map([[start,null]]),q=[start];
 for(let i=0;i<q.length;i++){const k=q[i];if(k===goal){const out=[];for(let j=k;j!==null;j=prev.get(j)){const [x,y,z]=j.split(',').map(Number);out.push(Object.freeze({x,y,z}));}return Object.freeze(out.reverse());}
 const [x,y,z]=k.split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=key(x+dx,y,z+dz);if(safe.has(n)&&!prev.has(n)){prev.set(n,k);q.push(n);}}}return null;
 };
}
export function dungeonTraversal19(b){
 const graph=dungeonGraph15(b),rooms=roomCatalog19(b),byId=new Map(rooms.map(r=>[r.id,r])),routes=[];
 for(const r of rooms){const route=floorRouter(r)(r.entrances[0],r.entrances[1]);if(!route)return null;routes.push(Object.freeze({id:r.id,route}));}
 const transitions=graph.edges.map(e=>Object.freeze({...e,departure:byId.get(e.from).entrances[1],arrival:byId.get(e.to).entrances[0]}));
 return Object.freeze({rooms:Object.freeze(routes),transitions:Object.freeze(transitions)});
}
// Local ordered trial objective. No durable progress or owner proof is minted.
// A caller supplies revision-bound observations of actual visits; an immutable preview
// reports the next objective or request to the existing host, never grants loot/unlocks.
export function trialObjectives19(b){
 const room=dungeonRoom12(b,1),route=floorRouter(room)(room.entrances[0],room.entrances[1]);if(!route)return null;
 return Object.freeze([.25,.5,.75].map((f,i)=>Object.freeze({id:room.id+':rune:'+i,position:route[Math.floor((route.length-1)*f)]})));
}
export function trialPreview19(b,state,event){
 const objectives=trialObjectives19(b),room=dungeonRoom12(b,1);
 if(!objectives||!state||!event||state.room!==room.id||event.room!==room.id||event.dimension!=='aetherwilds_v1'||event.resident!==true||event.expectedRevision!==state.revision||!Number.isSafeInteger(state.revision)||state.revision<0||state.revision===Number.MAX_SAFE_INTEGER||!Number.isInteger(state.index)||state.index<0||state.index>=objectives.length)return null;
 const target=objectives[state.index];if(event.objective!==target.id||!event.position||![event.position.x,event.position.y,event.position.z].every(Number.isSafeInteger)||key(event.position.x,event.position.y,event.position.z)!==key(target.position.x,target.position.y,target.position.z))return null;
 const index=state.index+1;return Object.freeze({kind:index===objectives.length?'request-owner-trial-verification':'candidate-trial-progress',room:room.id,index,revision:state.revision+1,expectedRevision:state.revision});
}
// Actual walking paths to available peaceful workplace fixture geometry. Unmapped roles
// remain unresolved rather than treating a generic workstation as an authentic service.
const mapped={ 'aw:root-archivist':[19,1,'record-shelf'],'aw:leaf-weaver':[19,0,'loom'],'aw:seed-trader':[18,0,'exchange-counter'],'aw:canopy-healer':[18,1,'treatment-cot'],'aw:sky-cartographer':[18,5,'chart-desk'] };
export function peacefulWorkRoute19(id,{resident=false,biome,threat=false}={}){
 const role=PEACEFUL_ROLES.find(r=>r.id===id),m=mapped[id];if(!role||!m||resident!==true||biome!=='elderwood'||threat)return null;
 const building=(m[0]===18?architecture18:architecture19)(1,m[1]),station=building.stations.find(s=>s.kind===m[2]);
 const route=floorRouter(building)(building.entrances[0],station.approach);if(!route)return null;
 return Object.freeze({role:id,building:building.id,station,route,intent:Object.freeze(occupationIntent10(id,{resident,biome,threat,workplace:role.workplace})),requiresOwner:true});
}
