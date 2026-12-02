import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession35} from '../src/building-pool/builder-a/session35-commerce.mjs';
import {getBuilderASession36} from '../src/building-pool/builder-a/session36-commerce.mjs';
import {getBuilderASession37} from '../src/building-pool/builder-a/session37-commerce.mjs';
function shapes(bp){return Array.from({length:8},(_,i)=>{let a=bp.voxels.map(v=>{let x=i>=4?-v.x:v.x,z=v.z;for(let j=0;j<i%4;j++)[x,z]=[-z,x];return [x,v.y,z]});let low=[0,1,2].map(k=>Math.min(...a.map(p=>p[k])));return new Set(a.map(p=>p.map((v,k)=>v-low[k]).join(',')))})}
test('S37 normalized occupied D4 differentiation',()=>{const a=getBuilderASession37(),p=[...getBuilderASession35(),...getBuilderASession36()];for(let i=0;i<a.length;i++)for(const b of [...p,...a.slice(0,i)]){const base=shapes(a[i])[0];for(const s of shapes(b)){let common=0;for(const k of s)if(base.has(k))common++;assert.ok(common/(base.size+s.size-common)<.85);}}});
