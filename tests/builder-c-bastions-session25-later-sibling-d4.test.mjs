import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuilderCSession18Commerce} from '../src/building-pool/builder-c-bastions/session18-commerce.mjs';
import {getBuilderCSession20Commerce} from '../src/building-pool/builder-c-bastions/session20-commerce.mjs';
import {getBuilderCSession21Commerce} from '../src/building-pool/builder-c-bastions/session21-commerce.mjs';
import {getBuilderCSession22Commerce} from '../src/building-pool/builder-c-bastions/session22-commerce.mjs';
import {getBuilderCSession24Commerce} from '../src/building-pool/builder-c-bastions/session24-commerce.mjs';
import {occupiedD4} from '../src/building-pool/builder-c-bastions/session12-d4.mjs';
export function session25LaterSiblingPairs(){const prior=[...getBuilderCSession18Commerce(),...getBuilderCSession20Commerce(),...getBuilderCSession21Commerce(),...getBuilderCSession22Commerce()],changed=getBuilderCSession24Commerce();if(new Set(prior.map(b=>b.id)).size!==8)throw Error('later sibling census');return changed.flatMap(a=>prior.map(b=>({a:a.id,b:b.id,aCells:a.voxels.length,bCells:b.voxels.length,score:occupiedD4(a,b)})));}
test('S24 originals versus eight later original commerce siblings',()=>{const pairs=session25LaterSiblingPairs();assert.equal(pairs.length,16);for(const p of pairs)assert.ok(p.score<.85,p.a+' '+p.b+' '+p.score);});
