import test from 'node:test';
import assert from 'node:assert/strict';
import {createConfirmationPreview} from '../src/path-of-mastery/confirmation-preview.mjs';
import {createFixtureSkillActions} from '../src/path-of-mastery/skill-actions.mjs';
import {createDurableFixtureLedger} from '../src/path-of-mastery/durable-ledger.mjs';
test('cancelled and superseded async confirmations cannot reappear or target the wrong operation',()=>{
 const g=createConfirmationPreview(),p=Object.freeze({ok:true,refund:3});
 const a=g.begin('preset');g.cancel();assert.equal(g.accept(a,p),false);assert.equal(g.take('preset'),null);
 const b=g.begin('respec'),c=g.begin('all-respec');assert.equal(g.accept(b,p),false);assert.equal(g.current(b),false);assert.equal(g.current(c),true);assert.equal(g.accept(c,p),true);assert.equal(g.take('respec'),null);assert.equal(g.take('all-respec'),p);assert.equal(g.take('all-respec'),null);
 const d=g.begin('preset');assert.equal(g.accept(d,{ok:false}),false);assert.equal(g.take('preset'),null);assert.equal(g.accept(d,p),true);g.cancel();assert.equal(g.take('preset'),null);assert.equal(g.current(d),false);
});
test('actual action layer rejects cancelled and superseded in-flight preset requests',async()=>{
 const scope='fixture:pm20',skill='pm:mining',waiters=[];let writes=0,immediate=false,revision=1;
 const context=()=>({scope,mode:'survival',writable:true,inCombat:false,hostileEngagement:false});
 const view=()=>({ok:true,kind:'ready',skill:{id:skill},allocation:{revision,presets:['A','B'],spent:1}});
 const actions=createFixtureSkillActions({scope,readContext:context,readView:()=>immediate?view():new Promise(resolve=>waiters.push(()=>resolve(view()))),engines:new Map([[skill,{removePreset(){writes++;revision++;return {ok:true};},savePreset(){writes++;revision++;return {ok:true};}}]]),requirePresetConfirmation:true});
 const first=actions.previewPresetChange(skill,1,'remove','A');actions.cancelPresetChange();waiters.shift()();assert.equal((await first).ok,false);
 const old=actions.previewPresetChange(skill,1,'remove','A'),latest=actions.previewPresetChange(skill,1,'overwrite','B');waiters.pop()();const p=await latest;assert.equal(p.ok,true);waiters.shift()();assert.equal((await old).ok,false);immediate=true;assert.equal((await actions.confirmPresetChange(p)).ok,true);assert.equal(writes,1);
 const q=await actions.previewPresetChange(skill,2,'remove','A');actions.cancelPresetChange();assert.equal((await actions.confirmPresetChange(q)).ok,false);assert.equal(writes,1);
 const next=await actions.previewPresetChange(skill,2,'remove','A');actions.close();assert.equal((await actions.confirmPresetChange(next)).ok,false);assert.equal(writes,1);
});
test('v2 fixed ledger rejects backwards per-source cursor despite higher total revision and valid checksum',async()=>{
 const scope='fixture:pm20',context=()=>({scope,mode:'survival',writable:true});let raw=null;
 const ledger=createDurableFixtureLedger({scope,rules:[{source:'a',skill:'pm:mining',amount:1,verify:x=>x},{source:'b',skill:'pm:woodcutting',amount:1,verify:x=>x}],readContext:context,storage:{read:()=>raw,compareExchange(e,n){if(e!==raw)return false;raw=n;return true;}}});
 assert.equal((await ledger.award('a',1)).ok,true);assert.equal((await ledger.award('a',2)).ok,true);assert.equal((await ledger.award('b',1)).ok,true);
 const original=raw,pair=JSON.parse(raw),env=JSON.parse(pair.primary),state=JSON.parse(env.body);state.cursors=[1,2];env.body=JSON.stringify(state);let hash=2166136261;for(let i=0;i<env.body.length;i++)hash=Math.imul(hash^env.body.charCodeAt(i),16777619);env.checksum=(hash>>>0).toString(16).padStart(8,'0');pair.primary=JSON.stringify(env);raw=JSON.stringify(pair);
 assert.equal((await ledger.read()).kind,'corrupt');assert.equal((await ledger.award('a',2)).ok,false);
 raw=original;assert.equal((await ledger.read()).progress.xp['pm:mining'],2);assert.equal((await ledger.award('b',2)).ok,true);
 assert.equal((await ledger.restoreBackup(true)).ok,true);assert.equal((await ledger.read()).kind,'sealed');assert.equal((await ledger.award('a',3)).ok,false);
});
