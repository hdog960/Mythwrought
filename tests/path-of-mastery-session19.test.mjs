import test from 'node:test';
import assert from 'node:assert/strict';
import {createFixtureLifetimeTameVerifier} from '../src/path-of-mastery/specialized-contract.mjs';
import {createFixtureSkillActions} from '../src/path-of-mastery/skill-actions.mjs';
import {createProtectedFixtureSpecialization} from '../src/path-of-mastery/protected-specialization.mjs';
import {COMPLETE_TREES} from '../src/path-of-mastery/complete-trees.mjs';
import {compileTypedFixtureTree} from '../src/path-of-mastery/typed-tree.mjs';
import {reviewAllocatedCombatModifiers} from '../src/path-of-mastery/allocated-combat-review.mjs';
const scope='fixture:pm19',context=()=>({scope,mode:'survival',writable:true,inCombat:false,hostileEngagement:false});
test('lifetime tame identity binds immutable generation and actual owner, not transient creature or retry IDs',()=>{
 const w={scope,world:'w',profile:'p',generation:'g1',mode:'survival',authority:'fixture:animal-owner',action:'tame',natural:true,firstLifetimeTame:true,ownerBefore:null,ownerAfter:'player',committed:true,saveVerified:true,recoveryRequired:false,lifetime:'life1'};
 const open=generation=>createFixtureLifetimeTameVerifier({scope,world:'w',profile:'p',generation,playerOwner:'player',readContext:context,readWitness:x=>x});
 const verify=open('g1'),a=verify(w);assert.equal(a.identityVersion,2);assert.equal(a.skill,'pm:beast-mastery');
 assert.equal(a.semantic,verify({...w,creature:'reused',transaction:'retry'}).semantic);
 assert.ok(a.semantic!==verify({...w,lifetime:'life2'}).semantic);
 assert.ok(a.semantic!==open('g2')({...w,generation:'g2'}).semantic);
 for(const patch of [{generation:'g2'},{ownerAfter:'other'},{ownerBefore:'player'},{firstLifetimeTame:false},{natural:false},{action:'mount'},{committed:false},{saveVerified:false},{recoveryRequired:true},{lifetime:'a:b'},{lifetime:undefined},{mode:'creative'},{profile:'other'},{world:'other'}])assert.equal(verify({...w,...patch}),null);
 const longest=createFixtureLifetimeTameVerifier({scope,world:'w'.repeat(16),profile:'p'.repeat(16),generation:'g'.repeat(16),playerOwner:'player',readContext:context,readWitness:x=>x})({...w,world:'w'.repeat(16),profile:'p'.repeat(16),generation:'g'.repeat(16),lifetime:'x'.repeat(32)});
 assert.ok(longest.semantic.length<=96);assert.equal(verify({...w,lifetime:'x'.repeat(33)}),null);
});
test('protected preset changes require a current one-use confirmation and preserve XP-independent active ranks',async()=>{
 const skill='pm:mining',d=COMPLETE_TREES.find(x=>x.definition.skill===skill);let raw=null,engaged=false;
 const readContext=()=>({...context(),hostileEngagement:engaged});
 const e=createProtectedFixtureSpecialization({scope,definition:d.definition,typedEffects:d.typedEffects,readContext,readLevel:()=>99,storage:{read:()=>raw,compareExchange(a,b){if(a!==raw)return false;raw=b;return true;}}}).engine;
 const actions=createFixtureSkillActions({scope,readContext,readView:async()=>({ok:true,kind:'ready',skill:{id:skill},allocation:(await e.read()).view}),engines:new Map([[skill,e]]),requirePresetConfirmation:true});
 assert.equal((await actions.purchase(skill,0,'foundation')).ok,true);assert.equal((await actions.savePreset(skill,1,'Mine')).ok,true);
 assert.equal((await actions.purchase(skill,2,'foundation')).ok,true);let before=raw;
 assert.equal((await actions.savePreset(skill,3,'Mine')).reason,'confirmation-required');assert.equal((await actions.removePreset(skill,3,'Mine')).reason,'confirmation-required');assert.equal(raw,before);
 let p=await actions.previewPresetChange(skill,3,'overwrite','Mine');assert.equal(p.ok,true);assert.equal((await actions.confirmPresetChange({...p})).ok,false);assert.equal((await actions.confirmPresetChange(p)).ok,false);assert.equal(raw,before);
 p=await actions.previewPresetChange(skill,3,'overwrite','Mine');assert.equal((await actions.confirmPresetChange(p)).ok,true);assert.equal((await actions.confirmPresetChange(p)).ok,false);
 assert.equal((await actions.applyPreset(skill,4,'Mine')).view.spent,3);
 p=await actions.previewPresetChange(skill,5,'remove','Mine');engaged=true;assert.equal((await actions.confirmPresetChange(p)).ok,false);engaged=false;
 p=await actions.previewPresetChange(skill,5,'remove','Mine');assert.equal((await actions.purchase(skill,5,'foundation')).ok,true);before=raw;assert.equal((await actions.confirmPresetChange(p)).ok,false);assert.equal(raw,before);
 p=await actions.previewPresetChange(skill,6,'remove','Mine');const v=await actions.confirmPresetChange(p);assert.equal(v.ok,true);assert.equal(v.view.presets.length,0);assert.equal(v.view.spent,6);
});
test('approved AV review derives only canonical V3 effects from valid allocations',()=>{
 const base={accuracy:1,physicalAttack:10,magicalAttack:20};
 for(const [skill,stat,delta] of [['pm:attack','accuracy',.03],['pm:strength','physicalAttack',.3],['pm:sorcery','magicalAttack',.6]]){
  const d=COMPLETE_TREES.find(x=>x.definition.skill===skill),c=compileTypedFixtureTree(d.definition,d.typedEffects);
  const options={scope,skill,policy:c.policy,ranks:{foundation:2,'path-a':2},level:99,base};
  const v=reviewAllocatedCombatModifiers(options);assert.equal(v.authoritative,false);assert.equal(v.modifiers.length,1);assert.equal(v.modifiers[0].stat,stat);assert.ok(Math.abs(v.modifiers[0].delta-delta)<1e-10);assert.equal(v.unmapped.length,1);
  assert.equal(reviewAllocatedCombatModifiers({...options,policy:'old'}),null);assert.equal(reviewAllocatedCombatModifiers({...options,scope:'world:x'}),null);assert.equal(reviewAllocatedCombatModifiers({...options,ranks:{'path-a':2}}),null);
  assert.equal(reviewAllocatedCombatModifiers({...options,ranks:{}}).modifiers.length,0);
 }
});
