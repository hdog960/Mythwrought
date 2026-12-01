import test from 'node:test';
import assert from 'node:assert/strict';
import {structuralFingerprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {getHearthsSession16Houses} from '../src/building-pool/builder-b-hearths/session16-houses.mjs';
import {getHearthsSession17Houses} from '../src/building-pool/builder-b-hearths/session17-houses.mjs';
import {getHearthsSession18Houses} from '../src/building-pool/builder-b-hearths/session18-houses.mjs';
import {getHearthsSession19Taverns} from '../src/building-pool/builder-b-hearths/session19-taverns.mjs';
import {getHearthsSession14DoorSuccessors} from '../src/building-pool/builder-b-hearths/session14-houses.mjs';
import {effectiveHearthsStatic} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
const points=(b,t=0)=>{const a=b.placements.filter(p=>p.role==='foundation').map(p=>{let [x,,z]=p.at;if(t&1)x=-x;if(t&2)[x,z]=[z,x];if(t&4)z=-z;return[x,z]});const mx=Math.min(...a.map(p=>p[0])),mz=Math.min(...a.map(p=>p[1]));return new Set(a.map(([x,z])=>(x-mx)+','+(z-mz)));};
const iou=(a,b)=>{let n=0;for(const p of a)if(b.has(p))n++;return n/(a.size+b.size-n||1);};
const sil=b=>{const {width:w,depth:d}=b.footprint,n=b.architecturalIdentity?.exteriorNotches??[],s=new Set();for(let x=0;x<16;x++)for(let z=0;z<16;z++){const a=Math.min(w-1,Math.floor((x+.5)*w/16)),q=Math.min(d-1,Math.floor((z+.5)*d/16));if(n.every(c=>a<c[0]||a>c[2]||q<c[1]||q>c[3]))s.add(x+','+z);}return s;};
const part=b=>new Set(b.placements.filter(p=>p.role==='partition'&&p.at[1]===1).map(p=>Math.floor(16*p.at[0]/b.footprint.width)+','+Math.floor(16*p.at[2]/b.footprint.depth)));

async function pool(paths){const old=[];for(const p of paths){const m=await import('../src/building-pool/roadmap-1a/'+p+'.mjs'),names=Object.keys(m).filter(k=>/^get/.test(k)&&typeof m[k]==='function'&&m[k].length===0);assert.equal(names.length,1);old.push(...[m[names[0]]()].flat());}assert.equal(new Set(old.map(b=>b.id)).size,old.length);return old;}
function compare(bs,old){let n=0;for(const b of bs)for(const a of old){assert.ok(b.id!==a.id&&structuralFingerprint(b)!==structuralFingerprint(a));assert.ok(Math.max(...Array.from({length:8},(_,j)=>iou(points(b,j),points(a))))<.89);assert.ok(iou(sil(b),sil(a))<.975);assert.ok(iou(part(b),part(a))<.88);n++;}return n;}
test('S23 S16 next original inn and Master cohort',async()=>{const old=await pool(['m3-inn-wave34-roadmap-c','m1-inn-exemplars','../master-builder/alderweir-switchback-house','../master-builder/session3-regional-houses','../master-builder/session4-regional-houses','../master-builder/session5-regional-taverns']);assert.equal(old.length,9);assert.equal(compare(getHearthsSession16Houses(),old),18);});
test('S23 S17–S19 next 22 historical originals',async()=>{const old=await pool(['m3-hospitality-wave7','m3-hospitality-wave8','m3-hospitality-wave9','m2-housing-wave10-roadmap-c','m2-housing-wave12-roadmap-c']);assert.equal(old.length,22);assert.equal(compare([...getHearthsSession17Houses(),...getHearthsSession18Houses(),...getHearthsSession19Taverns()],old),110);});
test('S23 S14 affected effective partitions against next 20 historical originals',async()=>{const old=await pool(['m2-housing-wave7','m2-housing-wave8']),bs=getHearthsSession14DoorSuccessors().map(effectiveHearthsStatic);assert.equal(old.length,20);let n=0;for(const b of bs)for(const a of old){assert.ok(iou(part(b),part(a))<.88);assert.notEqual(structuralFingerprint(b),structuralFingerprint(a));n++;}assert.equal(n,40);});
