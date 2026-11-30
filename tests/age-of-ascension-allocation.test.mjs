import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPLETE_TREES} from '../src/path-of-mastery/complete-trees.mjs';
import {compileTypedFixtureTree} from '../src/path-of-mastery/typed-tree.mjs';
import {previewAscensionCombat} from '../src/age-of-ascension/combat-allocation-preview.mjs';
const base=Object.freeze({maxHealth:100,maxStamina:100,maxMana:100,physicalAttack:10,magicalAttack:20,accuracy:1,criticalChance:0,criticalDamage:1,mitigation:0,healthRegen:0,staminaRegen:0,manaRegen:0,actionEfficiency:1,...Object.fromEntries(['slashing','piercing','crushing','fire','frost','lightning','poison','arcane','resonance'].map(k=>['resistance.'+k,0]))});
const health=Object.freeze({current:40,max:100}),resources=Object.freeze({stamina:25,mana:30});
function allocation(skill,ranks={foundation:2,'path-a':2}){
 const d=COMPLETE_TREES.find(x=>x.definition.skill===skill);
 return {skill,ranks,level:99,policy:compileTypedFixtureTree(d.definition,d.typedEffects).policy};
}
const opts={scope:'fixture:ascension1',base,health,resources};
test('canonical PM allocations compose through AV projector, no recursive scaling or health/resource mutation',()=>{
 const allocations=['pm:attack','pm:strength','pm:sorcery'].map(s=>allocation(s));
 const v=previewAscensionCombat({...opts,allocations});
 assert.equal(v.authoritative,false);assert.equal(v.kind,'fixture-review');
 assert.equal(v.modifiers.length,3);assert.equal(v.unmapped.length,3);
 for(const [k,n] of [['accuracy',1.03],['physicalAttack',10.3],['magicalAttack',20.6]])assert.ok(Math.abs(v.projected.stats[k]-n)<1e-10);
 assert.deepEqual(v.projected.health,{...health,alive:true});assert.deepEqual(v.projected.resources,resources);
 assert.deepEqual(previewAscensionCombat({...opts,allocations:[...allocations].reverse()}),v);
 const reset=previewAscensionCombat({...opts,allocations:allocations.map(a=>({...a,ranks:{}}))});
 assert.deepEqual(reset.projected.stats,base);assert.equal(reset.modifiers.length,0);
 assert.throws(()=>previewAscensionCombat({...opts,allocations:[allocations[0],allocations[0]]}));
 assert.throws(()=>previewAscensionCombat({...opts,scope:'world:live',allocations}));
 assert.throws(()=>previewAscensionCombat({...opts,allocations:[{...allocations[0],policy:'stale'}]}));
 assert.throws(()=>previewAscensionCombat({...opts,allocations:[{...allocations[0],ranks:{'path-a':2}}]}));
});
