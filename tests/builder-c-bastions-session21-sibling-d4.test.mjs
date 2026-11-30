import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession21Commerce} from '../src/building-pool/builder-c-bastions/session21-commerce.mjs';
import {getBuilderCSession21RoofSuccessors} from '../src/building-pool/builder-c-bastions/session21-roof-support.mjs';
import {getBuilderCSession20Commerce} from '../src/building-pool/builder-c-bastions/session20-commerce.mjs';
import {getBuilderCSession18Commerce} from '../src/building-pool/builder-c-bastions/session18-commerce.mjs';
import {getBuilderCSession17RoofSuccessors} from '../src/building-pool/builder-c-bastions/session17-roof-support.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
export function s21SiblingPairs(){const changed=[...getBuilderCSession21Commerce(),...getBuilderCSession21RoofSuccessors()],other=[...getBuilderCSession20Commerce(),...getBuilderCSession18Commerce(),getBuilderCSession17RoofSuccessors()[1]];const pairs=[];for(let i=0;i<changed.length;i++){for(let j=i+1;j<changed.length;j++)pairs.push([changed[i],changed[j]]);for(const b of other)pairs.push([changed[i],b]);}return pairs.map(([a,b])=>({a:a.id,b:b.id,score:occupiedD4(a,b)}));}
test('S21 new and changed candidates versus latest S16–21 effective siblings',()=>{const pairs=s21SiblingPairs();assert.equal(pairs.length,35);for(const p of pairs)assert.ok(p.score<.85,p.a+' '+p.b+' '+p.score);});
