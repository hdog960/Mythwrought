// Targeted real IDB fixture; authorized browser runner required. No production DB.
import {SKILLS} from '../../src/path-of-mastery/registry.mjs';
import {COMPLETE_TREES} from '../../src/path-of-mastery/complete-trees.mjs';
import {openFixtureStorage} from '../../src/path-of-mastery/fixture-storage.mjs';
import {createDurableFixtureLedger} from '../../src/path-of-mastery/durable-ledger.mjs';
import {createProtectedFixtureSpecialization} from '../../src/path-of-mastery/protected-specialization.mjs';
import {createAllTreeRespec,sameAllocationSnapshot} from '../../src/path-of-mastery/all-tree-respec.mjs';
export async function runSession16Browser({indexedDB,scope}){
 const ids=SKILLS.map(s=>s.id);let hostile=false,count=0;
 const check=(v,m)=>{if(!v)throw Error(m);count++;};
 const readContext=()=>({scope,mode:'survival',writable:true,inCombat:false,hostileEngagement:hostile});
 const open=()=>openFixtureStorage({indexedDB,scope,producer:'pm16',verify:()=>null,readContext,sharedClaims:true});
 let storage=await open();
 const rules=ids.map((skill,i)=>({source:'s'+i,skill,amount:4946060,verify:x=>x}));
 const ledger=()=>createDurableFixtureLedger({scope,rules,storage,readContext});
 const engine=id=>{const d=COMPLETE_TREES.find(x=>x.definition.skill===id);return createProtectedFixtureSpecialization({scope,definition:d.definition,typedEffects:d.typedEffects,readLevel:()=>99,readContext,storage:storage.specializationPort(id)}).engine;};
 try{
  const l=ledger();check((await l.read()).kind==='empty','fresh scope required');
  for(let i=0;i<ids.length;i++){check((await l.award('s'+i,1)).ok,'award fixture');const e=engine(ids[i]);check((await e.purchase('foundation',0)).ok,'purchase');check((await e.savePreset('Original',1)).ok,'preset');}
  const batch=createAllTreeRespec({scope,ledger:l,storage,readContext,definitions:COMPLETE_TREES});
  let p=await batch.preview();check(p.trees===24,'all trees');await engine(ids[0]).purchase('foundation',2);const changed=await storage.readAllocationSet();
  check(!(await batch.confirm(p)).ok,'stale allocation');check(sameAllocationSnapshot(changed,await storage.readAllocationSet()),'no partial reset');
  p=await batch.preview();hostile=true;check(!(await batch.confirm(p)).ok,'hostile');hostile=false;
  p=await batch.preview();check((await batch.confirm(p)).ok,'atomic reset');check((await storage.readAllocationSet()).ledger===changed.ledger,'ledger unchanged');
  storage.close();storage=await open();for(const id of ids){const v=await engine(id).read();check(v.ok&&v.view.spent===0&&v.view.level===99&&v.view.presets[0]==='Original','reopen tree');}
  check((await ledger().read()).progress.xp[ids[0]]===4946060,'reopen XP');
  return {checks:count};
 }finally{storage.close();}
}
