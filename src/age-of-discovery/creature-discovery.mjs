// AD2 original creature observation; actual canonical species identity and owner natural-spawn/visibility witness required. No receipt authority.
import {getSpecies} from '../mobs/species.mjs';
export function creatureDiscoveryCatalog(){return [{id:"discovery:quest:wildlife-census",version:1,name:"Wildlife Census",description:"Observe ten distinct naturally occurring original creature species.",repeatable:false,prerequisites:[],stages:[[{id:"discovery:objective:wildlife-census",kind:"creature-discovered",sourceRef:"discovery:source:original-creature",target:10,optional:false}]]}];}

export function observeOriginalCreature(host,actorId){
 try{
 const tok=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v),a=host.read(actorId),bytes=JSON.stringify(a);
 if(!tok(actorId)||!a||!["worldId","profileId","generation","actorId"].every(k=>tok(a.scope?.[k]))||a.mode!=="survival"||a.active!==true||a.resident!==true||a.visible!==true||a.natural!==true||a.encounter!==false||!tok(a.sourceRevision)||a.creature?.id!==actorId||!["active","idle"].includes(a.creature.state)||!(a.creature.health>0)||!Array.isArray(a.creature.position)||a.creature.position.length!==3||!a.creature.position.every(Number.isFinite))return {ok:false};
 const species=getSpecies(a.creature.species?.id);
 if(!species||a.creature.species!==species||species.implementation!=="preview"||host.verifyNaturalActor(a,species)!==true||JSON.stringify(a)!==bytes||JSON.stringify(host.read(actorId))!==bytes)return {ok:false};
 return {ok:true,observation:{scope:{...a.scope},sourceRevision:a.sourceRevision,kind:"creature-observed",sourceType:"original-creature",semanticId:"species:"+species.id}};
 }catch{return {ok:false};}
}
