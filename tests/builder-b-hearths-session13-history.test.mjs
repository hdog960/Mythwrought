import test from 'node:test';
import assert from 'node:assert/strict';
import {getHearthsSession13Houses} from '../src/building-pool/builder-b-hearths/session13-houses.mjs';
import {validateBlueprint,structuralFingerprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
const points=(bp,t=0)=>{const o=bp.placements.filter(p=>p.role==='foundation').map(p=>{let [x,,z]=p.at;if(t&1)x=-x;if(t&2)[x,z]=[z,x];if(t&4)z=-z;return [x,z];});const mx=Math.min(...o.map(p=>p[0])),mz=Math.min(...o.map(p=>p[1]));return new Set(o.map(([x,z])=>(x-mx)+','+(z-mz)));};
const iou=(a,c)=>{let n=0;for(const p of a)if(c.has(p))n++;return n/(a.size+c.size-n||1);};
const silhouette=bp=>{const w=bp.footprint.width,d=bp.footprint.depth,notches=bp.architecturalIdentity.exteriorNotches??[],s=new Set();for(let x=0;x<16;x++)for(let z=0;z<16;z++){const a=Math.min(w-1,Math.floor((x+.5)*w/16)),q=Math.min(d-1,Math.floor((z+.5)*d/16));if(notches.every(n=>a<n[0]||a>n[2]||q<n[1]||q>n[3]))s.add(x+','+z);}return s;};
const partitions=bp=>new Set(bp.placements.filter(p=>p.role==='partition'&&p.at[1]===1).map(p=>Math.floor(16*p.at[0]/bp.footprint.width)+','+Math.floor(16*p.at[2]/bp.footprint.depth)));
const compare=(a,b,ok)=>{const d4=Math.max(...Array.from({length:8},(_,j)=>iou(points(a,j),points(b)))),s=iou(silhouette(a),silhouette(b)),p=iou(partitions(a),partitions(b));ok(a.id!==b.id&&structuralFingerprint(a)!==structuralFingerprint(b),'identity/fingerprint');ok(d4<.89,'D4 '+d4+' '+a.id+' '+b.id);ok(s<.975,'silhouette '+s);ok(p<.88,'partition '+p);return [d4,s,p];};

// Use exact original modules in inherited tree; protected PR384 checked separately at pinned ref.
const originalPaths=[
  "../src/building-pool/roadmap-1a/legacy-buildings.mjs",
  "../src/building-pool/roadmap-1a/m1-inn-exemplars.mjs",
  "../src/building-pool/roadmap-1a/m2-originals.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-tranche.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave2.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave3.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave4.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave5.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave6.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave7.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave8.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave9.mjs",
  "../src/building-pool/roadmap-1a/m3-hospitality-wave1.mjs",
  "../src/building-pool/roadmap-1a/m3-hospitality-wave2.mjs",
  "../src/building-pool/roadmap-1a/m3-hospitality-wave3.mjs",
  "../src/building-pool/roadmap-1a/m3-hospitality-wave4.mjs",
  "../src/building-pool/roadmap-1a/m3-hospitality-wave5.mjs",
  "../src/building-pool/roadmap-1a/m3-hospitality-wave6.mjs",
  "../src/building-pool/roadmap-1a/m3-hospitality-wave7.mjs",
  "../src/building-pool/roadmap-1a/m3-hospitality-wave8.mjs",
  "../src/building-pool/roadmap-1a/m3-hospitality-wave9.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave10-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave12-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave13-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave14-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave15-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave16-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave17-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave18-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave23-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave25-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave26-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave27-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave28-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m2-housing-wave29-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-inn-wave11-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-inn-wave19-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-inn-wave20-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-inn-wave21-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-inn-wave24-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-inn-wave31-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-inn-wave32-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-inn-wave33-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-inn-wave34-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-tavern-wave22-roadmap-c.mjs",
  "../src/building-pool/roadmap-1a/m3-tavern-wave30-roadmap-c.mjs",
  "../src/building-pool/master-builder/alderweir-switchback-house.mjs",
  "../src/building-pool/master-builder/session3-regional-houses.mjs",
  "../src/building-pool/master-builder/session4-regional-houses.mjs",
  "../src/building-pool/master-builder/session5-regional-taverns.mjs"
];
test('S13 candidate-only original C and Master historical comparisons',async()=>{const candidates=getHearthsSession13Houses();const pool=[];for(const path of originalPaths){const mod=await import(path);const names=Object.keys(mod).filter(k=>/^get/.test(k)&&mod[k].length===0);if(names.length!==1)throw Error('Ambiguous original source '+path+' '+names.join(','));pool.push(...[mod[names[0]]()].flat());}assert.equal(pool.length,297);assert.equal(new Set(pool.map(b=>b.id)).size,297);for(const b of candidates)for(const old of pool)compare(b,old,assert.ok);});

import {getHearthsSession12Houses,getHearthsSession12DoorSuccessors} from '../src/building-pool/builder-b-hearths/session12-houses.mjs';
import {effectiveHearthsStatic} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {buildHearthsDoorSuccessor} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import {getHearthsSession02Houses} from '../src/building-pool/builder-b-hearths/session02-houses.mjs';
import {getHearthsSession03Houses} from '../src/building-pool/builder-b-hearths/session03-houses.mjs';
import {getHearthsSession04Houses} from '../src/building-pool/builder-b-hearths/session04-houses.mjs';
import {getHearthsSession05Houses} from '../src/building-pool/builder-b-hearths/session05-houses.mjs';
import {getHearthsSession06Buildings} from '../src/building-pool/builder-b-hearths/session06-buildings.mjs';
import {getHearthsSession07Houses} from '../src/building-pool/builder-b-hearths/session07-houses.mjs';
import {getHearthsSession09Houses} from '../src/building-pool/builder-b-hearths/session09-houses.mjs';
import {getHearthsSession10Houses} from '../src/building-pool/builder-b-hearths/session10-houses.mjs';
import {getHearthsSession11Houses} from '../src/building-pool/builder-b-hearths/session11-houses.mjs';
test('S13 S12 changed effective Icefern partitions versus retained originals',async()=>{
 const original=getHearthsSession12Houses(),effective=getHearthsSession12DoorSuccessors().map(effectiveHearthsStatic);
 assert.equal(iou(partitions(original[0]),partitions(effective[0])),1);
 assert.equal(partitions(original[1]).size,49);assert.equal(partitions(effective[1]).size,50);
 assert.notEqual(iou(partitions(original[1]),partitions(effective[1])),1);
 const pool=[];for(const path of originalPaths){const mod=await import(path);const names=Object.keys(mod).filter(k=>/^get/.test(k)&&mod[k].length===0);assert.equal(names.length,1);pool.push(...[mod[names[0]]()].flat());}assert.equal(pool.length,297);
 for(const old of pool)assert.ok(iou(partitions(effective[1]),partitions(old))<.88);
});
test('S13 S12 effective partitions and fingerprints versus only earlier siblings',()=>{
 const prior=[...getHearthsSession02Houses(),...getHearthsSession03Houses(),...getHearthsSession04Houses(),...getHearthsSession05Houses(),...getHearthsSession06Buildings(),...getHearthsSession07Houses(),...getHearthsSession09Houses(),...getHearthsSession10Houses(),...getHearthsSession11Houses()].map(b=>effectiveHearthsStatic(buildHearthsDoorSuccessor(b)));
 const current=getHearthsSession12DoorSuccessors().map(effectiveHearthsStatic);let count=0;
 for(let i=0;i<current.length;i++)for(const old of [...prior,...current.slice(0,i)]){assert.ok(iou(partitions(current[i]),partitions(old))<.88);assert.notEqual(structuralFingerprint(current[i]),structuralFingerprint(old));count++;}
 assert.equal(count,37);
});
