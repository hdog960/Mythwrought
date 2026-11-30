import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountAdventureHub} from '../src/age-of-discovery/adventure-hub.mjs';
function tests(assert){
 class Node{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.events={};this.attrs={};this.textContent="";}setAttribute(k,v){this.attrs[k]=v;}append(...ns){for(const n of ns){n.parent=this;this.children.push(n);}}replaceChildren(){this.children=[];this.textContent="";}addEventListener(k,v){this.events[k]=v;}remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}}
 const doc={createElement:t=>new Node(t,doc)},root=new Node("root",doc);let pending={attemptId:"fixture:t"},closed=0;
 const hub=mountAdventureHub(root,{journal:{readJournal:()=>({ok:true,rows:[]}),onTrack:()=>{}},commerce:{readOffers:()=>({ok:true,rows:[]}),requestQuote:()=>null,submitTrade:async()=>null,readPending:()=>({ok:true,attempt:pending}),recoverTrade:async()=>({verified:false})},overview:()=>({ok:true,counts:{caves:0,biomes:0,landmarks:0},achievements:[],wallet:null}),onClose:()=>closed++});
 const [nav,body]=root.children[0].children;
 assert(body.children.length===1&&nav.children[0].attrs["aria-pressed"]==="true","journal");
 nav.children[1].events.click();assert(body.children.length===1&&body.children[0].attrs["aria-label"]==="Adventure overview","overview");
 nav.children[2].events.click();assert(body.children.length===1&&body.children[0].attrs["aria-label"]==="Commerce","commerce");
 assert(body.children[0].children[3].textContent.includes("Unresolved"),"pending survives navigation");
 nav.children[0].events.click();nav.children[2].events.click();assert(body.children[0].children[3].textContent.includes("Unresolved"),"remount locks");
 pending=null;hub.refresh();assert(body.children[0].children[3].textContent==="No available offers.","cleared host pending");
 nav.children[3].events.click();assert(root.children.length===0&&closed===1,"close");
 hub.select("journal");assert(root.children.length===0,"disposed no remount");
}
test('detached hub tab and pending trade state',()=>tests((ok,msg)=>assert.ok(ok,msg)));
