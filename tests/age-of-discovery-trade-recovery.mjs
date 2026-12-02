import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountCommercePanel} from '../src/age-of-discovery/commerce-interface.mjs';
async function tests(assert){
 class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.events={};this.textContent="";}setAttribute(){}append(...ns){for(const n of ns){n.parent=this;this.children.push(n);}}replaceChildren(){this.children=[];}addEventListener(k,v){this.events[k]=v;}remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}}
 const doc={createElement:t=>new Node(t,doc)},root=new Node("root",doc);
 let attempt=null,submitted=0,recovered=0,allow=false,unknown=true,closed=0;
 const ports={readOffers:()=>({ok:true,rows:[{offerId:"fixture:o",label:"Offer"}]}),requestQuote:()=>({ok:true,quoteId:"fixture:q",totalUnits:12,currencyLabel:"fixture units"}),readPending:()=>({ok:true,attempt}),submitTrade:async q=>{submitted++;attempt=q;if(unknown)throw Error("lost response");attempt=null;return {committed:true};},recoverTrade:async()=>{recovered++;if(!allow)return {verified:false};attempt=null;return {verified:true,status:"committed"}},onClose:()=>closed++};
 const ui=mountCommercePanel(root,ports);let [,close,body,status,confirm,recover]=root.children[0].children;
 body.children[0].children[1].events.click();await confirm.events.click();assert(submitted===1,"first attempt");
 assert(body.children.length===0&&status.textContent.includes("Unresolved"),"lock unknown");
 await confirm.events.click();assert(submitted===1,"no duplicate");
 await recover.events.click();assert(recovered===1&&body.children.length===0,"unverified recovery blocked");
 ui.dispose();const remount=mountCommercePanel(root,ports);[,close,body,status,confirm,recover]=root.children[0].children;
 assert(body.children.length===0,"host pending survives remount");allow=true;await recover.events.click();assert(status.textContent==="Trade recovered."&&body.children.length===1,"verified recovery");
 unknown=false;body.children[0].children[1].events.click();await confirm.events.click();assert(submitted===2&&status.textContent==="Trade confirmed.","new trade after recovery");
 close.events.click();assert(closed===1,"close");remount.dispose();assert(root.children.length===0,"dispose");
}
test('unknown trade locks through remount and verified recovery',()=>tests((ok,msg)=>assert.ok(ok,msg)));
