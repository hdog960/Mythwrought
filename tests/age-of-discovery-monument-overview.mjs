import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildAdventureOverview,mountAdventureOverview} from '../src/age-of-discovery/adventure-overview.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const claim={sourceType:"dungeon-monument",semanticId:"fixture:monument"},state={scope,runs:[],claims:[claim,{sourceType:"dungeon-room",semanticId:claim.semanticId}]};
 const host={verifyRuns:()=>true,verifyState:()=>true,verifyDiscovery:()=>true,verifyCompletion:()=>true,readWallet:()=>null};
 const read=(st=state,h=host)=>buildAdventureOverview({scope,state:st,host:h});
 assert(read().counts.monuments===1&&read().counts.dungeonRooms===1,"separate source categories");
 assert(read({...state,claims:[]}).counts.monuments===0,"legacy empty count");
 assert(!read({...state,claims:[claim,claim]}).ok,"duplicate denied");
 assert(!read(state,{...host,verifyDiscovery:c=>c.sourceType!=="dungeon-monument"}).ok,"owner monument denied");
 class N{constructor(t,d){this.ownerDocument=d;this.children=[];this.events={};this.textContent="";}setAttribute(){}append(...ns){for(const n of ns){n.parent=this;this.children.push(n);}}replaceChildren(){this.children=[];}addEventListener(k,v){this.events[k]=v;}remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}}
 const d={createElement:t=>new N(t,d)},root=new N("root",d);const ui=mountAdventureOverview(root,()=>read());const lines=root.children[0].children[2].children[0].children.map(n=>n.textContent);assert(lines.includes("Monuments: 1")&&lines.includes("Dungeon rooms: 1"),"projection UI");ui.dispose();assert(root.children.length===0,"dispose");
}
test('monument overview',()=>tests((ok,msg)=>assert.ok(ok,msg)));
