import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry,verifyGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon,verifyGatePlanes} from '../src/forgotten-depths/interior.mjs';
import {structureLedger} from '../src/forgotten-depths/monuments.mjs';
test('monumental envelopes retain bounded connections and structural forms are unique up to rotation and reflection',()=>{const l=structureLedger();assert.equal(Object.values(l.goals).reduce((a,b)=>a+b,0),204);assert.equal(l.unique,170);assert.equal(l.accepted,0);const ids=new Set();let expanded=0;for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b);verifyGeometry(b);verifyGatePlanes(b,f);for(const s of f.structures)ids.add(s.structureId);for(const q of b.rooms){if(q.outer.x1-q.outer.x0+1>27||q.outer.z1-q.outer.z0+1>27)expanded++;assert.equal(f.view().edit(q.x,q.y+1,q.z,'place'),'delegate');}}assert.equal(ids.size,170);assert.ok(expanded>0);});
