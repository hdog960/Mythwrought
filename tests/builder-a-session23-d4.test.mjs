import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderASession22} from '../src/building-pool/builder-a/session22-commerce.mjs';
import {getBuilderASession23} from '../src/building-pool/builder-a/session23-commerce.mjs';
function shapes(bp){return Array.from({length:8},(_,i)=>{let a=bp.voxels.map(v=>{let x=i>=4?-v.x:v.x,z=v.z;for(let j=0;j<i%4;j++)[x,z]=[-z,x];return [x,v.y,z]});let low=[0,1,2].map(k=>Math.min(...a.map(p=>p[k])));return new Set(a.map(p=>p.map((v,k)=>v-low[k]).join(',')))})}
function compare(a,b){let base=shapes(a)[0],max=0;for(const s of shapes(b)){let common=0;for(const k of s)if(base.has(k))common++;max=Math.max(max,common/(base.size+s.size-common))}return {a:a.id,b:b.id,max}}
test('S23 five new normalized occupied 3D D4 comparisons',()=>{const a=getBuilderASession23(),b=getBuilderASession22();for(const x of a)for(const y of b)assert.ok(compare(x,y).max<.85);assert.ok(compare(a[0],a[1]).max<.85);});
