import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountAdventureHub} from '../src/age-of-discovery/adventure-hub.mjs';
async function tests(assert){
 class N{constructor(t,d){this.tag=t;this.ownerDocument=d;this.children=[];this.events={};this.attrs={};this.textContent="";}setAttribute(k,v){this.attrs[k]=v;}append(...ns){for(const n of ns){n.parent=this;this.children.push(n);}}replaceChildren(){this.children=[];}addEventListener(k,v){this.events[k]=v;}remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}}
 const d={createElement:t=>new N(t,d)},root=new N("root",d);let pending=null,submitted=0,closed=0;
 const qa={readOffers:()=>({ok:true,rows:[{actionId:"fixture:accept",revision:"r1",kind:"accept",label:"Accept quest"}]}),readPending:()=>({ok:true,attempt:pending}),submit:async a=>{pending=a;submitted++;throw Error("lost reply");},recover:async()=>{pending=null;return {verified:true,status:"committed"}}};
 const ports={journal:{readJournal:()=>({ok:true,rows:[]}),onTrack:()=>{}},commerce:{readOffers:()=>({ok:true,rows:[]}),requestQuote:()=>({ok:false}),submitTrade:async()=>({}),readPending:()=>({ok:true,attempt:pending}),recoverTrade:async()=>({verified:false})},overview:()=>({ok:false}),questActions:qa,onClose:()=>closed++};
 const ui=mountAdventureHub(root,ports),[nav,body]=root.children[0].children;
 assert(nav.children.length===5,"four tabs plus close");ui.select("quests");assert(nav.children[3].attrs["aria-pressed"]==="true","quest selection");
 let [offers,status,confirm,recover]=body.children[0].children;offers.children[0].events.click();await confirm.events.click();assert(submitted===1&&offers.children.length===0,"pending lock");
 ui.select("commerce");assert(body.children[0].children[2].children.length===0,"shared host pending blocks commerce");
 ui.select("quests");[offers,status,confirm,recover]=body.children[0].children;assert(offers.children.length===0,"tab return locked");await recover.events.click();assert(offers.children.length===1,"verified recovery");
 ui.select("overview");assert(nav.children[1].attrs["aria-pressed"]==="true","overview");nav.children[4].events.click();assert(closed===1&&root.children.length===0,"close");
 const old=mountAdventureHub(root,{...ports,questActions:undefined});assert(root.children[0].children[0].children.length===4,"historical callers");old.dispose();
}
test('quest action hub and common owner pending guards',()=>tests((ok,msg)=>assert.ok(ok,msg)));
