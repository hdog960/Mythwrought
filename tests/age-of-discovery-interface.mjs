import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readCivilizationOffers,mountAdventureJournal} from '../src/age-of-discovery/adventure-interface.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const p={providerId:"fixture:p",scope,sourceRevision:"r1",kind:"notice-board",active:true,resident:true,inReach:true,mode:"survival",offers:[{offerId:"q1",kind:"quest",ref:"discovery:quest:first-descent"}]};
 const h={readProvider:()=>p,verifyProvider:()=>true,verifyOffer:()=>true};
 const run=(host=h)=>readCivilizationOffers(host,scope,p.providerId);
 assert(run().ok,"controlled provider");assert(run().offers.length===1,"offer");
 assert(!run({...h,readProvider:()=>null}).ok,"absent provider");assert(!run({...h,verifyProvider:()=>false}).ok,"unverified");assert(!run({...h,verifyOffer:()=>false}).ok,"unverified offer");
 assert(!run({...h,readProvider:()=>({...p,inReach:false})}).ok,"remote");
 assert(!run({...h,readProvider:()=>({...p,offers:[p.offers[0],p.offers[0]]})}).ok,"duplicate");
 let n=0;assert(!run({...h,readProvider:()=>++n===1?p:{...p,sourceRevision:"r2"}}).ok,"changed");
 class Node {constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.attrs={};this.events={};this.textContent="";}setAttribute(k,v){this.attrs[k]=v;}append(...nodes){for(const x of nodes){x.parent=this;this.children.push(x);}}replaceChildren(){this.children=[];this.textContent="";}addEventListener(k,v){this.events[k]=v;}remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}}
 const doc={createElement:tag=>new Node(tag,doc)},root=new Node("root",doc);
 let tracked=null,closed=0,seenFilter=null;
 const row={title:"First Descent",status:"active",questId:"discovery:quest:first-descent",attempt:1,objectives:[{description:"Explore",progress:0,target:1}],rewardPreview:"Pending"};
 const ui=mountAdventureJournal(root,{readJournal:f=>{seenFilter=f;return {ok:true,rows:f==="completed"?[]:[row]};},onTrack:r=>tracked=r,onClose:()=>closed++});
 assert(root.children.length===1&&seenFilter==="all","mounted");const section=root.children[0],nav=section.children[2],body=section.children[3];
 assert(body.children.length===1,"row");assert(nav.children[0].attrs["aria-pressed"]==="true","filter");
 body.children[0].children.at(-1).events.click();assert(tracked.questId===row.questId,"track");
 nav.children[3].events.click();assert(seenFilter==="completed"&&body.textContent==="No quests to display.","empty");
 section.children[1].events.click();assert(closed===1,"close");
 ui.dispose();assert(root.children.length===0,"dispose");ui.refresh();assert(root.children.length===0,"no remount");
}
test('controlled provider and mock DOM journal',()=>tests((ok,msg)=>assert.ok(ok,msg)));
