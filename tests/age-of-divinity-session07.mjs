import test from 'node:test';
import assert from 'node:assert/strict';
import {divinity} from '../src/age-of-divinity/covenants.mjs';
import {religionSettlement} from '../src/age-of-divinity/settlement.mjs';
import {mountReligionJournal} from '../src/age-of-divinity/journal-ui.mjs';
// Execute in authorized composition with exact current GI2 source.
async function testOfferUI(mount,assert){
 let n=0;const ck=(v,m)=>{assert(v,m);n++};
 class Node{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent="";this.disabled=false}append(...x){this.children.push(...x)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}remove(){this.removed=true}}
 const root=new Node("host");root.ownerDocument={createElement:t=>new Node(t)};
 const flat=n=>[n,...n.children.flatMap(flat)],offers=()=>flat(root).filter(x=>x.tag==="button"&&x.textContent.startsWith("Offer ")),has=t=>flat(root).some(x=>x.textContent===t);
 const row={id:"faith",name:"Faith",active:true,symbol:"symbol",lore:"lore",tradition:"tradition",rank:"Champion",devotion:900,activities:[],rankProgress:0,switchAction:"leave",blessings:[],offering:{category:"refined-metal",quantity:2},trial:{status:"unmapped"},rewards:[]};
 const journal={rows:[row],unaffiliated:false,undiscovered:7,rollingDevotionRemaining:60};
 const one={kind:"offer",id:"one",covenant:"faith",revision:"v1",available:true,itemId:"fixture:metal-a",itemName:"Metal A",quantity:2,ownedQuantity:4,quality:2};
 const two={...one,id:"two",itemId:"fixture:metal-b",itemName:"Metal B",quality:3};
 let caps=[one,two],calls=[],resolve;
 const view=mount(root,{readJournal:()=>journal,readActions:()=>caps,onClose:()=>{},onRequest:x=>{calls.push(x);return new Promise(r=>resolve=r)}});
 ck(offers().length===2&&offers()[0].textContent!==offers()[1].textContent,"distinct item labels");
 ck(offers()[0].textContent.includes("fixture:metal-a")&&offers()[1].textContent.includes("quality 3"),"exact identity and quality");
 const stale=offers()[0];caps=[{...one,ownedQuantity:3},two];stale.onclick();ck(calls.length===0&&has("Action no longer available."),"changed quantity denies stale request");
 offers()[1].onclick();ck(calls.length===1&&calls[0].itemId===two.itemId&&calls[0].quantity===2&&calls[0].quality===3,"precise command");ck(offers().every(b=>b.disabled),"pending disables");
 resolve({ok:false});await Promise.resolve();await Promise.resolve();ck(offers().every(b=>!b.disabled),"deny recovery");
 caps=[{...one,ownedQuantity:1},{...two,quantity:3}];view.refresh();ck(offers().length===0,"bad quantity hidden");
 caps=[{...one,itemName:""},{...two,quality:1}];view.refresh();ck(offers().length===0,"invalid item hidden");
 caps=[one,two];row.active=false;view.refresh();ck(offers().length===0,"inactive hides offering");
 return n;
}
test('offering selection mock DOM',async()=>assert.equal(await testOfferUI(mountReligionJournal,(v,m)=>assert.ok(v,m)),9));
