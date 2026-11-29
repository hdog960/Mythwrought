// AU3: one candidate catalog view over the five inherited original catalogs.
import {catalog as materials,validateItemCatalog} from './rm/catalog.mjs';
import {catalog as equipment,validateCandidates as validateEquipment} from './wa/catalog.mjs';
import {catalog as tools,validateCandidates as validateTools} from './tc/catalog.mjs';
import {recipes} from './cp/craft.mjs';
import {lootTables,resolvePreview} from './lr/loot.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export function buildStarterCatalog({rm=materials,wa=equipment,tc=tools,cp=recipes,lr=lootTables}={}){
 const items=copy([...rm,...wa,...tc]),ids=validateItemCatalog(items),materialIds=rm.map(x=>x.id);
 validateEquipment(wa,'equipment',materialIds);validateTools(tc,'tool',materialIds);
 const index=new Map(items.map(x=>[x.id,x])),recipeIds=new Set(),sourceIds=new Set(),tableIds=new Set(),outputs=new Map();
 for(const r of cp){
  if(recipeIds.has(r.id)||r.schemaVersion!==1||r.authority!=='isolated-candidate'||!Array.isArray(r.ingredients)||!Array.isArray(r.outputs)||!r.ingredients.length||!r.outputs.length)throw Error('Invalid recipe identity');
  recipeIds.add(r.id);
  for(const line of [...r.ingredients,...r.outputs])if(!index.has(line.itemId)||!Number.isSafeInteger(line.quantity)||line.quantity<1)throw Error('Unknown recipe item');
  for(const o of r.outputs){const rows=outputs.get(o.itemId)??[];rows.push(r);outputs.set(o.itemId,rows);}
 }
 for(const item of [...wa,...tc]){
  const matching=outputs.get(item.id)??[];
  if(matching.length!==1||matching[0].outputs.length!==1||matching[0].outputs[0].quantity!==1||JSON.stringify([...new Set(matching[0].ingredients.map(x=>x.itemId))].sort())!==JSON.stringify([...item.materialRefs].sort()))throw Error('Equipment/tool recipe mismatch');
 }
 for(const t of lr){
  if(tableIds.has(t.id)||sourceIds.has(t.sourceRef)||t.binding!=='pending-owner-event-authority'||!resolvePreview(t,{authority:'isolated-preview',sourceRef:t.sourceRef,seed:'catalog-audit',claimId:'catalog-audit'},ids,[t.sourceRef]).ok)throw Error('Invalid reward table');
  sourceIds.add(t.sourceRef);tableIds.add(t.id);
 }
 const counts={rm:rm.length,wa:wa.length,cp:cp.length,lr:lr.length,tc:tc.length};
 return freeze({authority:'candidate-only',counts,items,recipes:copy(cp),lootTables:copy(lr),recipeCoverage:[...wa,...tc].map(x=>({itemId:x.id,recipeId:outputs.get(x.id)[0].id}))});
}
