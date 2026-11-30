// Original Forgotten Depths generated monument observation. Owner must verify actual installed geometry and residency; no artifact item or receipt authority.
import {buildDungeonGeometry} from '../forgotten-depths/geometry.mjs';
import {validateDungeonState} from '../forgotten-depths/state.mjs';
import {structureFor,structureCell} from '../forgotten-depths/monuments.mjs';
export function monumentCatalog(){return [{id:"discovery:quest:stone-chronicles",version:1,name:"Stone Chronicles",description:"Record five distinct monuments in verified Forgotten Depths rooms.",repeatable:false,prerequisites:[],stages:[[{id:"discovery:objective:stone-chronicles",kind:"monument-discovered",sourceRef:"discovery:source:dungeon-monument",target:5,optional:false}]]}];}

export function observeDungeonMonument({candidate,graph,binding,roomId,host}){
 try{
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v),f=host.read(),bytes=JSON.stringify(f),scope=f?.scope;
 if(!scope||!["worldId","profileId","generation","actorId"].every(k=>tok(scope[k]))||!tok(f.sourceRevision)||f.mode!=="survival"||f.active!==true||f.resident!==true||f.roomId!==roomId||f.layoutDigest!==graph.digest||binding.identity.layoutDigest!==graph.digest||binding.identity.dungeonId!==graph.dungeonId||host.verifyBinding(candidate,graph,binding)!==true)return {ok:false};
 const state=validateDungeonState(f.dungeon,binding.identity,binding.catalog);
 if(!state.discovered.includes(roomId))return {ok:false};
 const base=buildDungeonGeometry(candidate,graph),room=base.rooms.find(r=>r.id===roomId);
 if(!room||!Array.isArray(f.position)||f.position.length!==3||!f.position.every(Number.isFinite)||!f.position.every((n,i)=>n>=[room.inner.x0,room.inner.y0,room.inner.z0][i]&&n<=[room.inner.x1+1,room.inner.y1+1,room.inner.z1+1][i]))return {ok:false};
 const structure=structureFor(room,base.dungeonId);if(!structure)return {ok:false};
 const cells=[];
 for(let x=room.inner.x0;x<=room.inner.x1;x++)for(let y=room.inner.y0;y<=room.inner.y1;y++)for(let z=room.inner.z0;z<=room.inner.z1;z++){
 if(structureCell(room,structure,x,y,z))cells.push(Object.freeze([x,y,z]));if(cells.length>4096)return {ok:false};
 }
 if(!cells.length||!cells.some(c=>Math.hypot(...c.map((n,i)=>n-f.position[i]))<=12)||host.verifyInstalledMonument(f,room,structure,Object.freeze(cells))!==true||JSON.stringify(f)!==bytes||JSON.stringify(host.read())!==bytes)return {ok:false};
 const semanticId=graph.dungeonId+"/"+graph.digest+"/"+room.id;
 if(!tok(semanticId))return {ok:false};
 return {ok:true,observation:{scope:{...scope},sourceRevision:f.sourceRevision,semanticId,kind:"monument-observed",sourceType:"dungeon-monument",structureRef:structure.id}};
 }catch{return {ok:false};}
}
