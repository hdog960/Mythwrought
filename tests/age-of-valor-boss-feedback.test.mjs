import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as mobile from '../src/age-of-valor/mobile-controls.mjs';
import * as presentation from '../src/age-of-valor/hud-presentation.mjs';
import {mountCombatHud} from '../src/age-of-valor/hud-dom.mjs';
import {resolveDamage} from '../src/age-of-valor/damage.mjs';
import {createPoiseTracker} from '../src/age-of-valor/poise.mjs';
import {FAMILIES} from '../src/age-of-valor/registry.mjs';
function exercise(assert,M){
 const [mobile,presentation,mount,damage,poise,families]=M;
 const evt=(id,extra={})=>({transactionId:id,verified:true,committed:true,worldEpoch:1,at:100,applied:12.5,critical:false,screen:[.5,.5],...extra});
 const f={clock:100,worldEpoch:1,forward:[1,0],damageNumbers:[evt('a'),evt('a'),evt('b',{critical:true}),evt('c',{committed:false}),evt('d',{worldEpoch:2}),evt('e',{screen:[.01,.5]}),evt('f'),evt('f',{applied:13})]};
 let v=mobile.projectCombatFeedback(f);assert.equal(v.damageNumbers.map(x=>x.id).join(','),'a,b');assert.equal(v.damageNumbers[0].opacity,1);assert.equal(v.damageNumbers[1].critical,true);assert.equal(mobile.projectCombatFeedback({...f,clock:1000}).damageNumbers.length,0);
 v=mobile.projectCombatFeedback({...f,clock:550});assert.equal(v.damageNumbers[0].opacity,.5);assert.equal(v.damageNumbers[0].y,45);assert.equal(mobile.projectCombatFeedback({...f,damageNumbers:Array.from({length:20},(_,i)=>evt('id:'+i))}).damageNumbers.length,8);assert.throws(()=>mobile.projectCombatFeedback({...f,damageNumbers:Array(33).fill(evt('a'))}));
 function element(tag){return{tag,children:[],style:{},dataset:{},attrs:{},events:new Map(),append(...a){this.children.push(...a)},setAttribute(k,v){this.attrs[k]=v},addEventListener(t,f){this.events.set(t,f)},removeEventListener(t){this.events.delete(t)},remove(){this.removed=true}}}
 const doc={createElement:element},root=element('root');root.ownerDocument=doc;let layout=presentation.layoutCombatRail({width:956,height:440}),clock=100;
 const ctx={worldEpoch:1,alive:true,playable:true,landscape:true,creative:false,mounted:false,readOnly:false,overlay:false,graphicsLost:false,combatMode:false};
 const input=mobile.createMobileCombatInput({worldEpoch:1,readContext:()=>ctx});
 let target={visible:true,targetId:'mob:boss',name:'Stone Warden',boss:true,health:{current:70,max:100}};
 const view=()=>presentation.projectHudPresentation(mobile.projectCombatHud({health:{current:10,max:10},resources:{stamina:1000,maxStamina:1000,mana:1000,maxMana:1000},mode:'combat',clock,status:[],target,feedback:f}));
 const ui=mount({root,input,readPresentation:view,emit:()=>{},readZoneOptions:()=>({}),now:()=>clock,layout,readLayout:()=>layout});
 const wrap=root.children[0],mode=wrap.children[0],boss=wrap.children[3],nums=wrap.children[4];
 const enter=()=>{mode.events.get('click')({});ctx.combatMode=true;ui.acknowledgeMode('combat',input.snapshot().generation);ui.render();};
 ui.render();assert.equal(boss.hidden,true);enter();assert.equal(boss.hidden,false);assert.equal(boss.children[0].textContent,'Stone Warden · 70/100');assert.equal(boss.children[1].value,70);assert.equal(nums.children.length,8);assert.equal(nums.children[0].textContent,'12.5');assert.equal(nums.children[1].textContent,'CRIT 12.5');assert.equal(nums.children[2].hidden,true);
 clock=1000;ui.render();assert.equal(nums.children[0].hidden,true);assert.equal(nums.children[0].textContent,'');target={...target,boss:false};ui.render();assert.equal(boss.hidden,true);
 target={...target,boss:true};layout=presentation.layoutCombatRail({width:956,height:440,damageNumbersVisible:false,bossBarVisible:false});ui.resize();enter();assert.equal(boss.hidden,true);assert.equal(nums.children.every(n=>n.hidden),true);
 assert.throws(()=>presentation.layoutCombatRail({width:956,height:440,bossBarVisible:1}));ui.dispose();assert.equal(wrap.removed,true);
 const def={id:'fixture:hit',delivery:'melee',power:'physical',critical:true,damage:[{family:'crushing',amount:10,scaling:1}]},offense={physicalAttack:10,magicalAttack:0,criticalChance:1,criticalDamage:2},defense={mitigation:0,blockReduction:.5,resistance:Object.fromEntries(families.map(f=>[f,0]))},hit={definition:def,offense,defense,roll:0,blockable:true,parryable:true};
 const policy={minimumChargeMultiplier:1.5,maximumTargetHealthFraction:.5,targetHealthFraction:.5};assert.equal(damage(hit).amount,40);assert.equal(damage({...hit,criticalPolicy:policy}).critical,false);assert.equal(damage({...hit,chargeMultiplier:1.5,criticalPolicy:policy}).amount,60);assert.equal(damage({...hit,chargeMultiplier:1.5,criticalPolicy:{...policy,targetHealthFraction:.51}}).amount,30);assert.throws(()=>damage({...hit,criticalPolicy:{...policy,targetHealthFraction:NaN}}));
 const pt=poise({worldEpoch:1,maximum:1000,regenPerSecond:0,regenDelayMs:0,staggerMs:100,immunityMs:100,criticalMultiplier:2,lightImpactThreshold:100});
 const imp=(sequence,force)=>({worldEpoch:1,at:pt.snapshot().clock,sequence,force,accepted:true,critical:false,resistance:0});assert.equal(pt.impact(imp(1,99)).reaction,'none');assert.equal(pt.impact(imp(2,100)).reaction,'light-impact');assert.equal(pt.impact(imp(3,1000)).kind,'stagger-proposal');assert.equal(pt.impact(imp(4,1000)).kind,'protected');
}
test('AV14 floating committed damage, boss preferences and AV9 conditional critical/impact',()=>exercise(assert,[mobile,presentation,mountCombatHud,resolveDamage,createPoiseTracker,FAMILIES]));
