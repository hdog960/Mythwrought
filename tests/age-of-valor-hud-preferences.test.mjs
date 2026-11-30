import {test} from 'node:test';
import assert from 'node:assert/strict';
import {layoutCombatRail,projectHudPresentation} from '../src/age-of-valor/hud-presentation.mjs';
import {projectCombatHud,createMobileCombatInput} from '../src/age-of-valor/mobile-controls.mjs';
import {mountCombatHud} from '../src/age-of-valor/hud-dom.mjs';
function checkPreferences(assert,layout,project,view,makeInput,mount){
 const config={width:956,height:440,scale:1.25,spacing:12,opacity:.7,hudVisible:false,leftHanded:true};
 const l=layout(config);assert.equal(l.buttonSize,55);assert.equal(l.spacing,12);assert.equal(l.railWidth,134);assert.equal(l.controls[1].x-l.controls[0].x,67);assert.equal(l.controls[2].y-l.controls[0].y,67);
 for(const [width,height] of [[640,320],[667,375],[844,390],[932,430],[956,440],[1180,520]]){const q=layout({...config,width,height});assert.ok(width-q.railWidth*2>=300);assert.ok(q.controls.every(b=>b.x>=0&&b.y>=0&&b.x+b.width<=width&&b.y+b.height<=height));}
 for(const invalid of [{spacing:3},{spacing:13},{spacing:4.5},{opacity:.64},{opacity:1.1},{hudVisible:1},{width:639,height:320}])assert.throws(()=>layout({...config,...invalid}));
 const stats={health:{current:50,max:100},resources:{stamina:500,maxStamina:1000,mana:1000,maxMana:1000},mode:'combat',clock:100,ability:{cooldowns:{'fixture:bolt':2100}},target:{visible:true,targetId:'mob:1',health:{current:3,max:10}},status:[],selectedAbilityId:'fixture:bolt'};
 let v=project(view(stats));assert.equal(v.selectedAbility.remainingMs,2000);assert.equal(v.target.health.fraction,.3);assert.equal(view({...stats,selectedAbilityId:null}).selectedAbility,null);assert.throws(()=>view({...stats,selectedAbilityId:'bad id'}));
 function element(tag){return {tag,children:[],style:{},dataset:{},attrs:{},events:new Map(),append(...a){this.children.push(...a)},setAttribute(k,v){this.attrs[k]=v},addEventListener(t,f){this.events.set(t,f)},removeEventListener(t){this.events.delete(t)},remove(){this.removed=true},setPointerCapture(id){this.captured=id},hasPointerCapture(id){return this.captured===id},releasePointerCapture(){this.captured=null}}}
 const doc={createElement:element},root=element('root');root.ownerDocument=doc;let at=0,next=l;
 const ctx={worldEpoch:1,alive:true,playable:true,landscape:true,creative:false,mounted:false,readOnly:false,overlay:false,graphicsLost:false,combatMode:false};
 const input=makeInput({worldEpoch:1,readContext:()=>ctx}),events=[];
 const ui=mount({root,input,readPresentation:()=>v,emit:e=>events.push(e),readZoneOptions:()=>({}),now:()=>at,layout:l,readLayout:()=>next});
 const wrap=root.children[0],mode=wrap.children[0],rail=wrap.children[1],hud=wrap.children[2],targetBar=hud.children[1],ability=hud.children[2];
 ui.render();assert.equal(hud.hidden,true);assert.equal(rail.style.gap,'12px');assert.equal(rail.style.opacity,'0.7');assert.equal(targetBar.value,30);assert.equal(targetBar.hidden,false);assert.equal(ability.textContent,'fixture:bolt · 2s');
 mode.events.get('click')({});ctx.combatMode=true;ui.acknowledgeMode('combat',input.snapshot().generation);ui.render();assert.equal(rail.hidden,false);assert.equal(hud.hidden,true);
 const attack=rail.children[0];attack.events.get('pointerdown')({button:0,pointerId:7,preventDefault(){}});at=100;attack.events.get('pointerup')({pointerId:7,preventDefault(){}});assert.equal(events.at(-1).kind,'light-request');
 next=layout({...config,spacing:4,opacity:1,hudVisible:true,leftHanded:false});ui.resize();ui.render();assert.equal(hud.hidden,false);assert.equal(rail.style.gap,'4px');assert.equal(wrap.dataset.side,'right');assert.equal(input.snapshot().pointers.length,0);
 v=project(view({...stats,target:null,selectedAbilityId:null}));ui.render();assert.equal(targetBar.hidden,true);assert.equal(ability.textContent,'No ability selected');ui.dispose();assert.equal(wrap.removed,true);
}
test('AV14 combat HUD preferences and selected ability / target health',()=>checkPreferences(assert,layoutCombatRail,projectHudPresentation,projectCombatHud,createMobileCombatInput,mountCombatHud));
