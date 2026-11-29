// Run from any checkout with exact read-only RM, CP and Survival modules as arguments.
// node docs/age-of-arcana/verify-session16.mjs <rm.mjs> <cp.mjs> <health.mjs>
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {MENDERS_SIGIL as item} from '../../src/age-of-arcana/restoration-catalyst.mjs';
import {MENDERS_SIGIL_RECIPE as recipe,MENDERS_SIGIL_ACQUISITION as acquisition} from '../../src/age-of-arcana/restoration-recipe.mjs';
import {prepareMendersSigilProposal as propose} from '../../src/age-of-arcana/restoration-proposal.mjs';
const hash=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
const refs=['10354cfaae6ffa7368a94bd692f0fe428d8fd1ed','e358f21b10c5ceec4a281be4e5c049ab5aa0bb22','89bb7f3b2841a38682d17fceb43de850e54845db'];
const paths=process.argv.slice(2);assert.equal(paths.length,3);
for(let i=0;i<3;i++)assert.equal(hash(readFileSync(paths[i])),refs[i]);
const [{validateItemCatalog,catalog},{craftPreview,recipes,known},{reduceMagicalRestoration,reduceOrdinaryRecovery}]=await Promise.all(paths.map(p=>import(pathToFileURL(resolve(p)))));
assert.equal(hash(readFileSync(new URL('../../'+item.icon,import.meta.url))),'de78ba1d264efb279598671cee41d69b76dd4cbe');
let checks=0;const check=(fn)=>{fn();checks++;};
const clay=recipe.ingredients[0].itemId;
check(()=>assert.deepEqual(validateItemCatalog([...catalog,item]),[...catalog.map(r=>r.id),item.id].sort()));
check(()=>assert.throws(()=>validateItemCatalog([...catalog,item,item])));
check(()=>assert.throws(()=>validateItemCatalog([...catalog,{...item,icon:'assets/age-of-arcana/consumables/menders-sigil.svg'}])));
check(()=>assert.throws(()=>validateItemCatalog([...catalog,{...item,stackMax:0}])));
check(()=>assert.equal(catalog.find(r=>r.id===clay).acquisition.status,'pending-owner-mapping'));
check(()=>assert.equal(acquisition.status,'pending-owner-mapping'));
check(()=>assert.equal(recipe.requirements.status,'pending-owner-mapping'));
check(()=>assert.equal(recipes.some(r=>r.id===recipe.id),false));
check(()=>assert.equal(known.includes(item.id),false));
const ids=[...known,item.id];const all=[...recipes,recipe];
const stock={revision:0,applied:[],stock:{[clay]:2,[item.id]:0},capacity:{[clay]:64,[item.id]:item.stackMax}};
const request={authority:'isolated-preview',expectedRevision:0,transactionId:'ma3-craft-1',recipeId:recipe.id,stationRef:recipe.stationRef,elapsedTicks:recipe.durationTicks};
const before=JSON.stringify(stock);const first=craftPreview(stock,request,all,ids);
check(()=>assert.equal(first.ok,true));check(()=>assert.equal(first.state.stock[clay],1));check(()=>assert.equal(first.state.stock[item.id],1));
check(()=>assert.equal(first.state.revision,1));check(()=>assert.equal(JSON.stringify(stock),before));
const second=craftPreview(first.state,{...request,expectedRevision:1,transactionId:'ma3-craft-2'},all,ids);
check(()=>assert.equal(second.ok,true));check(()=>assert.equal(second.state.stock[clay],0));check(()=>assert.equal(second.state.stock[item.id],2));
const rejectCraft=(s,q,r=all,k=ids)=>{const snapshot=JSON.stringify(s);const out=craftPreview(s,q,r,k);assert.equal(out.ok,false);assert.equal(out.state,s);assert.equal(JSON.stringify(s),snapshot);};
for(const q of [{...request,authority:'live'},{...request,expectedRevision:1},{...request,stationRef:'unknown'},{...request,elapsedTicks:15},{...request,recipeId:'unknown'}])check(()=>rejectCraft(stock,q));
check(()=>rejectCraft(first.state,{...request,expectedRevision:1}));
check(()=>rejectCraft({...stock,stock:{[clay]:0,[item.id]:0}},request));
check(()=>rejectCraft({...stock,stock:{[clay]:2,[item.id]:16}},request));
check(()=>rejectCraft(stock,request,[...all,recipe]));
check(()=>rejectCraft(stock,request,all,known));
check(()=>rejectCraft(stock,request,all,ids.filter(x=>x!==clay)));
const ctx={worldId:'world',profileId:'profile',actorId:'player',sessionId:'session',attemptId:'cast-1',sourceId:item.id,
 target:'self',targetActorId:'player',active:true,visible:true,creative:false,inCombat:false,interrupted:false,hostileEngagement:false,
 cancelled:false,ownerDecision:'eligible',magicOwnerDecision:'eligible',replayStatus:'unused',healthRevision:'h1',policyRevision:'p1',maxRecovery:item.candidateEffect.maxHealthPoints};
for(const [health,healthMax,delta] of [[70,100,20],[99.75,100,.25],[.25,100,20],[130,150,20],[149.5,150,.5]]){
 const current={health,healthMax,healthRevision:'h1'};const snapshot=JSON.stringify([current,ctx]);const proposal=propose(current,ctx,true);
 check(()=>assert.equal(proposal.ok,true));check(()=>assert.equal(proposal.requestedRecovery,delta));check(()=>assert.equal(proposal.committed,false));
 const result=reduceMagicalRestoration(current,proposal,ctx,true);
 check(()=>assert.equal(result.ok,true));check(()=>assert.equal(result.appliedRecovery,delta));check(()=>assert.equal(result.committed,false));
 check(()=>assert.equal(result.healthAfter,health+delta));check(()=>assert.equal(JSON.stringify([current,ctx]),snapshot));
 check(()=>assert.equal(reduceOrdinaryRecovery(current,proposal,ctx,true).ok,false));
}
const current={health:75.5,healthMax:100,healthRevision:'h1'};
const proposal=propose(current,ctx,true);
for(const c of [{...ctx,sourceId:'artifice:consumable:trail-ration'},{...ctx,inCombat:true},{...ctx,creative:true},{...ctx,interrupted:true},{...ctx,hostileEngagement:true},{...ctx,targetActorId:'other'},{...ctx,replayStatus:'used'},{...ctx,cancelled:true},{...ctx,healthRevision:'stale'},{...ctx,maxRecovery:21},{...ctx,magicOwnerDecision:'denied'}]){
 check(()=>assert.equal(propose(current,c,true).ok,false));check(()=>assert.equal(reduceMagicalRestoration(current,proposal,c,true).ok,false));
}
for(const hp of [0,100,101,-1,NaN,Infinity])check(()=>assert.equal(propose({...current,health:hp},ctx,true).ok,false));
check(()=>assert.equal(propose(current,ctx).ok,false));check(()=>assert.equal(reduceMagicalRestoration(current,proposal,ctx).ok,false));
check(()=>assert.equal(propose(current,{...ctx,maxRecovery:5},true).requestedRecovery,5));
console.log(`${checks}/${checks} direct composed checks PASS; exact RM/CP/SE blobs and original icon verified. Fixture-only preview/health decision; no acquisition, live settlement, receipt or XP.`);
