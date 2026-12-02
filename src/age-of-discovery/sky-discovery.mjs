// AD2 read-only released Veilreach generator observation; natural support and physical presence are owner witnesses, not receipt authority.
import {createSkylands,SKY_FAMILIES} from '../veilreach/generation.mjs';
import {VEILREACH_GENERATOR} from '../environment-ground.mjs';
export function skyDiscoveryCatalog(){
 return [{id:"discovery:quest:skybound",version:1,name:"Skybound",description:"Set foot on three distinct natural Veilreach islands.",repeatable:false,prerequisites:[],stages:[[{id:"discovery:objective:skybound",kind:"island-discovered",sourceRef:"discovery:source:veilreach-island",target:3,optional:false}]]}];
}

export function observeVeilreachIsland(host){
 const fail=reason=>({ok:false,reason});
 try{
 const a=host.read(),before=JSON.stringify(a),scope=a?.scope;
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 if(!scope||!["worldId","profileId","generation","actorId"].every(k=>tok(scope[k]))||a.generator!==VEILREACH_GENERATOR||a.sourceVersion!=="veilreach-natural-v1"||!Number.isSafeInteger(a.seed)||!tok(a.sourceRevision)||a.mode!=="survival"||a.active!==true||a.resident!==true||a.grounded!==true||!Array.isArray(a.position)||a.position.length!==3||!a.position.every(Number.isFinite)||host.verifySource(a)!==true)return fail("unverified-source");
 const [x,y,z]=a.position.map(Math.floor),floor=y-1;
 if(floor<35||floor>232||!Number.isSafeInteger(x)||!Number.isSafeInteger(z))return fail("not-island-height");
 const sky=createSkylands(a.seed),columns=sky.nearby(x,z).map(island=>sky.shapeAt(island,x,z)).filter(Boolean).sort((a,b)=>b.top-a.top);
 const c=columns[0];if(!c||c.top!==floor||columns.filter(v=>v.top===floor).length!==1)return fail("ambiguous-or-not-surface");
 const block=sky.rockMaterial(c,x,floor,z);
 if(!block||host.verifyNaturalSupport(a,{x,y:floor,z,block,islandId:c.island.id})!==true||JSON.stringify(a)!==before||JSON.stringify(host.read())!==before)return fail("unverified-support");
 const semanticId="veilreach:"+a.seed+":"+c.island.id.replace(",","/");
 if(!tok(semanticId))return fail("invalid-identity");
 return {ok:true,observation:{scope:{...scope},sourceRevision:a.sourceRevision,semanticId,kind:"island-observed",sourceType:"veilreach-island",family:SKY_FAMILIES[c.island.family]}};
 }catch{return fail("unavailable");}
}
