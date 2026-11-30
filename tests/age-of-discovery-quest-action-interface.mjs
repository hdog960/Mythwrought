import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountQuestActions} from '../src/age-of-discovery/quest-action-interface.mjs';
async function tests(assert){
 class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.events={};this.textContent="";}setAttribute(){}append(...ns){for(const n of ns){n.parent=this;this.children.push(n);}}replaceChildren(){this.children=[];}addEventListener(k,v){this.events[k]=v;}remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}}
 const d={createElement:t=>new Node(t,d)},root=new Node("root",d);let pending=null,submitted=0,allowed=false,unknown=true;
 const ports={readOffers:()=>({ok:true,rows:[{actionId:"fixture:accept",revision:"r1",kind:"accept",label:"Accept quest"}]}),readPending:()=>({ok:true,attempt:pending}),submit:async action=>{submitted++;pending=action;if(unknown)throw Error("lost reply");pending=null;return {verified:true,status:"committed"}},recover:async()=>{if(!allowed)return {verified:false};pending=null;return {verified:true,status:"committed"}}};
 let ui=mountQuestActions(root,ports),[body,status,confirm,recover]=root.children[0].children;
 await confirm.events.click();assert(submitted===0,"confirmation requires selection");
 body.children[0].events.click();assert(status.textContent.includes("Review"),"review");
 await confirm.events.click();assert(submitted===1&&body.children.length===0,"unknown lock");
 await confirm.events.click();assert(submitted===1,"duplicate denied");
 await recover.events.click();assert(body.children.length===0,"unverified recovery");
 ui.dispose();ui=mountQuestActions(root,ports);[body,status,confirm,recover]=root.children[0].children;assert(body.children.length===0,"remount locks");
 allowed=true;await recover.events.click();assert(body.children.length===1&&status.textContent==="Quest action resolved.","verified recovery");
 unknown=false;body.children[0].events.click();await confirm.events.click();assert(submitted===2&&status.textContent==="Quest action confirmed.","terminal confirmation");
 ui.dispose();assert(root.children.length===0,"dispose");
}
test('guarded quest actions',()=>tests((ok,msg)=>assert.ok(ok,msg)));
