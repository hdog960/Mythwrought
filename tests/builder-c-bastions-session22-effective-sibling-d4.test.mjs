import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession10Commerce} from '../src/building-pool/builder-c-bastions/session10-commerce.mjs';
import {getBuilderCSession12Commerce} from '../src/building-pool/builder-c-bastions/session12-commerce.mjs';
import {getBuilderCSession14RoofSuccessors} from '../src/building-pool/builder-c-bastions/session14-roof-support.mjs';
import {getBuilderCSession15RoofSuccessors} from '../src/building-pool/builder-c-bastions/session15-roof-support.mjs';
import {getBuilderCSession17Wintergate} from '../src/building-pool/builder-c-bastions/session17-wintergate.mjs';
import {getBuilderCSession15Commerce} from '../src/building-pool/builder-c-bastions/session15-commerce.mjs';
import {getBuilderCSession22Commerce} from '../src/building-pool/builder-c-bastions/session22-commerce.mjs';
import {getBuilderCSession22Moonvine} from '../src/building-pool/builder-c-bastions/session22-moonvine.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
export function s22EffectiveSiblingPairs(){const changed=[...getBuilderCSession22Commerce(),getBuilderCSession22Moonvine()],earlier=[getBuilderCSession10Commerce()[1],...getBuilderCSession12Commerce(),...getBuilderCSession14RoofSuccessors(),getBuilderCSession17Wintergate(),getBuilderCSession15RoofSuccessors()[1],...getBuilderCSession15Commerce()];if(new Set(earlier.map(x=>x.id)).size!==9)throw Error('effective sibling census');return changed.flatMap(a=>earlier.map(b=>({a:a.id,b:b.id,score:occupiedD4(a,b)})));}
test('S22 new originals and changed Moonvine against nine S10–15 effective siblings',()=>{const pairs=s22EffectiveSiblingPairs();assert.equal(pairs.length,27);for(const p of pairs)assert.ok(p.score<.85,p.a+' '+p.b+' '+p.score);});
