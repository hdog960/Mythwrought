import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ancientCatalog} from '../src/age-of-ancients/catalog.mjs';
function connected(keys){const set=new Set(keys),seen=new Set([keys[0]]),q=[keys[0]];for(let i=0;i<q.length;i++){const p=q[i],x=p%16,y=(p>>4)%16,z=p>>8;for(const [a,b,c] of [[x+1,y,z],[x-1,y,z],[x,y+1,z],[x,y-1,z],[x,y,z+1],[x,y,z-1]]){if(a<0||a>15||b<0||b>15||c<0||c>15)continue;const t=a+16*b+256*c;if(set.has(t)&&!seen.has(t)){seen.add(t);q.push(t)}}}return seen.size===set.size}
function signature(keys){const points=keys.map(k=>[k%16,(k>>4)%16,k>>8]),variants=[];for(let t=0;t<8;t++){const a=points.map(([x,y,z])=>{if(t>=4)x=-x;for(let i=0;i<t%4;i++)[x,z]=[-z,x];return [x,y,z]});const low=[0,1,2].map(i=>Math.min(...a.map(p=>p[i])));variants.push(a.map(p=>p.map((v,i)=>v-low[i]).join(",")).sort().join(";"))}return variants.sort()[0]}
test('all statues are face-connected and normalized D4-distinct',()=>{const keys=ancientCatalog.map(d=>d.microvoxels.map(v=>v[0]));for(const k of keys)assert.ok(connected(k));const sig=keys.map(signature);for(let i=0;i<sig.length;i++)for(let j=0;j<i;j++)assert.notEqual(sig[i],sig[j]);});
