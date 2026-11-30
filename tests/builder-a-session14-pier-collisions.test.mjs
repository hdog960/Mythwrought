import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkAddedPierCollisions} from '../src/building-pool/builder-a/session14-pier-collisions.mjs';
import * as p4 from '../src/block-packs/pack-4/builder-handoff.mjs';
import * as f from '../src/block-packs/pack-5/fixture.mjs';
import * as shop from '../src/block-packs/pack-5/shop-workshop.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../docs/building-pool/builder-a/'+p,import.meta.url),'utf8'));
test('S14 only added Silvercrag piers against existing fixtures',()=>{const s=read('session13-support-successors.json').results.find(x=>x.posts.length>0),a=read('session13-pack4.json').results.find(x=>x.id===s.id),b=read('session13-pack1-2-5.json').results.find(x=>x.deck.id===s.id);assert.deepEqual(checkAddedPierCollisions(s.posts,a.choices,b.fixture.choices,p4,f,shop).overlaps,[]);});
