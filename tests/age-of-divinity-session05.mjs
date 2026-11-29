import test from 'node:test';
import assert from 'node:assert/strict';
import {sacredTrials,planSacredDiscovery} from '../src/age-of-divinity/trials-discovery.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {mountReligionJournal} from '../src/age-of-divinity/journal-ui.mjs';
// Composition harness: run only with authorized GI2 and Adventure source present.
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {validateQuest} from '../src/age-of-discovery/quest-engine.mjs';
function testTrials(trials,validateQuest,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 ck(trials.proposals.length===8,"eight trials");ck(new Set(trials.proposals.map(p=>p.title)).size===8,"unique titles");
 for(const p of trials.proposals){
  const stages=p.stages.map((s,i)=>({intent:s.intent,kind:"fixture:kind:"+i,sourceRef:"fixture:source:"+i}));
  const definition={id:"discovery:quest:fixture-trial",version:1,repeatable:false,prerequisites:[],stages:stages.map((m,i)=>[{id:"discovery:objective:fixture-"+i,kind:m.kind,sourceRef:m.sourceRef,target:p.stages[i].target,optional:false}])};
  const mapping={revision:"fixture:revision",stages,definition};
  ck(trials.bind(p.policyId,mapping,()=>true,validateQuest)?.questId===definition.id,"approved mapping");
  ck(trials.bind(p.policyId,mapping,()=>false,validateQuest)===null,"owner denial");
  ck(trials.bind(p.policyId,{...mapping,definition:{...definition,repeatable:true}},()=>true,validateQuest)===null,"repeatable denied");
  ck(trials.bind(p.policyId,{...mapping,stages:stages.slice(1)},()=>true,validateQuest)===null,"incomplete mapping");
  ck(trials.bind(p.policyId,{...mapping,stages:[{...stages[0],sourceRef:"wrong"},...stages.slice(1)]},()=>true,validateQuest)===null,"source mismatch");
 }
 return n;
}
function testNovelty(plan,settlement,divinity,gi,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"},canonical={worldId:"w",profileId:"p",generation:"g"};
 const init=JSON.stringify({divinity:settlement.initial("w:p:g:a"),known:[],discoveryRevision:0});
 const valid=raw=>{try{let a=JSON.parse(raw);settlement.validate(a.divinity);return Array.isArray(a.known)&&new Set(a.known).size===a.known.length&&a.discoveryRevision===a.known.length}catch{return false}};
 let fact,denyMark=false;
 const owner={scope,validateState:valid,resolve:()=>fact,verifyObservation:()=>true,readDiscovery:(p,raw)=>{const a=JSON.parse(raw);return {known:a.known.includes(p.locationId),revision:a.discoveryRevision}},verifyDiscovery:()=>true,markDiscovery:(p,raw)=>{if(denyMark)return null;let a=JSON.parse(raw);a.known.push(p.locationId);a.discoveryRevision++;return JSON.stringify(a)}};
 const host={scope:canonical,readContext:()=>({...scope,mode:"survival",active:true,writable:true}),canInitialize:()=>true,initialState:init,validateState:valid,plan:(q,s)=>plan(q,s,owner)};
 let raw=gi(undefined,{kind:"initialize"},host).next;
 const read=()=>JSON.parse(gi(raw,{kind:"read"},host).result.state);
 const q=(id,expectedRevision)=>({actorId:"a",source:"divinity-discovery",sourceRevision:"v1",attemptId:id,expectedRevision,evidence:"fixture"});
 const first={scope,expectedRevision:0,locationId:"fixture:site",sourceType:"legacy-voxel-shrine",sourceRevision:"source",mappingRevision:"mapping",claim:"fixture:claim",religionScope:"w:p:g:a",expectedDiscoveryRevision:0,tick:1,covenant:divinity.religions[0].id,discoveryKind:"shrine"};fact=first;
 const commit=request=>gi(raw,{kind:"commit",request},host);
 denyMark=true;let r=commit(q("one",0));ck(!r.next&&read().known.length===0&&read().divinity.core.records.length===0,"atomic deny");denyMark=false;
 r=commit(q("one",0));ck(r.result.ok&&!!r.next,"accepted");raw=r.next;
 ck(read().known.length===1&&read().divinity.core.records.length===1,"both persisted in GI bytes");
 r=commit(q("one",0));ck(r.result.replayed&&!r.next,"replay");
 fact={...first,expectedRevision:1,expectedDiscoveryRevision:1,claim:"other"};ck(!commit(q("two",1)).next,"new attempt same location");
 fact={...fact,locationId:"fixture:second",expectedDiscoveryRevision:0};ck(!commit(q("three",1)).next,"stale discovery revision");
 fact={...fact,expectedDiscoveryRevision:1,scope:{...scope,generation:"other"}};ck(!commit(q("four",1)).next,"wrong generation");
 fact={...fact,scope,expectedDiscoveryRevision:1};r=commit(q("five",1));ck(r.result.ok,"second actual fixture location");raw=r.next;ck(read().known.length===2&&read().divinity.core.records.length===1,"new site no duplicate religion");
 return n;
}
async function testUI(mount,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 class Node{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent="";this.disabled=false}append(...x){this.children.push(...x)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}remove(){this.removed=true}}
 const root=new Node("host");root.ownerDocument={createElement:t=>new Node(t)};
 const flat=n=>[n,...n.children.flatMap(flat)],button=t=>flat(root).find(x=>x.tag==="button"&&x.textContent===t),has=t=>flat(root).some(x=>x.textContent===t);
 const row={id:"faith",name:"Faith",active:false,symbol:"symbol",lore:"lore",tradition:"tradition",rank:"Initiate",devotion:0,activities:[],rankProgress:0,switchAction:"join",blessings:[],trial:{status:"unmapped"},rewards:[]};
 let j={rows:[row],unaffiliated:true,undiscovered:7,rollingDevotionRemaining:60},calls=0,closed=0,resolve,fail=false;
 const mounted=mount(root,{readJournal:()=>{if(fail)throw Error("read");return j},onClose:()=>closed++,onRequest:()=>{calls++;return new Promise(r=>resolve=r)}});
 ck(!!button("Join covenant"),"join visible");const old=button("Join covenant");old.onclick();old.onclick();ck(calls===1&&button("Join covenant").disabled,"duplicate blocked");ck(has("Request pending…"),"pending status");
 resolve({ok:false});await Promise.resolve();await Promise.resolve();ck(has("Request denied. No change assumed."),"denial visible");ck(!button("Join covenant").disabled,"reenabled");
 button("Join covenant").onclick();j={...j,unaffiliated:false,rows:[{...row,active:true,switchAction:"leave"}]};resolve({ok:true});await Promise.resolve();await Promise.resolve();ck(has("Request accepted.")&&!!button("Leave covenant"),"owner readback");
 fail=true;mounted.refresh();ck(has("Religion journal unavailable."),"read error");fail=false;mounted.refresh();button("Close").onclick();ck(closed===1,"close");
 button("Leave covenant").onclick();mounted.destroy();resolve({ok:true});await Promise.resolve();await Promise.resolve();ck(root.children[0].removed===true,"destroy pending");
 return n;
}
test('trial mapping',()=>assert.equal(testTrials(sacredTrials,validateQuest,(v,m)=>assert.ok(v,m)),42));
test('GI2 discovery composition',()=>assert.equal(testNovelty(planSacredDiscovery,religionSettlement,divinity,gameplayTransition,(v,m)=>assert.ok(v,m)),9));
test('journal mock DOM interaction',async()=>assert.equal(await testUI(mountReligionJournal,(v,m)=>assert.ok(v,m)),9));
