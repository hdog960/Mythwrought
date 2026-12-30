import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{execFileSync}from'node:child_process';import{prepareCatalogSecondSiteDispatch}from'../tools/civilization/prestige-catalog-second-site-dispatch.mjs';
// Exact committed material-role fixture supplied by caller, never a mock role
// or an unpinned runtime substitution. Safe to skip when fixture not mounted.
test('historical generated app-update uses only authenticated integration parent, never a current or arbitrary replacement',{skip:!process.env.STOCK_MATERIAL_HISTORICAL_GATE_SPEC},async()=>{
 const spec=JSON.parse(fs.readFileSync(process.env.STOCK_MATERIAL_HISTORICAL_GATE_SPEC));assert(spec.historicalRuntimeBase&&spec.family==='reviewed-material-workshop-job-v1');const readCommitted=(h,p)=>execFileSync('git',['--no-replace-objects','-C',spec.canonicalRoot,'cat-file','blob',h+':'+p],{maxBuffer:32<<20});
 const valid=await prepareCatalogSecondSiteDispatch(spec,{readCommitted});assert(valid.gate.readyForIndependentSecondSite);assert.equal(valid.gate.reason,'verified-current-positive-first-site');
 for(const mutate of [x=>x.historicalRuntimeBase.integrationCommit=x.expected.head,x=>x.historicalRuntimeBase.parent=x.expected.head,x=>x.historicalRuntimeBase.appUpdateSha256='0'.repeat(64),x=>delete x.historicalRuntimeBase]){const bad=structuredClone(spec);mutate(bad);await assert.rejects(()=>prepareCatalogSecondSiteDispatch(bad,{readCommitted}));}
});
