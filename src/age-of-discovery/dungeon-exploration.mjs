// AD2 original Forgotten Depths room discovery observation. Owner validates physical presence and canonical discovered state; never issues a receipt.
import {validateGraph} from '../forgotten-depths/graph.mjs';
import {validateDungeonState} from '../forgotten-depths/state.mjs';
export function dungeonExplorationCatalog(){
 return [{id:"discovery:quest:forgotten-passages",version:1,name:"Forgotten Passages",description:"Discover previously unrecorded rooms in a verified dungeon.",repeatable:true,prerequisites:[],stages:[[{id:"discovery:objective:forgotten-passages",kind:"dungeon-room-discovered",sourceRef:"discovery:source:dungeon-room",target:5,optional:false}]]}];
}

export function observeDungeonRoom({graph,binding,host,roomId}){
 const fail=reason=>({ok:false,reason});
 try{
 if(validateGraph(graph)!==true&&validateGraph(graph)===false)return fail("invalid-graph");
 const room=graph.rooms.find(r=>r.id===roomId);
 if(!room||binding.identity.dungeonId!==graph.dungeonId||binding.identity.layoutDigest!==graph.digest||host.verifyBinding(graph,binding)!==true)return fail("unverified-layout");
 const a=host.read(),before=JSON.stringify(a),scope=a.scope;
 if(!scope||!["worldId","profileId","generation","actorId"].every(k=>typeof scope[k]==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(scope[k]))||a.mode!=="survival"||a.active!==true||a.resident!==true||a.roomId!==roomId||a.layoutDigest!==graph.digest||typeof a.sourceRevision!=="string"||!/^[A-Za-z0-9:._/-]{1,128}$/.test(a.sourceRevision)||host.verifyPresence(a,room,binding)!==true)return fail("unverified-presence");
 const state=validateDungeonState(a.dungeon,binding.identity,binding.catalog);
 if(!state.discovered.includes(roomId))return fail("not-discovered-by-owner");
 const semanticId=graph.dungeonId+"/"+graph.digest+"/"+roomId;
 if(semanticId.length>128||!/^[A-Za-z0-9:._/-]+$/.test(semanticId)||JSON.stringify(host.read())!==before||JSON.stringify(a)!==before)return fail("changed-observation");
 return {ok:true,observation:{scope:{...scope},sourceRevision:a.sourceRevision,semanticId,kind:"dungeon-room-observed",sourceType:"dungeon-room"}};
 }catch{return fail("unavailable");}
}
