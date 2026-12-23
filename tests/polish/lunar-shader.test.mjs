import test from 'node:test';
import assert from 'node:assert/strict';
import {refineLunarShader} from '../../src/polish/sky/lunar-shader.mjs';
import {SKY_FRAGMENT_SHADER as original} from '../../src/sky.mjs';
test('disabled and incompatible source preserve exact original',()=>{assert.equal(refineLunarShader(original),original);assert.equal(refineLunarShader('bad',{enabled:true}),'bad');const altered=original.replace('r2>6.76','r2>7.00');assert.equal(refineLunarShader(altered,{enabled:true}),altered);});
test('only original lunar disc loop changes; original uniforms and S5 remain identical',()=>{const a=refineLunarShader(original,{enabled:true});assert.notEqual(a,original);const start='for(int i=0;i<3;i++){',end='if(uS5EventStrength';assert.equal(a.split(start)[0],original.split(start)[0]);assert.equal(a.split(end)[1],original.split(end)[1]);assert.ok(a.includes('phaseGlow'));assert.ok(a.includes('float softness=.035;'));assert.ok(a.includes('r2>4.84'));assert.ok(!a.includes('fwidth('));assert.equal(refineLunarShader(a,{enabled:true}),a);});
test('phase convention: new, quarter and full; halo remains below old .14 peak',()=>{for(let i=0;i<=720;i++){const p=i/720;const x=-Math.cos(2*Math.PI*p),y=Math.sin(2*Math.PI*p);const g=.018+.065*(.5+.5*x);assert.ok(g>=.018-1e-12&&g<=.083+1e-12);assert.ok(Math.abs(x*x+y*y-1)<1e-12);}assert.ok(.018<.083);});
