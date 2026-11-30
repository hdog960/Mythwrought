import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountCommercePanel} from '../src/age-of-discovery/commerce-interface.mjs';
async function tests(assert){
 class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.events={};this.textContent="";}setAttribute(){}append(...ns){for(const n of ns){n.parent=this;this.children.push(n);}}replaceChildren(){this.children=[];}addEventListener(k,v){this.events[k]=v;}remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}}
 const doc={createElement:t=>new Node(t,doc)},root=new Node("root",doc);
 let submitted=0,closed=0,allow=true;
 const ui=mountCommercePanel(root,{readOffers:()=>({ok:true,rows:[{offerId:"fixture:offer",label:"Controlled offer"}]}),requestQuote:()=>allow?{ok:true,quoteId:"fixture:q",totalUnits:12,currencyLabel:"fixture units"}:{ok:false},readPending:()=>({ok:true,attempt:null}),recoverTrade:async()=>({verified:false}),submitTrade:async q=>{submitted++;return {committed:q.quoteId==="fixture:q"}},onClose:()=>closed++});
 const [title,close,body,status,confirm]=root.children[0].children;
 assert(title.textContent==="Commerce","mount");
 await confirm.events.click();assert(submitted===0,"no quote no trade");
 body.children[0].children[1].events.click();assert(status.textContent.includes("12 fixture units"),"quote preview");
 await confirm.events.click();assert(submitted===1&&status.textContent==="Trade confirmed.","confirm");
 await confirm.events.click();assert(submitted===1,"no duplicate");
 allow=false;body.children[0].children[1].events.click();await confirm.events.click();assert(submitted===1&&status.textContent==="Quote unavailable.","denial");
 close.events.click();assert(closed===1,"close");ui.dispose();assert(root.children.length===0,"dispose");
}
test('controlled commerce quote and confirmation UI',()=>tests((ok,msg)=>assert.ok(ok,msg)));
