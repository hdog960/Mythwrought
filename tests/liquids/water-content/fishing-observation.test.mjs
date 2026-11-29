import test from 'node:test';
import assert from 'node:assert/strict';
import {createFishingWaterObservation} from '../../../src/liquids/water/content/fishing-observation.mjs';
const cell=[-10,6,22],request={world:'w',profile:'p',cell};
const natural={natural:true,placed:false,liquid:'water',generator:'environment',seed:179,units:8};
function fixture(){
  let lease={world:'w',profile:'p',generation:'g',cell:[...cell],revision:12,resident:true,allowed:true,protected:false};
  let n={...natural},reads=0;
  return {observe:createFishingWaterObservation({readAuthority:()=>lease,readNatural:()=>{reads++;return n;}}),lease:()=>lease,setLease:o=>lease=o,setNatural:o=>n=o,reads:()=>reads};
}
test('stable owner-bound natural water observation and immutable cell',()=>{
  const f=fixture(),o=f.observe(request);assert.equal(o.eligible,true);assert.equal(o.units,8);assert.equal(o.source,'oasis:g:179:-10:6:22');assert.equal(o.revision,12);assert.equal(o.water,true);assert.ok(Object.isFrozen(o)&&Object.isFrozen(o.cell));
  assert.deepEqual(f.observe({...request,source:o.source,expectedRevision:12}),o);assert.equal(f.reads(),2);
});
test('invalid/unloaded/denied/protected authority never samples world',()=>{
  for(const patch of [{resident:false},{resident:undefined},{allowed:false},{allowed:undefined},{protected:true},{protected:undefined},{world:'other'},{profile:'other'},{generation:undefined},{revision:-1},{cell:[-9,6,22]}]){
    const f=fixture();Object.assign(f.lease(),patch);assert.equal(f.observe(request).eligible,false);assert.equal(f.reads(),0);
  }
});
test('no water, placed, ambiguous, foreign and invalid volume deny',()=>{
  for(const n of [null,{...natural,natural:undefined},{...natural,placed:true},{...natural,placed:undefined},{...natural,liquid:'lava'},{...natural,liquid:'acid'},{...natural,liquid:'amber-sap'},{...natural,liquid:'liquid-resonance'},{...natural,units:0},{...natural,units:9}]){
    const f=fixture();f.setNatural(n);assert.equal(f.observe(request).eligible,false);
  }
});
test('stale revision and changed generation/source deny',()=>{
  const f=fixture(),o=f.observe(request);f.lease().revision++;assert.equal(f.observe({...request,source:o.source,expectedRevision:o.revision}).reason,'stale-source');f.lease().generation='g2';assert.equal(f.observe({...request,source:o.source}).reason,'unknown-source');
});
test('authority change during the actual read rejects the observation',()=>{
  for(const patch of [{revision:13},{resident:false},{protected:true},{generation:'g2'},{allowed:false}]){
    const f=fixture();const observe=createFishingWaterObservation({readAuthority:f.lease,readNatural:()=>{Object.assign(f.lease(),patch);return natural;}});assert.equal(observe(request).reason,'stale-source');
  }
});
test('malformed coordinates and exceptions fail closed',()=>{
  const f=fixture();for(const c of [[0,-211,0],[0,257,0],[0,6.5,0],[0,NaN,0]])assert.equal(f.observe({...request,cell:c}).eligible,false);assert.equal(f.reads(),0);
  assert.equal(createFishingWaterObservation({readAuthority:()=>{throw Error('host');},readNatural:()=>natural})(request).reason,'unavailable');
});
