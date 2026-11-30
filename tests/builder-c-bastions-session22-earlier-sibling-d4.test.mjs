import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession04Commerce} from '../src/building-pool/builder-c-bastions/session4-commerce.mjs';
import {getBuilderCSession05Commerce} from '../src/building-pool/builder-c-bastions/session5-commerce.mjs';
import {getBuilderCSession06Commerce} from '../src/building-pool/builder-c-bastions/session6-commerce.mjs';
import {getBuilderCSession07Commerce} from '../src/building-pool/builder-c-bastions/session7-commerce.mjs';
import {getBuilderCSession08Commerce} from '../src/building-pool/builder-c-bastions/session8-commerce.mjs';
import {getBuilderCSession09Commerce} from '../src/building-pool/builder-c-bastions/session9-commerce.mjs';
import {getBuilderCSession22Commerce} from '../src/building-pool/builder-c-bastions/session22-commerce.mjs';
import {getBuilderCSession22Moonvine} from '../src/building-pool/builder-c-bastions/session22-moonvine.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
export function s22EarlierSiblingPairs(){const changed=[...getBuilderCSession22Commerce(),getBuilderCSession22Moonvine()],earlier=[...getBuilderCSession04Commerce(),...getBuilderCSession05Commerce(),...getBuilderCSession06Commerce(),...getBuilderCSession07Commerce(),...getBuilderCSession08Commerce(),...getBuilderCSession09Commerce()];const pairs=[];for(let i=0;i<changed.length;i++){for(let j=i+1;j<changed.length;j++)pairs.push([changed[i],changed[j]]);for(const b of earlier)pairs.push([changed[i],b]);}return pairs.map(([a,b])=>({a:a.id,b:b.id,score:occupiedD4(a,b)}));}
test('S22 new originals and changed Moonvine against earlier S4–9 occupied geometry',()=>{const pairs=s22EarlierSiblingPairs();assert.equal(pairs.length,39);for(const p of pairs)assert.ok(p.score<.85,p.a+' '+p.b+' '+p.score);});
