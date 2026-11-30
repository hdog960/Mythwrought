// Read-only physical admission evidence from the actual committed GI2 state.
// An absent tombstone never authorizes natural placement; architecture is untouched.
import {gameplayTransition} from './gameplay-transactions.mjs';
import {createContinuityCodec} from '../age-of-ancients/portable-continuity.mjs';
import {knownLifecycle} from '../age-of-ancients/blessing-policy.mjs';
const codec=createContinuityCodec();
export async function inspectCanonicalAncientStatues({world,worldKey,actorId,identities,isCurrent}={}){
 try{
  if(typeof isCurrent!=='function'||!isCurrent()||!world?.isCurrent()||!Array.isArray(identities)||!identities.length||identities.length>128||new Set(identities).size!==identities.length||identities.some(id=>knownLifecycle.parseIdentity(id)?.worldKey!==worldKey)||world.host.readContext()?.actorId!==actorId)return null;
  const ids=[...identities],snap=await world.transactions.snapshot();
  if(!isCurrent()||!world.isCurrent()||!snap?.ok)return null;
  const checked=gameplayTransition(snap.raw,{kind:'snapshot'},world.host).result;
  if(!checked.ok||checked.revision!==snap.revision||checked.raw!==snap.raw||world.host.readContext()?.actorId!==actorId)return null;
  const state=JSON.parse(JSON.parse(checked.raw).state),anc=codec.decode(state.ancientsEncoded,{worldKey,actorId});
  const rows=new Map(anc.records.map(r=>[r.identity,r]));
  const results=ids.map(identity=>{const r=rows.get(identity);return Object.freeze({identity,recordRevision:r?.revision??null,suppressStatue:r?.destroyed===true,status:r?.destroyed?'permanently-destroyed':'not-tombstoned',placementAuthorized:false});});
  if(!isCurrent()||!world.isCurrent())return null;
  return Object.freeze({scope:Object.freeze({...world.host.scope}),revision:checked.revision,statues:Object.freeze(results)});
 }catch{return null;}
}
