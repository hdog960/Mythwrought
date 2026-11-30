import {architecture20} from './architecture-twenty.mjs';
import {architecture19} from './architecture-nineteen.mjs';
import {architecture17} from './architecture-seventeen.mjs';
import {architecture16} from './architecture-sixteen.mjs';
import {guardedTree11} from './settlement-eleven.mjs';
import {skullRuin11,raiderCamp11} from './architecture-eleven.mjs';
import {PEACEFUL_ROLES,RAIDER_ROLES,occupationIntent10} from './civilization-ten.mjs';
const key=(x,y,z)=>[x,y,z].join(',');
function route(room,from,to){
 const cells=new Set(room.cells.map(v=>key(v.x,v.y,v.z))),safe=v=>cells.has(key(v.x,v.y-1,v.z))&&!cells.has(key(v.x,v.y,v.z))&&!cells.has(key(v.x,v.y+1,v.z));
 if(!safe(from)||!safe(to))return null;
 const start=key(from.x,from.y,from.z),goal=key(to.x,to.y,to.z),prev=new Map([[start,null]]),q=[start];
 for(let i=0;i<q.length;i++){const k=q[i];if(k===goal){const out=[];for(let j=k;j!==null;j=prev.get(j)){const [x,y,z]=j.split(',').map(Number);out.push(Object.freeze({x,y,z}));}return Object.freeze(out.reverse());}
 const [x,y,z]=k.split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const v={x:x+dx,y,z:z+dz},n=key(v.x,v.y,v.z);if(!prev.has(n)&&safe(v)){prev.set(n,k);q.push(n);}}}return null;
}
const peaceful={
 'aw:bark-smith':[0,'forge-anvil'],'aw:sap-gardener':[1,'orchard-bed'],'aw:grove-cook':[2,'cook-bench'],'aw:story-singer':[3,'council-seat']
};
const raiders={
 'aw:dune-scout':['camp',0,-3],'aw:skull-guard':['skull',0,0],'aw:sand-spearman':['camp',0,3],'aw:sun-archer':['lookout',0,0],'aw:bone-bruiser':['skull',0,3],'aw:raid-captain':['camp',0,0]
};
export function occupationRoute20(id,{resident=false,biome,threat=false,targetVisible=false}={}){
 const role=[...PEACEFUL_ROLES,...RAIDER_ROLES].find(r=>r.id===id);if(!role||resident!==true||biome!==(role.kind==='peaceful'?'elderwood':'golden-savannah')||role.kind==='peaceful'&&threat)return null;
 let building,from,to;
 if(peaceful[id]){const [k,kind]=peaceful[id];building=architecture20(1,k);from=building.entrances[0];to=building.stations.find(s=>s.kind===kind).approach;}
 else if(id==='aw:canopy-steward'){building=guardedTree11(0);from=building.deckEntry;to=building.homes[0];}
 else if(id==='aw:bridge-keeper'){building=architecture16(1,3);from=building.entrances[0];to=building.entrances[1];}
 else if(id==='aw:root-scout'){building=architecture17(1,5);from=building.entrances[0];to={x:0,y:1,z:0};}
 else if(raiders[id]){const [kind,x,z]=raiders[id];building=kind==='camp'?raiderCamp11(0):kind==='skull'?skullRuin11(0):architecture17(5,5);from=building.entrances[0];to={x,y:1,z};}
 else return null;
 const path=route(building,from,to);if(!path)return null;
 return Object.freeze({id,building:building.id,route:path,intent:Object.freeze(occupationIntent10(id,{resident,biome,threat,targetVisible,workplace:role.workplace})),requiresOwner:true});
}
