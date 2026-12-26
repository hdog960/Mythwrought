import test from 'node:test';import assert from 'node:assert/strict';import{activeCatalogClock}from'../tools/civilization/catalog-active-clock.mjs';
const t=s=>new Date(1760000000000+s*1000).toISOString(),u=(a,b)=>({startUtc:t(a),endUtc:t(b),evidence:'used quota',resumeEvidence:'quota reset'}),f=(a,b)=>({...u(a,b),schema:'mythwrought.catalog-fix-wait.v1',owner:'engineering',blocker:'shared renderer',evidence:'actual failed frame',resumeEvidence:'fix applied and work resumed'});
const base={firstDispatch:t(0),publishedUtc:t(500)};
test('real fix wait and usage pause are excluded once, active work still counted',()=>{const r=activeCatalogClock({...base,usagePauses:[u(10,20)],fixWaits:[f(15,100),f(200,230)]});assert.equal(r.wallMs,500000);assert.equal(r.activeMs,380000);assert.equal(r.overlapMs,5000);});
test('open, unverified and outside-assignment pauses cannot create a publication time',()=>{for(const a of [{...f(1,2),endUtc:null},{...f(1,2),resumeEvidence:null},f(-1,3),f(2,501),{...f(1,2),owner:null}])assert.throws(()=>activeCatalogClock({...base,fixWaits:[a]}));});
test('no waiting means full wall time',()=>assert.equal(activeCatalogClock(base).activeMs,500000));
